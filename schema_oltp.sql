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
    CONSTRAINT chk_stand_jenis_toko CHECK (jenis_toko IN ('Foods', 'Drinks', 'Foods & Drinks', 'Dessert', 'Snack')),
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
-- 5. VERIFIKASI STRUKTUR & DATA AWAL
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
