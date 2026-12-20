-- ============================================================================
-- 11_penguatan_materi_bdl.sql
-- Penguatan Materi SQL Basis Data Lanjut (Bab 12, Bab 13, dan Bab 14)
-- Proyek: Sistem Pre-order Kantin Digital UPN "Veteran" Jawa Timur (YupienClick)
-- Sifat : 100% IDEMPOTEN (aman dijalankan ulang di SQL Editor Supabase)
-- Catatan: Tidak mengubah kontrak input/output RPC existing di App Backend/app.js
-- ============================================================================

-- ============================================================================
-- BLOK A (BAB 12 — ORDBMS & SQL/XML)
-- ============================================================================

-- A.1 Tipe Komposit (Object-Relational) untuk ringkasan katalog menu per stand
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public' AND t.typname = 'ringkasan_menu_stand'
  ) THEN
    CREATE TYPE public.ringkasan_menu_stand AS (
      nama_menu   TEXT,
      kategori    TEXT,
      harga       NUMERIC(12, 2),
      stok        INT,
      status_stok TEXT
    );
  END IF;
END $$;

-- View Object-Relational yang memanfaatkan tipe komposit ringkasan_menu_stand
CREATE OR REPLACE VIEW public.v_katalog_ordbms AS
SELECT
  m.id AS merchant_id,
  m.shop_name AS nama_stand,
  m.area AS area_kantin,
  m.lapak AS nomor_lapak,
  m.is_open AS stand_buka,
  ROW(
    p.name::TEXT,
    COALESCE(p.category, 'Foods')::TEXT,
    COALESCE(p.price, 0)::NUMERIC(12, 2),
    COALESCE(p.stock, 0)::INT,
    CASE
      WHEN COALESCE(p.stock, 0) = 0 THEN 'HABIS'
      WHEN COALESCE(p.stock, 0) <= 10 THEN 'MENIPIS'
      ELSE 'AMAN'
    END::TEXT
  )::public.ringkasan_menu_stand AS detail_menu
FROM public.merchants m
JOIN public.products p ON p.merchant_id::TEXT = m.id::TEXT
ORDER BY m.shop_name ASC, p.name ASC;

GRANT SELECT ON public.v_katalog_ordbms TO anon, authenticated;

