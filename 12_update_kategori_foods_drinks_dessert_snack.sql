-- ============================================================================
-- 12_update_kategori_foods_drinks_dessert_snack.sql
-- Migrasi Kategori Stand & Menu YupienClick (Standar Baru End-to-End)
--   Jenis Stand  : 'Foods', 'Drinks', 'Foods & Drinks', 'Dessert', 'Snack'
--   Kategori Menu: 'Foods', 'Drinks', 'Dessert', 'Snack'
--
-- Sifat: 100% IDEMPOTEN & AMAN dijalankan ulang kapan saja di Supabase SQL Editor.
-- Tidak mengubah policy RLS, logika ACID row-level locking, maupun kontrak RPC.
-- ============================================================================

-- ============================================================================
-- BLOK 1: DROP DINAMIS CHECK CONSTRAINT LAMA + NORMALISASI DATA + CONSTRAINT BARU
-- (Membaca pg_constraint secara dinamis agar tidak salah tebak nama constraint)
-- ============================================================================

-- 1A. Tabel public.merchants (kolom shop_type & deskripsi default)
DO $$
DECLARE
  v_con RECORD;
BEGIN
  IF to_regclass('public.merchants') IS NOT NULL THEN
    -- Hapus seluruh CHECK constraint lama pada kolom shop_type
    FOR v_con IN
      SELECT DISTINCT c.conname
      FROM pg_constraint c
      JOIN pg_attribute a
        ON a.attrelid = c.conrelid
       AND a.attnum = ANY (c.conkey)
      WHERE c.conrelid = 'public.merchants'::regclass
        AND c.contype = 'c'
        AND a.attname = 'shop_type'
    LOOP
      EXECUTE format('ALTER TABLE public.merchants DROP CONSTRAINT IF EXISTS %I', v_con.conname);
    END LOOP;

    -- Normalisasi aman (case-insensitive, trim spasi)
    UPDATE public.merchants
    SET shop_type = CASE
      WHEN lower(regexp_replace(btrim(COALESCE(shop_type, '')), '\s+', '', 'g')) IN ('makanan&minuman', 'makanandanminuman', 'foods&drinks', 'foodsanddrinks')
        OR (lower(COALESCE(shop_type, '')) LIKE '%makan%' AND lower(COALESCE(shop_type, '')) LIKE '%minum%')
        OR (lower(COALESCE(shop_type, '')) LIKE '%food%' AND lower(COALESCE(shop_type, '')) LIKE '%drink%')
        THEN 'Foods & Drinks'
      WHEN lower(btrim(COALESCE(shop_type, ''))) LIKE '%dessert%'
        THEN 'Dessert'
      WHEN lower(btrim(COALESCE(shop_type, ''))) LIKE '%snack%'
        OR lower(btrim(COALESCE(shop_type, ''))) LIKE '%camil%'
        OR lower(btrim(COALESCE(shop_type, ''))) LIKE '%jajan%'
        THEN 'Snack'
      WHEN lower(btrim(COALESCE(shop_type, ''))) LIKE '%minum%'
        OR lower(btrim(COALESCE(shop_type, ''))) LIKE '%drink%'
        OR lower(btrim(COALESCE(shop_type, ''))) LIKE '%beverage%'
        THEN 'Drinks'
      ELSE 'Foods'
    END
    WHERE shop_type IS NULL
       OR shop_type NOT IN ('Foods', 'Drinks', 'Foods & Drinks', 'Dessert', 'Snack');

    -- Perbarui kalimat deskripsi otomatis lama ("Stand makanan di ...") tanpa merusak deskripsi kustom
    UPDATE public.merchants
    SET description = regexp_replace(
      description,
      '^Stand\s+(makanan\s*&\s*minuman|makanan|minuman)(\s+di\b)',
      'Stand ' || shop_type || '\2',
      'i'
    )
    WHERE description ~* '^Stand\s+(makanan\s*&\s*minuman|makanan|minuman)\s+di\b';

    -- Pasang CHECK constraint baru
    ALTER TABLE public.merchants
      ADD CONSTRAINT chk_merchants_shop_type
      CHECK (shop_type IN ('Foods', 'Drinks', 'Foods & Drinks', 'Dessert', 'Snack'));
  END IF;
END $$;

-- 1B. Tabel public.products (kolom category)
DO $$
DECLARE
  v_con RECORD;
