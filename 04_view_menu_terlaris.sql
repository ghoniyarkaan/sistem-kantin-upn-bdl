DROP VIEW IF EXISTS public.v_menu_terlaris;

CREATE VIEW public.v_menu_terlaris AS
SELECT
  ds.nama_stand,
  dp.nama_produk,
  dp.kategori,
  SUM(fp.jumlah_item) AS total_terjual,
  SUM(fp.total_harga) AS total_omzet,
  RANK() OVER (ORDER BY SUM(fp.jumlah_item) DESC) AS peringkat
FROM public.fakta_penjualan fp
JOIN public.dim_produk dp ON fp.id_produk_sk = dp.id_produk_sk
JOIN public.dim_stand ds ON fp.id_stand = ds.id_stand
GROUP BY ds.nama_stand, dp.nama_produk, dp.kategori
ORDER BY peringkat ASC;

GRANT SELECT ON public.v_menu_terlaris TO anon, authenticated;