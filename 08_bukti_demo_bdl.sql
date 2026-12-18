-- ============================================================================
-- 08_bukti_demo_bdl.sql
-- Skrip Pengujian & Pembuktian Materi Basis Data Lanjut (Bab 6, 7, 12, 13, 14)
-- Proyek: Sistem Pre-order Kantin Digital UPN "Veteran" Jawa Timur (YupienClick)
-- ============================================================================

-- ============================================================================
-- BAGIAN 1 (BAB 6 & BAB 7): STATISTIK OPTIMIZER (ANALYZE) & QUERY EXECUTION PLAN
-- ============================================================================

-- 1.1 Perbarui statistik histogram & kardinalitas tabel inti untuk Query Planner
ANALYZE public.orders;
ANALYZE public.products;
ANALYZE public.merchants;
ANALYZE public.fakta_penjualan;
ANALYZE public.transaksi_kantin;

-- 1.2 Bukti (a): Pemanfaatan Indeks B-Tree Fase 4 (idx_orders_merchant_created)
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, buyer_name, total, status, created_at
FROM public.orders
WHERE merchant_id = (SELECT id FROM public.merchants LIMIT 1)
ORDER BY created_at DESC
LIMIT 20;

-- 1.3 Bukti (a2): Pemanfaatan Indeks B-Tree Fase 4 (idx_orders_wa_code & idx_products_merchant_id)
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, buyer_name, status, total
FROM public.orders
WHERE wa = (SELECT wa FROM public.orders WHERE wa IS NOT NULL LIMIT 1);

EXPLAIN (ANALYZE, BUFFERS)
SELECT id, name, category, price, stock
FROM public.products
WHERE merchant_id = (SELECT id FROM public.merchants LIMIT 1);

-- 1.4 Bukti (b): Fragmentasi Horizontal — Partition Pruning pada public.transaksi_kantin
EXPLAIN (ANALYZE, BUFFERS)
SELECT kode_transaksi, area_kantin, nama_stand, nama_produk, total_harga, jam_pesan
FROM public.transaksi_kantin
WHERE area_kantin = 'Pusat'
ORDER BY jam_pesan DESC;

-- 1.5 Bukti (c): Pemilihan Algoritma Join (Hash/Nested Loop/Merge Join) pada Star Schema OLAP
EXPLAIN (ANALYZE, BUFFERS)
SELECT
  ds.area_kantin,
  ds.nama_stand,
  dw.nama_bulan,
  dp.kategori,
  SUM(fp.jumlah_item) AS total_porsi,
  SUM(fp.total_harga) AS total_omzet
FROM public.fakta_penjualan fp
JOIN public.dim_stand  ds ON ds.id_stand     = fp.id_stand
JOIN public.dim_waktu  dw ON dw.id_waktu     = fp.id_waktu
JOIN public.dim_produk dp ON dp.id_produk_sk = fp.id_produk_sk
GROUP BY ds.area_kantin, ds.nama_stand, dw.nama_bulan, dp.kategori
ORDER BY total_omzet DESC;

-- ============================================================================
-- BAGIAN 2 (BAB 12): OBJECT-RELATIONAL (ORDBMS) & SQL/XML
-- ============================================================================

-- 2.1 Tipe Komposit info_kontak_stand (07_final_bdl_compliance.sql)
SELECT id_stand, nama_toko, (kontak_stand).area_kantin, (kontak_stand).nomor_lapak
FROM public.v_stand_object_relational
LIMIT 10;

-- 2.2 Tipe Komposit ringkasan_menu_stand (11_penguatan_materi_bdl.sql)
SELECT nama_stand, area_kantin, (detail_menu).nama_menu, (detail_menu).harga, (detail_menu).status_stok
FROM public.v_katalog_ordbms
LIMIT 10;

-- 2.3 Uji Cepat Ekspor Katalog XML Berakar Tunggal (XMLELEMENT, XMLATTRIBUTES, XMLFOREST, XMLAGG)
SELECT public.fn_export_katalog_xml();

-- ============================================================================
-- BAGIAN 3 (BAB 13): OLAP MATERIALIZED VIEW, ROLLUP, CUBE, GROUPING SETS, PIVOT, & WINDOW
-- ============================================================================

-- 3.1 Uji Cepat Materialized View Cuboid Bulanan per Stand
SELECT * FROM public.mv_olap_omzet_stand_bulanan
ORDER BY tahun DESC, bulan DESC, total_omzet DESC;

-- 3.2 Uji Cepat ROLLUP + GROUPING(), CUBE, GROUPING SETS, Pivot FILTER, & Window Functions
SELECT * FROM public.v_olap_rollup_area_stand;
SELECT * FROM public.v_olap_cube_area_kategori;
SELECT * FROM public.v_olap_grouping_sets_ringkas;
SELECT * FROM public.v_olap_pivot_kategori_stand;
SELECT * FROM public.v_olap_tren_harian_window;

-- ============================================================================
-- BAGIAN 4 (BAB 14): KEAMANAN BERLAPIS (VIEW PEMBATAS KOLOM PUBLIK)
-- ============================================================================

-- 4.1 View Publik Ringkas tanpa mengekspos No. WA penuh, NPM, atau foto bukti transfer
SELECT * FROM public.v_pesanan_publik_ringkas
ORDER BY created_at DESC
LIMIT 10;
