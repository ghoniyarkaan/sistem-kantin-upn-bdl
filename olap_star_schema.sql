-- ============================================================
--  OLAP STAR SCHEMA - Sistem Pemesanan Kantin UPN
--  Database Engineer 2 | Proyek Sistem Pre-order Kantin UPN
--  Dibuat: 2026-11-30
-- ============================================================

-- ============================================================
-- DROP TABLES (urutan: fact -> dim agar FK aman)
-- ============================================================
DROP TABLE IF EXISTS fakta_penjualan    CASCADE;
DROP TABLE IF EXISTS dim_produk         CASCADE;
DROP TABLE IF EXISTS dim_stand          CASCADE;
DROP TABLE IF EXISTS dim_waktu          CASCADE;

-- ============================================================
-- DIM_WAKTU  — dimensi waktu hierarki lengkap
-- ============================================================
CREATE TABLE dim_waktu (
    id_waktu        SERIAL PRIMARY KEY,
    tanggal         DATE        NOT NULL UNIQUE,
    hari            VARCHAR(20) NOT NULL,   -- Senin, Selasa, ...
    minggu_ke       SMALLINT    NOT NULL,   -- 1-53
    bulan           SMALLINT    NOT NULL,   -- 1-12
    nama_bulan      VARCHAR(20) NOT NULL,
    kuartal         SMALLINT    NOT NULL,   -- 1-4
    tahun           SMALLINT    NOT NULL,
    is_hari_libur   BOOLEAN     NOT NULL DEFAULT FALSE
);

COMMENT ON TABLE dim_waktu IS 'Dimensi waktu untuk analitik OLAP kantin UPN';

-- ============================================================
-- DIM_STAND  — dimensi stand/lapak pedagang
-- ============================================================
CREATE TABLE dim_stand (
    id_stand        SERIAL PRIMARY KEY,
    nama_stand      VARCHAR(100) NOT NULL,
    nama_pedagang   VARCHAR(100) NOT NULL,
    area_kantin     VARCHAR(50)  NOT NULL,  -- Fasilkom / FEB / Pusat
    nomor_lapak     VARCHAR(10),
    aktif           BOOLEAN      NOT NULL DEFAULT TRUE
);

COMMENT ON TABLE dim_stand IS 'Dimensi stand pedagang di kantin UPN';

-- ============================================================
-- DIM_PRODUK  — dimensi produk dengan SCD Tipe 2 (riwayat harga)
--   SCD Type 2: setiap perubahan harga = baris baru
--   is_current = TRUE  → harga berlaku sekarang
-- ============================================================
CREATE TABLE dim_produk (
    id_produk_sk    SERIAL PRIMARY KEY,          -- surrogate key
    id_produk_bk    VARCHAR(20)  NOT NULL,        -- business/natural key
    nama_produk     VARCHAR(150) NOT NULL,
    kategori        VARCHAR(50)  NOT NULL,        -- Foods / Drinks / Dessert / Snack
    harga           NUMERIC(12, 2) NOT NULL,
    id_stand        INT          NOT NULL REFERENCES dim_stand(id_stand),
    -- SCD Type 2 tracking columns
    tanggal_mulai   DATE         NOT NULL,
    tanggal_selesai DATE,                         -- NULL = masih berlaku
    is_current      BOOLEAN      NOT NULL DEFAULT TRUE,
    versi           SMALLINT     NOT NULL DEFAULT 1
);

COMMENT ON TABLE dim_produk IS
    'Dimensi produk dengan SCD Tipe 2 — setiap perubahan harga menghasilkan baris baru';

-- Index untuk mempercepat lookup produk aktif
CREATE INDEX idx_dim_produk_bk_current ON dim_produk (id_produk_bk, is_current);

