-- ============================================================================
-- 11_tracking_token_url_security.sql
-- Migrasi Keamanan URL Pelacakan Pesanan (UUID / Hash Token) — YupienClick!
--
-- Tujuan Keamanan & Arsitektur:
--   1. Menambahkan kolom `tracking_token UUID NOT NULL DEFAULT gen_random_uuid()`
--      pada `public.orders` beserta backfill otomatis untuk seluruh pesanan lama
--      dan `UNIQUE INDEX idx_orders_tracking_token` (O(log N) lookup).
--   2. Memperbarui `public.fn_checkout_acid_lock` agar menghasilkan dan
--      mengembalikan `tracking_token` kriptografis (122-bit entropy) saat checkout.
--   3. Memperketat `public.fn_track_buyer_orders` (menghapus overload 2-arg lama):
--      - Jalur Utama (URL Token): Melacak pesanan secara instan & privat hanya
--        dengan `p_tracking_token` (UUID / 32-hex hash di URL `#lacak/<token>`
--        atau `?token=<token>`) tanpa mengekspos No. WA / NPM di URL.
--      - Jalur Pemulihan Manual (2-Factor Verification): Jika tanpa token URL,
--        WAJIB menyertakan kombinasi KEDUANYA sekaligus (`p_wa` >= 10 digit DAN
--        `p_order_id` `ORD-...`) untuk menutup celah enumerasi pesanan via No. WA
--        saja maupun brute-force 4 digit kode `ORD-...` saja.
--      - Minimasi Data (Privacy): Tidak mengekspos `proof_photo` pada endpoint
--        pelacakan publik.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- BAGIAN 1: KOLOM `tracking_token` & INDEKS B-TREE UNIK PADA `public.orders`
-- ============================================================================

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS tracking_token UUID DEFAULT gen_random_uuid();

UPDATE public.orders
SET tracking_token = gen_random_uuid()
WHERE tracking_token IS NULL;

ALTER TABLE public.orders
  ALTER COLUMN tracking_token SET DEFAULT gen_random_uuid(),
  ALTER COLUMN tracking_token SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_tracking_token
  ON public.orders (tracking_token);

CREATE INDEX IF NOT EXISTS idx_orders_id_wa_lookup
  ON public.orders (id, wa);

COMMENT ON COLUMN public.orders.tracking_token IS
  'Token UUID v4 kriptografis (122-bit) untuk URL pelacakan pesanan privat (#lacak/<token> / ?token=<token>) anti-IDOR.';


-- ============================================================================
-- BAGIAN 2: HELPER PARSER UUID / 32-HEX HASH TOKEN YANG AMAN (ANTI CAST ERROR)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.fn_parse_tracking_uuid(p_raw TEXT)
RETURNS UUID
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public
AS $$
DECLARE
  v_clean TEXT;
  v_hex TEXT;
