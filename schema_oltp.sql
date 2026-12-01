-- ============================================================================
--  OLTP SCHEMA — Sistem Pemesanan Kantin UPN (YupienClick)
--  Database Engineer 1 (T-04 & T-06: Relational, Object-Relational & Indexing)
--  Target DBMS : PostgreSQL 15+ / Supabase
--  Idempoten   : Aman dijalankan berulang kali (DROP IF EXISTS ... CASCADE)
-- ============================================================================

-- ============================================================================
-- 1. CLEANUP OBJEK LAMA (urutan: tabel anak -> tabel induk -> composite type)
-- ============================================================================
DROP TABLE IF EXISTS detail_pesanan CASCADE;
DROP TABLE IF EXISTS pesanan        CASCADE;
DROP TABLE IF EXISTS produk         CASCADE;
DROP TABLE IF EXISTS stand          CASCADE;
DROP TABLE IF EXISTS pedagang       CASCADE;
DROP TYPE  IF EXISTS info_kontak_stand CASCADE;

-- ============================================================================
-- 2. OBJECT-RELATIONAL COMPOSITE TYPE
--    Menyimpan informasi kontak & lokasi lapak stand sebagai satu atribut terstruktur
-- ============================================================================
CREATE TYPE info_kontak_stand AS (
    no_wa       VARCHAR(20),
    area_kantin VARCHAR(50),
    nomor_lapak VARCHAR(20)
);

COMMENT ON TYPE info_kontak_stand IS
    'Composite type (Object-Relational) untuk nomor WA, area kantin, dan nomor lapak stand';

-- ============================================================================
-- 3. TABEL INTI OLTP (5 Tabel dengan PK, FK, & CHECK Constraint Ketat)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- a. Tabel PEDAGANG
-- ----------------------------------------------------------------------------
CREATE TABLE pedagang (
    id_pedagang     SERIAL       PRIMARY KEY,
    email           VARCHAR(120) NOT NULL UNIQUE,
    password_hash   TEXT         NOT NULL,
    nama_pedagang   VARCHAR(100) NOT NULL,
    no_hp           VARCHAR(20)  NOT NULL,
    gambar_pedagang TEXT,
    sosial_media    VARCHAR(150),
    CONSTRAINT chk_pedagang_email CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
    CONSTRAINT chk_pedagang_no_hp CHECK (no_hp ~ '^[0-9+]{10,20}$')
);

COMMENT ON TABLE pedagang IS 'Master data akun pedagang kantin UPN (YupienClick)';

-- ----------------------------------------------------------------------------
-- b. Tabel STAND (Relasi 1:1 dengan pedagang via UNIQUE FK)
-- ----------------------------------------------------------------------------
CREATE TABLE stand (
    id_stand    SERIAL            PRIMARY KEY,
    id_pedagang INT               NOT NULL UNIQUE REFERENCES pedagang(id_pedagang) ON DELETE CASCADE,
    nama_toko   VARCHAR(100)      NOT NULL,
    jenis_toko  VARCHAR(30)       NOT NULL,
    kontak      info_kontak_stand NOT NULL,
    gambar_toko TEXT,
    qris_url    TEXT              NOT NULL,
    latitude    NUMERIC(9, 6),
    longitude   NUMERIC(9, 6),
    status_buka BOOLEAN           NOT NULL DEFAULT TRUE,
    CONSTRAINT chk_stand_jenis_toko CHECK (jenis_toko IN ('Makanan', 'Minuman', 'Makanan & minuman')),
    CONSTRAINT chk_stand_area_kantin CHECK (
        (kontak).area_kantin IN ('Kantin Fasilkom', 'Kantin FEB', 'Kantin Pusat')
    ),
    CONSTRAINT chk_stand_kontak_wa CHECK ((kontak).no_wa IS NOT NULL AND (kontak).no_wa <> ''),
    CONSTRAINT chk_stand_koordinat CHECK (
        (latitude IS NULL OR latitude BETWEEN -90 AND 90) AND
        (longitude IS NULL OR longitude BETWEEN -180 AND 180)
    )
);

COMMENT ON TABLE stand IS 'Profil stand/lapak kantin dengan relasi 1:1 ke pedagang dan tipe komposit info_kontak_stand';

