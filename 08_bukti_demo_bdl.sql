-- BUKTI A: Object-Relational (Tipe Komposit info_kontak_stand)
SELECT id_stand, nama_toko, (kontak_stand).area_kantin, (kontak_stand).nomor_lapak
FROM public.v_stand_object_relational;

-- BUKTI B: Query Optimization (EXPLAIN ANALYZE + Index)
EXPLAIN ANALYZE
SELECT id, buyer_name, total, status
FROM public.orders
WHERE merchant_id = (SELECT id FROM public.merchants LIMIT 1)
  AND status = 'Selesai';

-- BUKTI C: Fragmentasi Horizontal (Partition Pruning per Area Kantin)
EXPLAIN ANALYZE
SELECT * FROM public.transaksi_kantin
WHERE area_kantin = 'Pusat';

-- BUKTI D: OLAP ROLLUP (Rekap Omzet Harian & Total Asli)
SELECT
    COALESCE(ds.nama_stand, '=== TOTAL SEMUA STAND ===') AS stand,
    COALESCE(dw.tanggal::TEXT, 'Subtotal Stand') AS tanggal,
    SUM(fp.jumlah_item) AS total_porsi,
    SUM(fp.total_harga) AS total_omzet
FROM public.fakta_penjualan fp
JOIN public.dim_stand ds ON fp.id_stand = ds.id_stand
JOIN public.dim_waktu dw ON fp.id_waktu = dw.id_waktu
GROUP BY ROLLUP (ds.nama_stand, dw.tanggal);