BEGIN
  IF to_regclass('public.products') IS NOT NULL THEN
    -- Hapus seluruh CHECK constraint lama pada kolom category
    FOR v_con IN
      SELECT DISTINCT c.conname
      FROM pg_constraint c
      JOIN pg_attribute a
        ON a.attrelid = c.conrelid
       AND a.attnum = ANY (c.conkey)
      WHERE c.conrelid = 'public.products'::regclass
        AND c.contype = 'c'
        AND a.attname = 'category'
    LOOP
      EXECUTE format('ALTER TABLE public.products DROP CONSTRAINT IF EXISTS %I', v_con.conname);
    END LOOP;

    -- Normalisasi aman (case-insensitive)
    UPDATE public.products
    SET category = CASE
      WHEN lower(btrim(COALESCE(category, ''))) LIKE '%dessert%'
        THEN 'Dessert'
      WHEN lower(btrim(COALESCE(category, ''))) LIKE '%snack%'
        OR lower(btrim(COALESCE(category, ''))) LIKE '%camil%'
        OR lower(btrim(COALESCE(category, ''))) LIKE '%jajan%'
        THEN 'Snack'
      WHEN lower(btrim(COALESCE(category, ''))) LIKE '%minum%'
        OR lower(btrim(COALESCE(category, ''))) LIKE '%drink%'
        OR lower(btrim(COALESCE(category, ''))) LIKE '%beverage%'
        THEN 'Drinks'
      ELSE 'Foods'
    END
    WHERE category IS NULL
       OR category NOT IN ('Foods', 'Drinks', 'Dessert', 'Snack');

    -- Pasang CHECK constraint baru
    ALTER TABLE public.products
      ADD CONSTRAINT chk_products_category
      CHECK (category IN ('Foods', 'Drinks', 'Dessert', 'Snack'));
  END IF;
END $$;

-- 1C. Tabel OLTP opsional public.stand (kolom jenis_toko)
DO $$
DECLARE
  v_con RECORD;
BEGIN
  IF to_regclass('public.stand') IS NOT NULL THEN
    FOR v_con IN
      SELECT DISTINCT c.conname
      FROM pg_constraint c
      JOIN pg_attribute a
        ON a.attrelid = c.conrelid
       AND a.attnum = ANY (c.conkey)
      WHERE c.conrelid = 'public.stand'::regclass
        AND c.contype = 'c'
        AND a.attname = 'jenis_toko'
    LOOP
      EXECUTE format('ALTER TABLE public.stand DROP CONSTRAINT IF EXISTS %I', v_con.conname);
    END LOOP;

    UPDATE public.stand
    SET jenis_toko = CASE
      WHEN lower(regexp_replace(btrim(COALESCE(jenis_toko, '')), '\s+', '', 'g')) IN ('makanan&minuman', 'makanandanminuman', 'foods&drinks', 'foodsanddrinks')
        OR (lower(COALESCE(jenis_toko, '')) LIKE '%makan%' AND lower(COALESCE(jenis_toko, '')) LIKE '%minum%')
        OR (lower(COALESCE(jenis_toko, '')) LIKE '%food%' AND lower(COALESCE(jenis_toko, '')) LIKE '%drink%')
        THEN 'Foods & Drinks'
      WHEN lower(btrim(COALESCE(jenis_toko, ''))) LIKE '%dessert%'
        THEN 'Dessert'
      WHEN lower(btrim(COALESCE(jenis_toko, ''))) LIKE '%snack%'
        OR lower(btrim(COALESCE(jenis_toko, ''))) LIKE '%camil%'
        OR lower(btrim(COALESCE(jenis_toko, ''))) LIKE '%jajan%'
        THEN 'Snack'
      WHEN lower(btrim(COALESCE(jenis_toko, ''))) LIKE '%minum%'
        OR lower(btrim(COALESCE(jenis_toko, ''))) LIKE '%drink%'
        OR lower(btrim(COALESCE(jenis_toko, ''))) LIKE '%beverage%'
        THEN 'Drinks'
      ELSE 'Foods'
    END
    WHERE jenis_toko IS NULL
       OR jenis_toko NOT IN ('Foods', 'Drinks', 'Foods & Drinks', 'Dessert', 'Snack');

    ALTER TABLE public.stand
      ADD CONSTRAINT chk_stand_jenis_toko
      CHECK (jenis_toko IN ('Foods', 'Drinks', 'Foods & Drinks', 'Dessert', 'Snack'));
  END IF;
END $$;

-- 1D. Tabel Dimensi OLAP public.dim_produk & Tabel Partisi public.transaksi_kantin
DO $$
DECLARE
  v_con RECORD;