-- ----------------------------------------------------------------------------
-- c. Tabel PRODUK (Relasi N:1 ke stand)
-- ----------------------------------------------------------------------------
CREATE TABLE produk (
    id_produk     SERIAL         PRIMARY KEY,
    id_stand      INT            NOT NULL REFERENCES stand(id_stand) ON DELETE CASCADE,
    nama_produk   VARCHAR(150)   NOT NULL,
    foto_produk   TEXT,
    harga         NUMERIC(12, 2) NOT NULL CHECK (harga > 0),
    note          TEXT,
    stok          INT            NOT NULL CHECK (stok >= 0),
    max_pemesanan INT            NOT NULL CHECK (max_pemesanan > 0),
    is_aktif      BOOLEAN        NOT NULL DEFAULT TRUE
);

COMMENT ON TABLE produk IS 'Katalog menu per stand beserta kontrol stok dan batas maksimal pemesanan per transaksi';

-- ----------------------------------------------------------------------------
-- d. Tabel PESANAN (Header transaksi pre-order mahasiswa)
-- ----------------------------------------------------------------------------
CREATE TABLE pesanan (
    id_pesanan           SERIAL         PRIMARY KEY,
    id_stand             INT            NOT NULL REFERENCES stand(id_stand) ON DELETE RESTRICT,
    nama_lengkap         VARCHAR(120)   NOT NULL,
    npm                  CHAR(10)       NOT NULL CHECK (npm ~ '^[0-9]{10}$'),
    no_wa                VARCHAR(20)    NOT NULL,
    jam_ambil            TIME           NOT NULL CHECK (jam_ambil BETWEEN '09:00:00' AND '15:00:00'),
    total_bayar          NUMERIC(14, 2) NOT NULL CHECK (total_bayar >= 0),
    bukti_tf_url         TEXT,
    status_pesanan       VARCHAR(30)    NOT NULL DEFAULT 'menunggu_konfirmasi',
    status_konfirmasi_wa BOOLEAN        NOT NULL DEFAULT FALSE,
    dibuat_pada          TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_pesanan_status CHECK (
        status_pesanan IN ('menunggu_konfirmasi', 'diproses', 'siap_diambil', 'selesai', 'ditolak')
    )
);

COMMENT ON TABLE pesanan IS 'Header transaksi pre-order kantin UPN dengan validasi NPM 10 digit & jam ambil 09:00-15:00';

-- ----------------------------------------------------------------------------
-- e. Tabel DETAIL_PESANAN (Line items transaksi + GENERATED subtotal)
-- ----------------------------------------------------------------------------
CREATE TABLE detail_pesanan (
    id_detail    SERIAL         PRIMARY KEY,
    id_pesanan   INT            NOT NULL REFERENCES pesanan(id_pesanan) ON DELETE CASCADE,
    id_produk    INT            NOT NULL REFERENCES produk(id_produk) ON DELETE RESTRICT,
    jumlah       INT            NOT NULL CHECK (jumlah > 0),
    harga_satuan NUMERIC(12, 2) NOT NULL CHECK (harga_satuan >= 0),
    subtotal     NUMERIC(14, 2) GENERATED ALWAYS AS (jumlah * harga_satuan) STORED
);

COMMENT ON TABLE detail_pesanan IS 'Detail item pesanan dengan kolom subtotal terhitung otomatis (STORED)';

-- ============================================================================
-- 4. INDEKS OPTIMASI KUERI UTAMA (T-06)
-- ============================================================================

-- 1) Partial Index untuk daftar menu aktif per stand
CREATE INDEX idx_produk_stand ON produk(id_stand) WHERE is_aktif = TRUE;

-- 2) Composite Index untuk dashboard pesanan masuk pedagang berdasarkan stand & status
CREATE INDEX idx_pesanan_stand_status ON pesanan(id_stand, status_pesanan);

-- 3) B-Tree Index untuk pencarian riwayat pesanan mahasiswa berdasarkan NPM
CREATE INDEX idx_pesanan_npm ON pesanan(npm);

-- ============================================================================
-- 5. DATA DUMMY REALISTIS (YupienClick UPN)
-- ============================================================================