-- ============================================================
-- FAKTA_PENJUALAN  — tabel fakta transaksi
-- ============================================================
CREATE TABLE fakta_penjualan (
    id_fakta        BIGSERIAL PRIMARY KEY,
    id_waktu        INT            NOT NULL REFERENCES dim_waktu(id_waktu),
    id_stand        INT            NOT NULL REFERENCES dim_stand(id_stand),
    id_produk_sk    INT            NOT NULL REFERENCES dim_produk(id_produk_sk),
    id_transaksi    VARCHAR(30)    NOT NULL,  -- kode unik transaksi
    jumlah_item     SMALLINT       NOT NULL CHECK (jumlah_item > 0),
    harga_satuan    NUMERIC(12, 2) NOT NULL,
    total_harga     NUMERIC(14, 2) GENERATED ALWAYS AS (jumlah_item * harga_satuan) STORED,
    metode_bayar    VARCHAR(20)    NOT NULL DEFAULT 'tunai',  -- tunai / qris / dompetdigital
    jam_pesan       TIME           NOT NULL,
    created_at      TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE fakta_penjualan IS 'Tabel fakta transaksi penjualan kantin UPN';

CREATE INDEX idx_fakta_waktu  ON fakta_penjualan (id_waktu);
CREATE INDEX idx_fakta_stand  ON fakta_penjualan (id_stand);
CREATE INDEX idx_fakta_produk ON fakta_penjualan (id_produk_sk);

-- ============================================================
-- INSERT DATA DIMENSI
-- ============================================================

-- dim_waktu (10 hari kerja)
INSERT INTO dim_waktu (tanggal, hari, minggu_ke, bulan, nama_bulan, kuartal, tahun, is_hari_libur) VALUES
('2026-11-23', 'Senin',  48, 11, 'November', 4, 2026, FALSE),
('2026-11-24', 'Selasa', 48, 11, 'November', 4, 2026, FALSE),
('2026-11-25', 'Rabu',   48, 11, 'November', 4, 2026, FALSE),
('2026-11-26', 'Kamis',  48, 11, 'November', 4, 2026, FALSE),
('2026-11-27', 'Jumat',  48, 11, 'November', 4, 2026, FALSE),
('2026-11-28', 'Sabtu',  48, 11, 'November', 4, 2026, FALSE),
('2026-11-29', 'Minggu', 48, 11, 'November', 4, 2026, TRUE),
('2026-11-30', 'Senin',  49, 11, 'November', 4, 2026, FALSE),
('2026-12-01', 'Selasa', 49, 12, 'Desember', 4, 2026, FALSE),
('2026-12-02', 'Rabu',   49, 12, 'Desember', 4, 2026, FALSE);

-- dim_stand
INSERT INTO dim_stand (nama_stand, nama_pedagang, area_kantin, nomor_lapak, aktif) VALUES
('Warung Pak Budi',    'Budi Santoso',   'Fasilkom', 'F-01', TRUE),
('Mie Ayam Bu Sari',   'Sari Wulandari', 'Fasilkom', 'F-02', TRUE),
('Nasi Padang Minang', 'Ahmad Nasir',    'FEB',      'B-01', TRUE),
('Es Teh Manis Pak Jo','Joko Widodo',    'FEB',      'B-02', TRUE),
('Kantin Pusat Utama', 'Dewi Rahayu',   'Pusat',    'P-01', TRUE);

-- dim_produk (SCD Type 2: produk P001 punya 2 versi — riwayat kenaikan harga)
INSERT INTO dim_produk (id_produk_bk, nama_produk, kategori, harga, id_stand, tanggal_mulai, tanggal_selesai, is_current, versi) VALUES
-- Stand F-01
('P001', 'Nasi Goreng Spesial',  'Foods',    12000, 1, '2026-01-01', '2026-10-31', FALSE, 1),  -- harga lama
('P001', 'Nasi Goreng Spesial',  'Foods',    15000, 1, '2026-11-01', NULL,          TRUE,  2),  -- harga baru (SCD Type 2)
('P002', 'Es Jeruk Peras',       'Drinks',    7000, 1, '2026-01-01', NULL,          TRUE,  1),
-- Stand F-02
('P003', 'Mie Ayam Original',    'Foods',    13000, 2, '2026-01-01', NULL,          TRUE,  1),
('P004', 'Mie Ayam Bakso',       'Foods',    16000, 2, '2026-01-01', NULL,          TRUE,  1),
-- Stand B-01
('P005', 'Nasi Rendang',         'Foods',    18000, 3, '2026-01-01', NULL,          TRUE,  1),
('P006', 'Nasi Ayam Pop',        'Foods',    15000, 3, '2026-01-01', NULL,          TRUE,  1),
-- Stand B-02
('P007', 'Es Teh Manis',         'Drinks',    5000, 4, '2026-01-01', NULL,          TRUE,  1),
('P008', 'Es Campur',            'Dessert',   8000, 4, '2026-01-01', NULL,          TRUE,  1),
-- Stand P-01
('P009', 'Paket Hemat Nasi+Lauk','Foods',    20000, 5, '2026-01-01', NULL,          TRUE,  1),
('P010', 'Gorengan Mix',         'Snack',     5000, 5, '2026-01-01', NULL,          TRUE,  1);

-- ============================================================
-- INSERT 10 TRANSAKSI DUMMY
-- ============================================================
INSERT INTO fakta_penjualan
    (id_waktu, id_stand, id_produk_sk, id_transaksi, jumlah_item, harga_satuan, metode_bayar, jam_pesan)
VALUES
-- Tanggal 23 Nov (id_waktu=1)
(1, 1, 2,  'TRX-20261123-001', 2, 15000, 'qris',         '08:15:00'),
(1, 2, 4,  'TRX-20261123-002', 1, 13000, 'tunai',        '09:30:00'),
(1, 3, 6,  'TRX-20261123-003', 3, 18000, 'tunai',        '11:00:00'),
-- Tanggal 24 Nov (id_waktu=2)
(2, 1, 3,  'TRX-20261124-001', 2,  7000, 'dompetdigital','08:45:00'),
(2, 4, 8,  'TRX-20261124-002', 4,  5000, 'tunai',        '10:00:00'),
(2, 5, 11, 'TRX-20261124-003', 1, 20000, 'qris',         '12:30:00'),
-- Tanggal 25 Nov (id_waktu=3)
(3, 2, 5,  'TRX-20261125-001', 2, 16000, 'tunai',        '09:00:00'),
(3, 3, 7,  'TRX-20261125-002', 1, 15000, 'qris',         '11:15:00'),
-- Tanggal 30 Nov (id_waktu=8)
(8, 4, 9,  'TRX-20261130-001', 3,  8000, 'dompetdigital','13:00:00'),
(8, 5,  1, 'TRX-20261130-002', 5,  5000, 'tunai',        '14:30:00');

-- ============================================================
-- VERIFY
-- ============================================================
SELECT
    'fakta_penjualan' AS tabel, COUNT(*) AS jumlah_baris FROM fakta_penjualan
UNION ALL SELECT 'dim_waktu',  COUNT(*) FROM dim_waktu
UNION ALL SELECT 'dim_stand',  COUNT(*) FROM dim_stand
UNION ALL SELECT 'dim_produk', COUNT(*) FROM dim_produk;
