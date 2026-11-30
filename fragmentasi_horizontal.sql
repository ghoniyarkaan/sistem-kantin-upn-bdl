-- ============================================================
--  FRAGMENTASI HORIZONTAL — Sistem Pemesanan Kantin UPN
--  Partisi berdasarkan area kantin (Fasilkom / FEB / Pusat)
--  Database Engineer 2 | Proyek Sistem Pre-order Kantin UPN
--  Dibuat: 2026-11-30
-- ============================================================

-- ============================================================
-- DROP TABEL LAMA (clean slate)
-- ============================================================
DROP TABLE IF EXISTS transaksi_kantin_fasilkom CASCADE;
DROP TABLE IF EXISTS transaksi_kantin_feb       CASCADE;
DROP TABLE IF EXISTS transaksi_kantin_pusat     CASCADE;
DROP TABLE IF EXISTS transaksi_kantin           CASCADE;

-- ============================================================
-- TABEL INDUK PARTISI (declarative partitioning PostgreSQL)
-- Fragmentasi horizontal berdasarkan kolom area_kantin
-- ============================================================
CREATE TABLE transaksi_kantin (
    id_transaksi    BIGSERIAL,
    kode_transaksi  VARCHAR(30)    NOT NULL,
    area_kantin     VARCHAR(20)    NOT NULL,  -- nilai: 'Fasilkom' | 'FEB' | 'Pusat'
    id_stand        INT            NOT NULL,
    nama_stand      VARCHAR(100)   NOT NULL,
    id_produk       VARCHAR(20)    NOT NULL,
    nama_produk     VARCHAR(150)   NOT NULL,
    kategori        VARCHAR(50)    NOT NULL,
    jumlah_item     SMALLINT       NOT NULL CHECK (jumlah_item > 0),
    harga_satuan    NUMERIC(12,2)  NOT NULL,
    total_harga     NUMERIC(14,2)  NOT NULL,
    metode_bayar    VARCHAR(20)    NOT NULL DEFAULT 'tunai',
    jam_pesan       TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id_transaksi, area_kantin)         -- PK harus menyertakan kolom partisi
) PARTITION BY LIST (area_kantin);

COMMENT ON TABLE transaksi_kantin IS
    'Tabel partisi induk — fragmentasi horizontal berdasarkan area kantin UPN';

-- ============================================================
-- PARTISI 1 — Kantin Fasilkom
-- ============================================================
CREATE TABLE transaksi_kantin_fasilkom
    PARTITION OF transaksi_kantin
    FOR VALUES IN ('Fasilkom');

COMMENT ON TABLE transaksi_kantin_fasilkom IS
    'Fragment horizontal: Transaksi Kantin Fasilkom UPN';

-- ============================================================
-- PARTISI 2 — Kantin FEB (Fakultas Ekonomi & Bisnis)
-- ============================================================
CREATE TABLE transaksi_kantin_feb
    PARTITION OF transaksi_kantin
    FOR VALUES IN ('FEB');

COMMENT ON TABLE transaksi_kantin_feb IS
    'Fragment horizontal: Transaksi Kantin FEB UPN';

-- ============================================================
-- PARTISI 3 — Kantin Pusat
-- ============================================================
CREATE TABLE transaksi_kantin_pusat
    PARTITION OF transaksi_kantin
    FOR VALUES IN ('Pusat');

COMMENT ON TABLE transaksi_kantin_pusat IS
    'Fragment horizontal: Transaksi Kantin Pusat UPN';

-- Index per partisi untuk performa query
CREATE INDEX idx_fkom_stand   ON transaksi_kantin_fasilkom (id_stand);
CREATE INDEX idx_fkom_waktu   ON transaksi_kantin_fasilkom (jam_pesan);
CREATE INDEX idx_feb_stand    ON transaksi_kantin_feb       (id_stand);
CREATE INDEX idx_feb_waktu    ON transaksi_kantin_feb       (jam_pesan);
CREATE INDEX idx_pusat_stand  ON transaksi_kantin_pusat     (id_stand);
CREATE INDEX idx_pusat_waktu  ON transaksi_kantin_pusat     (jam_pesan);

-- ============================================================
-- INSERT DATA CONTOH (router ke partisi otomatis)
-- ============================================================