-- A.2 Fungsi SQL/XML: fn_export_katalog_xml()
-- Menggunakan XMLELEMENT, XMLATTRIBUTES, XMLFOREST, dan XMLAGG
-- Menghasilkan 1 dokumen XML valid berakar tunggal <katalog_yupienclick>
CREATE OR REPLACE FUNCTION public.fn_export_katalog_xml()
RETURNS XML
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH menu_per_stand AS (
    SELECT
      m.id,
      m.shop_name,
      COALESCE(m.area, 'Kantin Pusat') AS area,
      COALESCE(m.lapak, '-') AS lapak,
      COALESCE(m.shop_type, 'Foods') AS shop_type,
      COALESCE(m.is_open, FALSE) AS is_open,
      XMLAGG(
        XMLELEMENT(
          NAME "menu",
          XMLATTRIBUTES(
            p.id AS "id",
            COALESCE(p.category, 'Foods') AS "kategori",
            CASE
              WHEN COALESCE(p.stock, 0) = 0 THEN 'HABIS'
              WHEN COALESCE(p.stock, 0) <= 10 THEN 'MENIPIS'
              ELSE 'AMAN'
            END AS "status_stok"
          ),
          XMLFOREST(
            p.name AS "nama_menu",
            COALESCE(p.price, 0) AS "harga_rp",
            COALESCE(p.stock, 0) AS "stok",
            COALESCE(p.max_order, 5) AS "maks_pesan"
          )
        )
        ORDER BY p.name ASC
      ) FILTER (WHERE p.id IS NOT NULL) AS xml_menus,
      COUNT(p.id)::INT AS jumlah_menu
    FROM public.merchants m
    LEFT JOIN public.products p ON p.merchant_id::TEXT = m.id::TEXT
    GROUP BY m.id, m.shop_name, m.area, m.lapak, m.shop_type, m.is_open
  )
  SELECT XMLELEMENT(
    NAME "katalog_yupienclick",
    XMLATTRIBUTES(
      'YupienClick UPN Veteran Jawa Timur' AS "sistem",
      to_char(now() AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD"T"HH24:MI:SS+07:00') AS "generated_at",
      COUNT(*)::INT AS "total_stand"
    ),
    XMLAGG(
      XMLELEMENT(
        NAME "stand",
        XMLATTRIBUTES(
          ms.id AS "id",
          ms.area AS "area",
          ms.lapak AS "lapak",
          CASE WHEN ms.is_open THEN 'BUKA' ELSE 'TUTUP' END AS "status",
          ms.jumlah_menu AS "jumlah_menu"
        ),
        XMLFOREST(
          ms.shop_name AS "nama_stand",
          ms.shop_type AS "jenis_toko"
        ),
        XMLELEMENT(NAME "daftar_menu", ms.xml_menus)
      )
      ORDER BY ms.shop_name ASC
    )
  )
  FROM menu_per_stand ms;
$$;

REVOKE ALL ON FUNCTION public.fn_export_katalog_xml() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_export_katalog_xml() TO anon, authenticated;

-- ============================================================================
-- BLOK B (BAB 14 — KEAMANAN BERLAPIS: PGCRYPTO, APPEND-ONLY AUDIT, & VIEW)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- B.1 Audit & Migrasi Aman Bcrypt pada public.admin_config
-- Verifikasi: 10_fase4_security_rls_indexes.sql sudah mendefinisikan
-- fn_verify_admin_pin(p_pin TEXT) menggunakan crypt(btrim(p_pin), v_hash).
-- Blok di bawah ini memastikan jika di database live masih ada PIN polos
-- (belum diawali prefix bcrypt $2a$ / $2b$ / $2y$), nilainya otomatis
-- dikonversi aman ke bcrypt cost 8 (gen_salt('bf', 8)) tanpa memutus login.
DO $$
BEGIN
  IF to_regclass('public.admin_config') IS NOT NULL THEN
    UPDATE public.admin_config
    SET secret_hash = crypt(btrim(secret_hash), gen_salt('bf', 8)),
        updated_at = now()
    WHERE config_key IN ('admin_pin', 'admin_pin_hash')
      AND secret_hash IS NOT NULL
      AND secret_hash !~ '^\$2[aby]\$';
  END IF;
END $$;

-- B.2 Jamin tabel audit bersifat APPEND-ONLY bagi peran anon & authenticated
-- (mencegah modifikasi/penghapusan jejak audit stok & riwayat harga SCD2)
DO $$
BEGIN
  IF to_regclass('public.stock_logs') IS NOT NULL THEN
    REVOKE UPDATE, DELETE ON public.stock_logs FROM anon, authenticated;
  END IF;
  IF to_regclass('public.product_price_history') IS NOT NULL THEN
    REVOKE UPDATE, DELETE ON public.product_price_history FROM anon, authenticated;
  END IF;
END $$;

-- B.3 View Pembatas Kolom Publik (Column-Level Projection & Data Masking)
-- Tidak mengekspos nomor WA penuh, NPM/nomor_identitas, foto bukti bayar,
-- maupun nama lengkap pembeli — aman untuk papan antrean/monitoring publik.
CREATE OR REPLACE VIEW public.v_pesanan_publik_ringkas AS
SELECT
  regexp_replace(COALESCE(o.id::TEXT, ''), '^#+', '') AS kode_pesanan,
  o.merchant_id,
  COALESCE(m.shop_name, 'Stand Kantin') AS nama_stand,
  COALESCE(m.area, 'Kantin Pusat') AS area_kantin,
  CASE
    WHEN length(btrim(COALESCE(o.buyer_name, ''))) <= 2 THEN 'Pembeli'
    ELSE left(btrim(o.buyer_name), 2) || repeat('*', LEAST(6, GREATEST(2, length(btrim(o.buyer_name)) - 2)))
  END AS inisial_pembeli,
  COALESCE(o.kategori_pembeli, 'umum') AS kategori_pembeli,
  COALESCE(o.pickup_time, '-') AS jam_ambil,
  COALESCE(o.total, 0) AS total_bayar,
  COALESCE(o.status, 'Menunggu Konfirmasi') AS status_pesanan,
  o.created_at_label,
  o.date_key,
  o.created_at
FROM public.orders o
LEFT JOIN public.merchants m ON m.id::TEXT = o.merchant_id::TEXT;

GRANT SELECT ON public.v_pesanan_publik_ringkas TO anon, authenticated;

-- ============================================================================
-- BLOK C (BAB 13 — OLAP: MATERIALIZED VIEW, ROLLUP, CUBE, GROUPING SETS,
-- PIVOT FILTER, & WINDOW FUNCTIONS)
-- ============================================================================

-- C.1 Materialized View Cuboid Agregasi Bulanan per Stand (dari Star Schema)
CREATE MATERIALIZED VIEW IF NOT EXISTS public.mv_olap_omzet_stand_bulanan AS
SELECT
  dw.tahun,
  dw.bulan,
  dw.nama_bulan,
  ds.id_stand,
  ds.nama_stand,
  ds.area_kantin,
  COUNT(DISTINCT fp.id_transaksi)::INT AS jumlah_transaksi,
  COALESCE(SUM(fp.jumlah_item), 0)::INT AS total_porsi,
  COALESCE(SUM(fp.total_harga), 0)::NUMERIC(14, 2) AS total_omzet,
  COALESCE(SUM(fp.total_harga) FILTER (WHERE lower(dp.kategori) IN ('foods', 'makanan')), 0)::NUMERIC(14, 2) AS omzet_makanan,
  COALESCE(SUM(fp.total_harga) FILTER (WHERE lower(dp.kategori) IN ('drinks', 'minuman')), 0)::NUMERIC(14, 2) AS omzet_minuman,
  COALESCE(SUM(fp.total_harga) FILTER (WHERE lower(dp.kategori) NOT IN ('foods', 'makanan', 'drinks', 'minuman')), 0)::NUMERIC(14, 2) AS omzet_snack_lainnya
FROM public.fakta_penjualan fp
JOIN public.dim_waktu dw  ON dw.id_waktu     = fp.id_waktu
JOIN public.dim_stand ds  ON ds.id_stand     = fp.id_stand
JOIN public.dim_produk dp ON dp.id_produk_sk = fp.id_produk_sk
GROUP BY dw.tahun, dw.bulan, dw.nama_bulan, ds.id_stand, ds.nama_stand, ds.area_kantin
WITH DATA;

-- Indeks unik wajib agar mendukung REFRESH MATERIALIZED VIEW CONCURRENTLY
CREATE UNIQUE INDEX IF NOT EXISTS idx_mv_olap_stand_bulanan_pk
  ON public.mv_olap_omzet_stand_bulanan (tahun, bulan, id_stand);

GRANT SELECT ON public.mv_olap_omzet_stand_bulanan TO anon, authenticated;

-- Perintah pembaruan cuboid tanpa mengunci pembacaan (jalankan berkala / pasca-ETL):
-- REFRESH MATERIALIZED VIEW CONCURRENTLY public.mv_olap_omzet_stand_bulanan;

-- C.2 View Demo OLAP 1 — ROLLUP + GROUPING()
CREATE OR REPLACE VIEW public.v_olap_rollup_area_stand AS
SELECT
  COALESCE(ds.area_kantin, '=== TOTAL SEMUA AREA ===') AS area_kantin,
  COALESCE(ds.nama_stand, CASE WHEN GROUPING(ds.area_kantin) = 1 THEN 'GRAND TOTAL' ELSE 'Subtotal Area' END) AS nama_stand,
  GROUPING(ds.area_kantin) AS flag_area,
  GROUPING(ds.nama_stand)  AS flag_stand,
  COUNT(fp.id_fakta)::INT  AS jumlah_baris_fakta,
  COALESCE(SUM(fp.jumlah_item), 0)::INT AS total_porsi,
  COALESCE(SUM(fp.total_harga), 0)::NUMERIC(14, 2) AS total_omzet
FROM public.fakta_penjualan fp
JOIN public.dim_stand ds ON ds.id_stand = fp.id_stand
GROUP BY ROLLUP (ds.area_kantin, ds.nama_stand)
ORDER BY GROUPING(ds.area_kantin), ds.area_kantin, GROUPING(ds.nama_stand), total_omzet DESC;

GRANT SELECT ON public.v_olap_rollup_area_stand TO anon, authenticated;

-- C.3 View Demo OLAP 2 — CUBE (Area x Kategori)
CREATE OR REPLACE VIEW public.v_olap_cube_area_kategori AS
SELECT
  COALESCE(ds.area_kantin, 'SEMUA AREA') AS area_kantin,
  COALESCE(dp.kategori, 'SEMUA KATEGORI') AS kategori,
  GROUPING(ds.area_kantin) AS g_area,
  GROUPING(dp.kategori)    AS g_kategori,
  COALESCE(SUM(fp.jumlah_item), 0)::INT AS total_porsi,
  COALESCE(SUM(fp.total_harga), 0)::NUMERIC(14, 2) AS total_omzet
FROM public.fakta_penjualan fp
JOIN public.dim_stand ds  ON ds.id_stand     = fp.id_stand
JOIN public.dim_produk dp ON dp.id_produk_sk = fp.id_produk_sk
GROUP BY CUBE (ds.area_kantin, dp.kategori)
ORDER BY g_area, g_kategori, total_omzet DESC;

GRANT SELECT ON public.v_olap_cube_area_kategori TO anon, authenticated;

-- C.4 View Demo OLAP 3 — GROUPING SETS (Area+Bulan, Kategori, Grand Total)
CREATE OR REPLACE VIEW public.v_olap_grouping_sets_ringkas AS
SELECT
  CASE
    WHEN GROUPING(ds.area_kantin) = 0 AND GROUPING(dw.nama_bulan) = 0 THEN 'Area x Bulan'
    WHEN GROUPING(dp.kategori) = 0 THEN 'Per Kategori'
    ELSE 'Grand Total'
  END AS dimensi_agregasi,
  COALESCE(ds.area_kantin, '-') AS area_kantin,
  COALESCE(dw.nama_bulan, '-')  AS nama_bulan,
  COALESCE(dp.kategori, '-')    AS kategori,
  COALESCE(SUM(fp.jumlah_item), 0)::INT AS total_porsi,
  COALESCE(SUM(fp.total_harga), 0)::NUMERIC(14, 2) AS total_omzet
FROM public.fakta_penjualan fp
JOIN public.dim_stand ds  ON ds.id_stand     = fp.id_stand
JOIN public.dim_waktu dw  ON dw.id_waktu     = fp.id_waktu
JOIN public.dim_produk dp ON dp.id_produk_sk = fp.id_produk_sk
GROUP BY GROUPING SETS (
  (ds.area_kantin, dw.nama_bulan),
  (dp.kategori),
  ()
)
ORDER BY dimensi_agregasi, total_omzet DESC;

GRANT SELECT ON public.v_olap_grouping_sets_ringkas TO anon, authenticated;

-- C.5 View Demo OLAP 4 — Pivot FILTER (WHERE ...) + RANK() OVER
CREATE OR REPLACE VIEW public.v_olap_pivot_kategori_stand AS
SELECT
  ds.nama_stand,
  ds.area_kantin,
  COALESCE(SUM(fp.total_harga) FILTER (WHERE lower(dp.kategori) IN ('foods', 'makanan')), 0)::NUMERIC(14, 2) AS omzet_makanan,
  COALESCE(SUM(fp.total_harga) FILTER (WHERE lower(dp.kategori) IN ('drinks', 'minuman')), 0)::NUMERIC(14, 2) AS omzet_minuman,
  COALESCE(SUM(fp.total_harga) FILTER (WHERE lower(dp.kategori) NOT IN ('foods', 'makanan', 'drinks', 'minuman')), 0)::NUMERIC(14, 2) AS omzet_snack_lainnya,
  COALESCE(SUM(fp.total_harga), 0)::NUMERIC(14, 2) AS total_omzet,
  RANK() OVER (ORDER BY COALESCE(SUM(fp.total_harga), 0) DESC)::INT AS peringkat_omzet
FROM public.fakta_penjualan fp
JOIN public.dim_stand ds  ON ds.id_stand     = fp.id_stand
JOIN public.dim_produk dp ON dp.id_produk_sk = fp.id_produk_sk
GROUP BY ds.nama_stand, ds.area_kantin
ORDER BY peringkat_omzet ASC;

GRANT SELECT ON public.v_olap_pivot_kategori_stand TO anon, authenticated;

-- C.6 View Demo OLAP 5 — Window Functions: Running Total (SUM OVER), LAG(), & RANK()
CREATE OR REPLACE VIEW public.v_olap_tren_harian_window AS
WITH harian AS (
  SELECT
    dw.tanggal,
    dw.hari,
    COUNT(DISTINCT fp.id_transaksi)::INT AS jumlah_transaksi,
    COALESCE(SUM(fp.total_harga), 0)::NUMERIC(14, 2) AS omzet_harian
  FROM public.fakta_penjualan fp
  JOIN public.dim_waktu dw ON dw.id_waktu = fp.id_waktu
  GROUP BY dw.tanggal, dw.hari
)
SELECT
  tanggal,
  hari,
  jumlah_transaksi,
  omzet_harian,
  SUM(omzet_harian) OVER (
    ORDER BY tanggal ASC
    ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
  )::NUMERIC(14, 2) AS omzet_kumulatif,
  LAG(omzet_harian, 1, 0) OVER (ORDER BY tanggal ASC)::NUMERIC(14, 2) AS omzet_hari_sebelumnya,
  (omzet_harian - LAG(omzet_harian, 1, 0) OVER (ORDER BY tanggal ASC))::NUMERIC(14, 2) AS selisih_harian,
  RANK() OVER (ORDER BY omzet_harian DESC)::INT AS peringkat_hari_terramai
FROM harian
ORDER BY tanggal ASC;

GRANT SELECT ON public.v_olap_tren_harian_window TO anon, authenticated;
