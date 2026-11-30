-- ============================================================
--  OLAP QUERIES — Sistem Pemesanan Kantin UPN
--  Kueri analitik: ROLLUP, CUBE, RANK()
--  Database Engineer 2 | Proyek Sistem Pre-order Kantin UPN
--  Dibuat: 2026-11-30
-- ============================================================

-- ============================================================
-- QUERY 1 — ROLLUP: Omzet Harian per Stand per Area
--   Hierarki: Area Kantin → Stand → Tanggal → GRAND TOTAL
-- ============================================================
SELECT
    s.area_kantin,
    s.nama_stand,
    w.tanggal,
    SUM(f.total_harga)  AS omzet,
    COUNT(f.id_fakta)   AS jumlah_transaksi,
    -- Kolom bantu untuk label subtotal
    CASE
        WHEN GROUPING(w.tanggal)   = 1 AND GROUPING(s.nama_stand) = 1
             AND GROUPING(s.area_kantin) = 1 THEN 'GRAND TOTAL'
        WHEN GROUPING(w.tanggal)   = 1 AND GROUPING(s.nama_stand) = 1 THEN 'SUBTOTAL AREA'
        WHEN GROUPING(w.tanggal)   = 1                               THEN 'SUBTOTAL STAND'
        ELSE 'DETAIL'
    END AS jenis_baris
FROM fakta_penjualan    f
JOIN dim_stand          s ON s.id_stand     = f.id_stand
JOIN dim_waktu          w ON w.id_waktu     = f.id_waktu
GROUP BY ROLLUP (s.area_kantin, s.nama_stand, w.tanggal)
ORDER BY
    s.area_kantin NULLS LAST,
    s.nama_stand  NULLS LAST,
    w.tanggal     NULLS LAST;

-- ============================================================
-- QUERY 2 — CUBE: Omzet Multi-Dimensi (Area × Kategori × Bulan)
--   Menghasilkan semua kombinasi subtotal (2^3 = 8 kelompok)
-- ============================================================
SELECT
    s.area_kantin,
    p.kategori,
    w.nama_bulan,
    w.tahun,
    SUM(f.total_harga)  AS omzet,
    COUNT(f.id_fakta)   AS jumlah_transaksi,
    GROUPING(s.area_kantin) AS g_area,
    GROUPING(p.kategori)    AS g_kategori,
    GROUPING(w.nama_bulan)  AS g_bulan
FROM fakta_penjualan    f
JOIN dim_stand          s ON s.id_stand      = f.id_stand
JOIN dim_produk         p ON p.id_produk_sk  = f.id_produk_sk
JOIN dim_waktu          w ON w.id_waktu      = f.id_waktu
GROUP BY CUBE (s.area_kantin, p.kategori, w.nama_bulan, w.tahun)
ORDER BY
    g_area, g_kategori, g_bulan,
    s.area_kantin NULLS LAST,
    p.kategori    NULLS LAST,
    w.tahun       NULLS LAST,
    w.nama_bulan  NULLS LAST;

-- ============================================================
-- QUERY 3 — RANK(): Peringkat Menu Terlaris per Area Kantin
--   Menggunakan RANK() dan DENSE_RANK() sekaligus
-- ============================================================
WITH penjualan_menu AS (
    SELECT
        s.area_kantin,
        p.nama_produk,
        p.kategori,
        SUM(f.jumlah_item)  AS total_terjual,
        SUM(f.total_harga)  AS total_omzet
    FROM fakta_penjualan    f
    JOIN dim_stand          s ON s.id_stand      = f.id_stand
    JOIN dim_produk         p ON p.id_produk_sk  = f.id_produk_sk
    GROUP BY s.area_kantin, p.nama_produk, p.kategori
)
SELECT
    area_kantin,
    nama_produk,
    kategori,
    total_terjual,
    total_omzet,
    RANK()       OVER (PARTITION BY area_kantin ORDER BY total_terjual DESC) AS rank_terjual,
    DENSE_RANK() OVER (PARTITION BY area_kantin ORDER BY total_omzet  DESC) AS dense_rank_omzet,
    ROW_NUMBER() OVER (PARTITION BY area_kantin ORDER BY total_omzet  DESC) AS row_num
FROM penjualan_menu
ORDER BY area_kantin, rank_terjual;

-- ============================================================
-- QUERY 4 — Laporan Omzet Harian Ringkasan (per tanggal)
--   ROLLUP sederhana: Tanggal → Total bulan
-- ============================================================
SELECT
    w.tanggal,
    w.hari,
    SUM(f.total_harga)                                       AS omzet_harian,
    COUNT(DISTINCT f.id_transaksi)                           AS jumlah_transaksi,
    ROUND(AVG(f.total_harga), 2)                             AS rata_rata_per_transaksi,
    SUM(SUM(f.total_harga)) OVER (ORDER BY w.tanggal
        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)   AS omzet_kumulatif
FROM fakta_penjualan    f
JOIN dim_waktu          w ON w.id_waktu = f.id_waktu
GROUP BY ROLLUP (w.tanggal, w.hari)
ORDER BY w.tanggal NULLS LAST;

-- ============================================================
-- QUERY 5 — TOP 3 Menu Terlaris Global + % Kontribusi Omzet
-- ============================================================
WITH base AS (
    SELECT
        p.nama_produk,
        p.kategori,
        s.nama_stand,
        SUM(f.jumlah_item)  AS total_terjual,
        SUM(f.total_harga)  AS total_omzet
    FROM fakta_penjualan    f
    JOIN dim_produk         p ON p.id_produk_sk = f.id_produk_sk
    JOIN dim_stand          s ON s.id_stand      = f.id_stand
    GROUP BY p.nama_produk, p.kategori, s.nama_stand
),
grand AS (
    SELECT SUM(total_omzet) AS grand_total FROM base
)
SELECT
    b.nama_produk,
    b.kategori,
    b.nama_stand,
    b.total_terjual,
    b.total_omzet,
    RANK() OVER (ORDER BY b.total_omzet DESC)                            AS rank_global,
    ROUND(b.total_omzet / g.grand_total * 100, 2)                       AS pct_kontribusi
FROM base b, grand g
ORDER BY rank_global
LIMIT 10;