BEGIN
  IF p_raw IS NULL THEN
    RETURN NULL;
  END IF;

  v_clean := lower(btrim(p_raw));
  IF v_clean = '' THEN
    RETURN NULL;
  END IF;

  -- Ekstrak UUID standar jika input berupa URL penuh (#lacak/<uuid> atau ?token=<uuid>)
  IF v_clean ~ '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}' THEN
    v_clean := substring(v_clean FROM '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}');
    RETURN v_clean::uuid;
  END IF;

  -- Dukung juga format 32-karakter hex hash tanpa tanda hubung
  v_hex := regexp_replace(v_clean, '[^0-9a-f]', '', 'g');
  IF length(v_hex) = 32 AND v_clean ~ '^[0-9a-f]{32}$' THEN
    RETURN (
      substr(v_hex, 1, 8) || '-' ||
      substr(v_hex, 9, 4) || '-' ||
      substr(v_hex, 13, 4) || '-' ||
      substr(v_hex, 17, 4) || '-' ||
      substr(v_hex, 21, 12)
    )::uuid;
  END IF;

  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END;
$$;


-- ============================================================================
-- BAGIAN 3: PEMBARUAN `fn_checkout_acid_lock` (MENGEMBALIKAN `tracking_token`)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.fn_checkout_acid_lock(
  p_merchant_id TEXT,
  p_buyer_name TEXT,
  p_kategori_pembeli TEXT,
  p_nomor_identitas TEXT,
  p_wa TEXT,
  p_pickup_time TEXT,
  p_note TEXT,
  p_proof_photo TEXT,
  p_items JSONB,
  p_created_at_label TEXT DEFAULT NULL,
  p_date_key TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item JSONB;
  v_pid TEXT;
  v_qty INT;
  v_prod RECORD;
  v_total NUMERIC := 0;
  v_order_id TEXT;
  v_tracking_token UUID := gen_random_uuid();
  v_kat TEXT;
  v_id_num TEXT;
  v_enriched_items JSONB := '[]'::jsonb;
  v_new_stock INT;
BEGIN
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RETURN jsonb_build_object('success', FALSE, 'message', 'Keranjang belanja kosong.');
  END IF;

  v_kat := COALESCE(NULLIF(lower(btrim(p_kategori_pembeli)), ''), 'umum');
  IF v_kat NOT IN ('mahasiswa_upn', 'dosen', 'staff', 'umum') THEN
    v_kat := 'umum';
  END IF;

  v_id_num := NULLIF(regexp_replace(COALESCE(p_nomor_identitas, ''), '[^0-9]', '', 'g'), '');
  IF v_kat = 'mahasiswa_upn' AND (v_id_num IS NULL OR length(v_id_num) < 10 OR length(v_id_num) > 11) THEN
    RETURN jsonb_build_object('success', FALSE, 'message', 'NPM Mahasiswa UPN wajib 10-11 digit angka.');
  END IF;
  IF v_kat <> 'mahasiswa_upn' THEN
    v_id_num := NULL;
  END IF;

  v_order_id := 'ORD-' || to_char(now() AT TIME ZONE 'Asia/Jakarta', 'YYMMDD') || '-' || lpad((floor(random() * 9000) + 1000)::int::text, 4, '0');

  -- Kunci baris setiap produk (FOR UPDATE) secara atomik untuk mencegah race condition
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_pid := COALESCE(v_item->>'productId', v_item->>'product_id', v_item->>'id');
    v_qty := GREATEST(1, COALESCE((v_item->>'qty')::INT, 1));

    SELECT id, merchant_id, name, price, stock
    INTO v_prod
    FROM public.products
    WHERE id::text = v_pid
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Produk dengan ID % tidak ditemukan.', v_pid;
    END IF;

    IF COALESCE(v_prod.stock, 0) < v_qty THEN
      RAISE EXCEPTION 'Stok "%" tidak mencukupi (tersisa %, diminta %).', v_prod.name, COALESCE(v_prod.stock, 0), v_qty;
    END IF;

    v_new_stock := v_prod.stock - v_qty;
    UPDATE public.products
    SET stock = v_new_stock
    WHERE id = v_prod.id;

    IF to_regclass('public.stock_logs') IS NOT NULL THEN
      INSERT INTO public.stock_logs (
        merchant_id, product_id, product_name, delta, old_stock, new_stock, reason
      ) VALUES (
        p_merchant_id, v_prod.id::text, v_prod.name, -v_qty, v_prod.stock, v_new_stock,
        'Checkout ACID pesanan ' || v_order_id
      );
    END IF;

    v_total := v_total + (COALESCE(v_prod.price, 0) * v_qty);
    v_enriched_items := v_enriched_items || jsonb_build_array(
      jsonb_build_object(
        'productId', v_prod.id::text,
        'product_id', v_prod.id::text,
        'name', v_prod.name,
        'price', COALESCE(v_prod.price, 0),
        'qty', v_qty,
        'varian', COALESCE(v_item->'varian', '{}'::jsonb)
      )
    );
  END LOOP;

  INSERT INTO public.orders (
    id, tracking_token, merchant_id, buyer_name, npm, nomor_identitas, kategori_pembeli,
    wa, pickup_time, note, proof_photo, items, total, status,
    created_at_label, date_key
  ) VALUES (
    v_order_id,
    v_tracking_token,
    p_merchant_id,
    btrim(COALESCE(p_buyer_name, 'Pembeli')),
    v_id_num,
    v_id_num,
    v_kat,
    btrim(COALESCE(p_wa, '')),
    btrim(COALESCE(p_pickup_time, '')),
    COALESCE(p_note, ''),
    COALESCE(p_proof_photo, ''),
    v_enriched_items,
    v_total,
    'Menunggu Konfirmasi',
    COALESCE(p_created_at_label, to_char(now() AT TIME ZONE 'Asia/Jakarta', 'DD Mon YYYY • HH24:MI')),
    COALESCE(p_date_key, to_char(now() AT TIME ZONE 'Asia/Jakarta', 'DD Mon YYYY'))
  );

  RETURN jsonb_build_object(
    'success', TRUE,
    'order_id', v_order_id,
    'tracking_token', v_tracking_token::text,
    'total', v_total,
    'message', 'Pesanan berhasil dibuat secara ACID.'
  );
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object(
    'success', FALSE,
    'order_id', '',
    'tracking_token', '',
    'total', 0,
    'message', SQLERRM
  );
END;
$$;


-- ============================================================================
-- BAGIAN 4: PENGERASAN `fn_track_buyer_orders` BERBASIS `p_tracking_token`
-- ============================================================================

-- Hapus signature 2-parameter lama agar endpoint lama yang rentan enumerasi tertutup
DROP FUNCTION IF EXISTS public.fn_track_buyer_orders(TEXT, TEXT);

CREATE OR REPLACE FUNCTION public.fn_track_buyer_orders(
  p_tracking_token TEXT DEFAULT NULL,
  p_wa TEXT DEFAULT NULL,
  p_order_id TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_raw_token TEXT := btrim(COALESCE(p_tracking_token, ''));
  v_token_uuid UUID;
  v_wa_digits TEXT;
  v_clean_id TEXT;
  v_code_as_uuid UUID;
  v_rows JSONB := '[]'::jsonb;
BEGIN
  -- Jika pengguna menempelkan UUID/token ke kolom p_order_id, promosikan sebagai token
  IF v_raw_token = '' AND p_order_id IS NOT NULL THEN
    v_code_as_uuid := public.fn_parse_tracking_uuid(p_order_id);
    IF v_code_as_uuid IS NOT NULL THEN
      v_raw_token := v_code_as_uuid::text;
    END IF;
  END IF;

  -- MODE 1 (UTAMA): Pelacakan Privat via URL Token (UUID / 32-Hex Hash)
  IF v_raw_token <> '' THEN
    v_token_uuid := public.fn_parse_tracking_uuid(v_raw_token);
    IF v_token_uuid IS NULL THEN
      -- Token rusak/dimanipulasi: tolak langsung tanpa fallback ke WA
      RETURN '[]'::jsonb;
    END IF;

    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'id', o.id,
          'tracking_token', o.tracking_token::text,
          'merchant_id', o.merchant_id,
          'shop_name', COALESCE(m.shop_name, ''),
          'shop_phone', COALESCE(m.phone, ''),
          'buyer_name', o.buyer_name,
          'npm', o.npm,
          'nomor_identitas', o.nomor_identitas,
          'kategori_pembeli', o.kategori_pembeli,
          'wa', o.wa,
          'pickup_time', o.pickup_time,
          'note', o.note,
          'items', o.items,
          'total', o.total,
          'status', o.status,
          'wa_confirmed', COALESCE(o.wa_confirmed, FALSE),
          'created_at', o.created_at,
          'created_at_label', o.created_at_label,
          'date_key', o.date_key,
          'rejection_reason', COALESCE(o.rejection_reason, '')
        )
        ORDER BY o.created_at DESC
      ),
      '[]'::jsonb
    )
    INTO v_rows
    FROM public.orders o
    LEFT JOIN public.merchants m ON m.id::text = o.merchant_id::text
    WHERE o.tracking_token = v_token_uuid;

    RETURN v_rows;
  END IF;

  -- MODE 2 (FALLBACK VERIFIKASI GANDA): Wajib kombinasi No. WA (>= 10 digit) + Kode Pesanan
  -- Menutup celah enumerasi semua pesanan milik nomor WA orang lain & brute-force kode ORD-
  v_wa_digits := regexp_replace(COALESCE(p_wa, ''), '[^0-9]', '', 'g');
  v_clean_id := upper(btrim(regexp_replace(COALESCE(p_order_id, ''), '^#+', '')));

  IF length(v_wa_digits) < 10 OR length(v_clean_id) < 4 THEN
    RETURN '[]'::jsonb;
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', o.id,
        'tracking_token', o.tracking_token::text,
        'merchant_id', o.merchant_id,
        'shop_name', COALESCE(m.shop_name, ''),
        'shop_phone', COALESCE(m.phone, ''),
        'buyer_name', o.buyer_name,
        'npm', o.npm,
        'nomor_identitas', o.nomor_identitas,
        'kategori_pembeli', o.kategori_pembeli,
        'wa', o.wa,
        'pickup_time', o.pickup_time,
        'note', o.note,
        'items', o.items,
        'total', o.total,
        'status', o.status,
        'wa_confirmed', COALESCE(o.wa_confirmed, FALSE),
        'created_at', o.created_at,
        'created_at_label', o.created_at_label,
        'date_key', o.date_key,
        'rejection_reason', COALESCE(o.rejection_reason, '')
      )
      ORDER BY o.created_at DESC
    ),
    '[]'::jsonb
  )
  INTO v_rows
  FROM public.orders o
  LEFT JOIN public.merchants m ON m.id::text = o.merchant_id::text
  WHERE upper(regexp_replace(COALESCE(o.id::text, ''), '^#+', '')) = v_clean_id
    AND (
      regexp_replace(COALESCE(o.wa, ''), '[^0-9]', '', 'g') = v_wa_digits
      OR right(regexp_replace(COALESCE(o.wa, ''), '[^0-9]', '', 'g'), 9) = right(v_wa_digits, 9)
    );

  RETURN v_rows;