-- 5 Pedagang (tersebar di 3 area kantin UPN)
INSERT INTO pedagang (email, password_hash, nama_pedagang, no_hp, gambar_pedagang, sosial_media) VALUES
('budi.santoso@yupienclick.id',   '$2b$12$dummyhashbudi001',   'Budi Santoso',   '081234567801', 'https://cdn.yupienclick.id/pedagang/budi.jpg',   '@warungpakbudi.upn'),
('sari.wulandari@yupienclick.id', '$2b$12$dummyhashsari002',   'Sari Wulandari', '081234567802', 'https://cdn.yupienclick.id/pedagang/sari.jpg',   '@mieayambusari'),
('ahmad.nasir@yupienclick.id',    '$2b$12$dummyhashahmad003',  'Ahmad Nasir',    '081234567803', 'https://cdn.yupienclick.id/pedagang/ahmad.jpg',  '@nasipadangminang.upn'),
('joko.prasetyo@yupienclick.id',  '$2b$12$dummyhashjoko004',   'Joko Prasetyo',  '081234567804', 'https://cdn.yupienclick.id/pedagang/joko.jpg',   '@estehpakjo'),
('dewi.rahayu@yupienclick.id',    '$2b$12$dummyhashdewi005',   'Dewi Rahayu',    '081234567805', 'https://cdn.yupienclick.id/pedagang/dewi.jpg',   '@kantinpusat.upn');

-- 5 Stand di 3 Area Kantin UPN (Kantin Fasilkom, Kantin FEB, Kantin Pusat)
INSERT INTO stand (id_pedagang, nama_toko, jenis_toko, kontak, gambar_toko, qris_url, latitude, longitude, status_buka) VALUES
(
    1,
    'Warung Pak Budi',
    'Makanan & minuman',
    ROW('081234567801', 'Kantin Fasilkom', 'F-01')::info_kontak_stand,
    'https://cdn.yupienclick.id/stand/f01.jpg',
    'https://cdn.yupienclick.id/qris/f01.png',
    -7.333710, 112.788310, TRUE
),
(
    2,
    'Mie Ayam Bu Sari',
    'Makanan',
    ROW('081234567802', 'Kantin Fasilkom', 'F-02')::info_kontak_stand,
    'https://cdn.yupienclick.id/stand/f02.jpg',
    'https://cdn.yupienclick.id/qris/f02.png',
    -7.333745, 112.788340, TRUE
),
(
    3,
    'Nasi Padang Minang',
    'Makanan',
    ROW('081234567803', 'Kantin FEB', 'B-01')::info_kontak_stand,
    'https://cdn.yupienclick.id/stand/b01.jpg',
    'https://cdn.yupienclick.id/qris/b01.png',
    -7.334120, 112.789050, TRUE
),
(
    4,
    'Es Teh Manis Pak Jo',
    'Minuman',
    ROW('081234567804', 'Kantin FEB', 'B-02')::info_kontak_stand,
    'https://cdn.yupienclick.id/stand/b02.jpg',
    'https://cdn.yupienclick.id/qris/b02.png',
    -7.334160, 112.789090, TRUE
),
(
    5,
    'Kantin Pusat Utama',
    'Makanan & minuman',
    ROW('081234567805', 'Kantin Pusat', 'P-01')::info_kontak_stand,
    'https://cdn.yupienclick.id/stand/p01.jpg',
    'https://cdn.yupienclick.id/qris/p01.png',
    -7.333500, 112.788800, TRUE
);