BEGIN
  IF to_regclass('public.dim_produk') IS NOT NULL THEN
    FOR v_con IN
      SELECT DISTINCT c.conname
      FROM pg_constraint c
      JOIN pg_attribute a
        ON a.attrelid = c.conrelid
       AND a.attnum = ANY (c.conkey)
      WHERE c.conrelid = 'public.dim_produk'::regclass
        AND c.contype = 'c'
        AND a.attname = 'kategori'
    LOOP
      EXECUTE format('ALTER TABLE public.dim_produk DROP CONSTRAINT IF EXISTS %I', v_con.conname);
    END LOOP;

    UPDATE public.dim_produk
    SET kategori = CASE
      WHEN lower(btrim(COALESCE(kategori, ''))) LIKE '%dessert%' THEN 'Dessert'
      WHEN lower(btrim(COALESCE(kategori, ''))) LIKE '%snack%'
        OR lower(btrim(COALESCE(kategori, ''))) LIKE '%camil%'
        OR lower(btrim(COALESCE(kategori, ''))) LIKE '%jajan%' THEN 'Snack'
      WHEN lower(btrim(COALESCE(kategori, ''))) LIKE '%minum%'
        OR lower(btrim(COALESCE(kategori, ''))) LIKE '%drink%'
        OR lower(btrim(COALESCE(kategori, ''))) LIKE '%beverage%' THEN 'Drinks'
      ELSE 'Foods'
    END
    WHERE kategori IS NULL
       OR kategori NOT IN ('Foods', 'Drinks', 'Dessert', 'Snack');

    ALTER TABLE public.dim_produk
      ADD CONSTRAINT chk_dim_produk_kategori
      CHECK (kategori IN ('Foods', 'Drinks', 'Dessert', 'Snack'));
  END IF;

  IF to_regclass('public.transaksi_kantin') IS NOT NULL THEN
    UPDATE public.transaksi_kantin
    SET kategori = CASE
      WHEN lower(btrim(COALESCE(kategori, ''))) LIKE '%dessert%' THEN 'Dessert'
      WHEN lower(btrim(COALESCE(kategori, ''))) LIKE '%snack%'
        OR lower(btrim(COALESCE(kategori, ''))) LIKE '%camil%'
        OR lower(btrim(COALESCE(kategori, ''))) LIKE '%jajan%' THEN 'Snack'
      WHEN lower(btrim(COALESCE(kategori, ''))) LIKE '%minum%'
        OR lower(btrim(COALESCE(kategori, ''))) LIKE '%drink%'
        OR lower(btrim(COALESCE(kategori, ''))) LIKE '%beverage%' THEN 'Drinks'
      ELSE 'Foods'
    END
    WHERE kategori IS NULL
       OR kategori NOT IN ('Foods', 'Drinks', 'Dessert', 'Snack');
  END IF;
END $$;

-- ============================================================================
-- BLOK 2: PERBARUI VIEW, FUNGSI SQL/XML, & MATERIALIZED VIEW OLAP SECARA AMAN
-- (Mempertahankan signature kolom agar CREATE OR REPLACE tidak memicu error)
-- ============================================================================

-- 2A. View ORDBMS v_katalog_ordbms (jika tipe komposit sudah ada)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public' AND t.typname = 'ringkasan_menu_stand'
  ) AND to_regclass('public.merchants') IS NOT NULL
    AND to_regclass('public.products') IS NOT NULL THEN
    EXECUTE $view$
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
    $view$;
    GRANT SELECT ON public.v_katalog_ordbms TO anon, authenticated;
  END IF;
END $$;

-- 2B. Fungsi SQL/XML fn_export_katalog_xml()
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

-- 2C. View Pivot OLAP & Materialized View (mendukung kategori baru tanpa ubah signature kolom)
DO $$
BEGIN
  IF to_regclass('public.fakta_penjualan') IS NOT NULL
     AND to_regclass('public.dim_stand') IS NOT NULL
     AND to_regclass('public.dim_produk') IS NOT NULL THEN

    EXECUTE $view$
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
    $view$;
    GRANT SELECT ON public.v_olap_pivot_kategori_stand TO anon, authenticated;

    IF to_regclass('public.dim_waktu') IS NOT NULL
       AND to_regclass('public.mv_olap_omzet_stand_bulanan') IS NOT NULL THEN
      DROP MATERIALIZED VIEW public.mv_olap_omzet_stand_bulanan;
      CREATE MATERIALIZED VIEW public.mv_olap_omzet_stand_bulanan AS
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

      CREATE UNIQUE INDEX IF NOT EXISTS idx_mv_olap_stand_bulanan_pk
        ON public.mv_olap_omzet_stand_bulanan (tahun, bulan, id_stand);

      GRANT SELECT ON public.mv_olap_omzet_stand_bulanan TO anon, authenticated;
    END IF;
  END IF;
END $$;

-- ============================================================================
-- BLOK 3: VERIFIKASI DISTRIBUSI KATEGORI PASCA-MIGRASI
-- (Pastikan tidak ada lagi nilai lama Makanan / Minuman / Makanan & minuman)
-- ============================================================================

SELECT
  'merchants.shop_type' AS sumber,
  shop_type AS kategori,
  COUNT(*)::INT AS jumlah_baris
FROM public.merchants
GROUP BY shop_type

UNION ALL

SELECT
  'products.category' AS sumber,
  category AS kategori,
  COUNT(*)::INT AS jumlah_baris
FROM public.products
GROUP BY category

ORDER BY sumber, kategori;