END;
$$;


-- ============================================================================
-- BAGIAN 5: HAK AKSES LEAST PRIVILEGE PADA FUNGSI RPC
-- ============================================================================

REVOKE ALL ON FUNCTION public.fn_parse_tracking_uuid(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_parse_tracking_uuid(TEXT) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.fn_checkout_acid_lock(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_checkout_acid_lock(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, TEXT, TEXT) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.fn_track_buyer_orders(TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_track_buyer_orders(TEXT, TEXT, TEXT) TO anon, authenticated;


-- ============================================================================
-- BAGIAN 6: SELF-TEST VERIFIKASI OTOMATIS (AMAN & READ-ONLY)
-- ============================================================================
DO $$
DECLARE
  v_null_tokens INT;
  v_enum_wa_only JSONB;
  v_enum_id_only JSONB;
  v_invalid_token JSONB;
BEGIN
  SELECT COUNT(*) INTO v_null_tokens FROM public.orders WHERE tracking_token IS NULL;
  IF v_null_tokens > 0 THEN
    RAISE EXCEPTION 'Verifikasi gagal: masih ada % baris orders dengan tracking_token NULL.', v_null_tokens;
  END IF;

  -- Pastikan enumerasi hanya dengan WA atau hanya dengan Kode Pesanan ditolak ([] kosong)
  v_enum_wa_only := public.fn_track_buyer_orders(NULL, '081234567890', NULL);
  v_enum_id_only := public.fn_track_buyer_orders(NULL, NULL, 'ORD-261218-1234');
  v_invalid_token := public.fn_track_buyer_orders('token-palsu-123', '081234567890', 'ORD-261218-1234');

  IF jsonb_array_length(v_enum_wa_only) > 0
     OR jsonb_array_length(v_enum_id_only) > 0
     OR jsonb_array_length(v_invalid_token) > 0 THEN
    RAISE EXCEPTION 'Verifikasi keamanan gagal: celah enumerasi belum tertutup penuh.';
  END IF;

  RAISE NOTICE 'VERIFIKASI SUKSES: tracking_token UUID aktif, indeks unik siap, dan enumerasi satu faktor tertutup.';
END;
$$;