-- 10 Produk (termasuk produk non-aktif untuk menguji efektivitas Partial Index)
INSERT INTO produk (id_stand, nama_produk, foto_produk, harga, note, stok, max_pemesanan, is_aktif) VALUES
-- Kantin Fasilkom
(1, 'Nasi Goreng Spesial',      'https://cdn.yupienclick.id/produk/p01.jpg', 15000, 'Bisa request level pedas 0-3',        30, 5,  TRUE),
(1, 'Es Jeruk Peras',           'https://cdn.yupienclick.id/produk/p02.jpg',  7000, 'Jeruk peras segar tanpa pemanis',     40, 10, TRUE),
(2, 'Mie Ayam Original',        'https://cdn.yupienclick.id/produk/p03.jpg', 13000, 'Kuah dipisah untuk take-away',        25, 5,  TRUE),
(2, 'Mie Ayam Bakso',           'https://cdn.yupienclick.id/produk/p04.jpg', 16000, 'Termasuk 3 bakso urat',               20, 4,  TRUE),
(2, 'Mie Ayam Jamur Spesial',   'https://cdn.yupienclick.id/produk/p05.jpg', 17000, 'Menu musiman (sedang habis)',          0, 3,  FALSE),
-- Kantin FEB
(3, 'Nasi Rendang',             'https://cdn.yupienclick.id/produk/p06.jpg', 18000, 'Daging sapi empuk + daun singkong',   20, 4,  TRUE),
(3, 'Nasi Ayam Pop',            'https://cdn.yupienclick.id/produk/p07.jpg', 15000, 'Termasuk sambal merah khas Padang',   25, 5,  TRUE),
(4, 'Es Teh Manis Jumbo',       'https://cdn.yupienclick.id/produk/p08.jpg',  5000, 'Cup 22oz, bisa less sugar',           60, 10, TRUE),
-- Kantin Pusat
(5, 'Paket Hemat Nasi+Ayam',    'https://cdn.yupienclick.id/produk/p09.jpg', 20000, 'Gratis es teh tawar',                 35, 6,  TRUE),
(5, 'Gorengan Mix (Isi 5)',     'https://cdn.yupienclick.id/produk/p10.jpg',  5000, 'Tahu isi, bakwan, dan tempe mendoan', 50, 10, TRUE);

-- 5 Transaksi Pesanan Contoh
INSERT INTO pesanan (id_stand, nama_lengkap, npm, no_wa, jam_ambil, total_bayar, bukti_tf_url, status_pesanan, status_konfirmasi_wa) VALUES
(1, 'Andi Pratama',       '2208101001', '085611112201', '10:30:00', 37000, 'https://cdn.yupienclick.id/bukti/tf01.jpg', 'selesai',             TRUE),
(2, 'Siti Nurhaliza',     '2208101002', '085611112202', '11:30:00', 29000, 'https://cdn.yupienclick.id/bukti/tf02.jpg', 'diproses',            TRUE),
(3, 'Rizky Ramadhan',     '2301201015', '085611112203', '12:00:00', 36000, 'https://cdn.yupienclick.id/bukti/tf03.jpg', 'menunggu_konfirmasi', FALSE),
(4, 'Nabila Putri',       '2301201044', '085611112204', '13:15:00', 15000, 'https://cdn.yupienclick.id/bukti/tf04.jpg', 'siap_diambil',        TRUE),
(5, 'Bagas Adi Nugroho',  '2208101099', '085611112205', '14:00:00', 45000, 'https://cdn.yupienclick.id/bukti/tf05.jpg', 'menunggu_konfirmasi', FALSE);

-- Detail Pesanan (kolom subtotal terhitung otomatis oleh GENERATED ALWAYS)
INSERT INTO detail_pesanan (id_pesanan, id_produk, jumlah, harga_satuan) VALUES
-- Pesanan 1 (total 30000 + 7000 = 37000)
(1, 1, 2, 15000),
(1, 2, 1,  7000),
-- Pesanan 2 (total 13000 + 16000 = 29000)
(2, 3, 1, 13000),
(2, 4, 1, 16000),
-- Pesanan 3 (total 36000)
(3, 6, 2, 18000),
-- Pesanan 4 (total 15000)
(4, 8, 3,  5000),
-- Pesanan 5 (total 40000 + 5000 = 45000)
(5, 9,  2, 20000),
(5, 10, 1,  5000);

-- ============================================================================
-- 6. VERIFIKASI STRUKTUR & DATA AWAL
-- ============================================================================
SELECT
    s.id_stand,
    s.nama_toko,
    (s.kontak).area_kantin AS area_kantin,
    (s.kontak).nomor_lapak AS nomor_lapak,
    (s.kontak).no_wa       AS wa_pedagang,
    p.nama_pedagang,
    COUNT(pr.id_produk)    AS total_menu
FROM stand s
JOIN pedagang p       ON p.id_pedagang = s.id_pedagang
LEFT JOIN produk pr   ON pr.id_stand   = s.id_stand
GROUP BY s.id_stand, s.nama_toko, s.kontak, p.nama_pedagang
ORDER BY s.id_stand;
