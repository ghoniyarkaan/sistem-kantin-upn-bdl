CREATE OR REPLACE VIEW public.v_menu_terlaris AS
SELECT 
    ds.nama_stand_sk,
    dp.nama_produk_sk,
    dp.kategori,
    SUM(fp.jumlah_terjual) AS total_terjual,
    SUM(fp.total_pendapatan) AS total_omzet,
    RANK() OVER (ORDER BY SUM(fp.jumlah_terjual) DESC) AS peringkat
FROM public.fakta_penjualan fp
JOIN public.dim_produk dp ON fp.id_produk_sk = dp.id_produk_sk
JOIN public.dim_stand ds ON fp.id_stand_sk = ds.id_stand_sk
GROUP BY ds.nama_stand, dp.nama_produk, dp.kategori
ORDER BY peringkat ASC;

-- Pastikan bisa dibaca oleh frontend (anon key)
GRANT SELECT ON public.v_menu_terlaris TO anon, authenticated;