-- ● Kantin Fasilkom
INSERT INTO transaksi_kantin
    (kode_transaksi, area_kantin, id_stand, nama_stand, id_produk, nama_produk, kategori, jumlah_item, harga_satuan, total_harga, metode_bayar, jam_pesan)
VALUES
('TRX-FK-0001', 'Fasilkom', 1, 'Warung Pak Budi',  'P001', 'Nasi Goreng Spesial', 'Makanan', 2, 15000, 30000, 'qris',         '2026-11-30 08:15:00+07'),
('TRX-FK-0002', 'Fasilkom', 1, 'Warung Pak Budi',  'P002', 'Es Jeruk Peras',      'Minuman', 3,  7000, 21000, 'tunai',        '2026-11-30 08:20:00+07'),
('TRX-FK-0003', 'Fasilkom', 2, 'Mie Ayam Bu Sari', 'P003', 'Mie Ayam Original',   'Makanan', 1, 13000, 13000, 'dompetdigital','2026-11-30 09:00:00+07'),
('TRX-FK-0004', 'Fasilkom', 2, 'Mie Ayam Bu Sari', 'P004', 'Mie Ayam Bakso',      'Makanan', 2, 16000, 32000, 'tunai',        '2026-11-30 10:30:00+07'),
('TRX-FK-0005', 'Fasilkom', 1, 'Warung Pak Budi',  'P001', 'Nasi Goreng Spesial', 'Makanan', 1, 15000, 15000, 'qris',         '2026-11-30 11:45:00+07');

-- ● Kantin FEB
INSERT INTO transaksi_kantin
    (kode_transaksi, area_kantin, id_stand, nama_stand, id_produk, nama_produk, kategori, jumlah_item, harga_satuan, total_harga, metode_bayar, jam_pesan)
VALUES
('TRX-FB-0001', 'FEB', 3, 'Nasi Padang Minang',  'P005', 'Nasi Rendang',   'Makanan', 3, 18000, 54000, 'qris',  '2026-11-30 11:00:00+07'),
('TRX-FB-0002', 'FEB', 3, 'Nasi Padang Minang',  'P006', 'Nasi Ayam Pop',  'Makanan', 2, 15000, 30000, 'tunai', '2026-11-30 12:00:00+07'),
('TRX-FB-0003', 'FEB', 4, 'Es Teh Manis Pak Jo', 'P007', 'Es Teh Manis',   'Minuman', 5,  5000, 25000, 'tunai', '2026-11-30 12:15:00+07'),
('TRX-FB-0004', 'FEB', 4, 'Es Teh Manis Pak Jo', 'P008', 'Es Campur',      'Minuman', 2,  8000, 16000, 'qris',  '2026-11-30 13:00:00+07');

-- ● Kantin Pusat
INSERT INTO transaksi_kantin
    (kode_transaksi, area_kantin, id_stand, nama_stand, id_produk, nama_produk, kategori, jumlah_item, harga_satuan, total_harga, metode_bayar, jam_pesan)
VALUES
('TRX-PS-0001', 'Pusat', 5, 'Kantin Pusat Utama', 'P009', 'Paket Hemat Nasi+Lauk', 'Makanan', 4, 20000, 80000,  'dompetdigital','2026-11-30 11:30:00+07'),
('TRX-PS-0002', 'Pusat', 5, 'Kantin Pusat Utama', 'P010', 'Gorengan Mix',          'Snack',   6,  5000, 30000,  'tunai',        '2026-11-30 14:00:00+07'),
('TRX-PS-0003', 'Pusat', 5, 'Kantin Pusat Utama', 'P009', 'Paket Hemat Nasi+Lauk', 'Makanan', 2, 20000, 40000,  'qris',         '2026-11-30 14:30:00+07');

-- ============================================================
-- VERIFIKASI — lihat distribusi data per partisi
-- ============================================================
SELECT
    tableoid::regclass            AS partisi,
    area_kantin,
    COUNT(*)                      AS jumlah_transaksi,
    SUM(total_harga)              AS total_omzet
FROM transaksi_kantin
GROUP BY tableoid::regclass, area_kantin
ORDER BY partisi;

-- Query spesifik per area (partition pruning)
SELECT kode_transaksi, nama_stand, nama_produk, total_harga
FROM transaksi_kantin
WHERE area_kantin = 'Fasilkom'
ORDER BY jam_pesan;
