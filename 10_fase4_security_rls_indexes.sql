-- ============================================================================
-- 10_fase4_security_rls_indexes.sql
-- Migrasi Final Idempoten (Fase 1 - Fase 4) — YupienClick!
-- Menyelaraskan 100% repositori SQL dengan database Supabase live & app.js:
--   1. Ekstensi pgcrypto, tabel keamanan/audit (admin_config, admin_sessions,
--      stock_logs, product_price_history), kolom Fase 2-3 pada orders, &
--      trigger SCD Tipe 2 otomatis saat harga produk diperbarui.
--   2. Seluruh RPC SECURITY DEFINER Fase 1-3:
--      - fn_verify_admin_pin, fn_validate_admin_session, fn_logout_admin_session
--      - fn_checkout_acid_lock (versi multi-pembeli & JSONB varian)
--      - fn_track_buyer_orders
--      - fn_merchant_update_order_status (auto-restock ACID)
--      - fn_merchant_quick_stock (kontrol stok 1-klik + stock_logs)
--      - fn_merchant_olap_analytics (ROLLUP, RANK, Peak Hours, Segmen, Audit)
--   3. 3 Indeks B-Tree Performa Fase 4:
--      - idx_orders_merchant_created
--      - idx_orders_wa_code
--      - idx_products_merchant_id
--   4. Aktivasi Row Level Security (RLS) pada seluruh 16 tabel skema public
--      (termasuk 3 tabel partisi horizontal transaksi_kantin_*).
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- BAGIAN 1: TABEL KEAMANAN, AUDIT STOK, SCD TIPE 2, & KOLOM FASE 2-3
-- ============================================================================

-- 1.1 Konfigurasi PIN Admin terenkripsi (Zero Hardcoded PIN di frontend)
CREATE TABLE IF NOT EXISTS public.admin_config (
  key TEXT PRIMARY KEY,
  value_hash TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Seed default PIN hanya jika belum ada konfigurasi (ubah via UPDATE crypt('PIN_BARU', gen_salt('bf')))
INSERT INTO public.admin_config (key, value_hash)
SELECT 'admin_pin', crypt('010203', gen_salt('bf'))
WHERE NOT EXISTS (SELECT 1 FROM public.admin_config WHERE key = 'admin_pin');

-- 1.2 Sesi Token Admin (disimpan di sessionStorage frontend sebagai yupien_admin_token)
CREATE TABLE IF NOT EXISTS public.admin_sessions (
  token TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '12 hours'),
  revoked_at TIMESTAMPTZ
);

-- 1.3 Log Mutasi Stok ACID (Checkout, Auto-Restock Penolakan, Quick Stock)
CREATE TABLE IF NOT EXISTS public.stock_logs (
  id BIGSERIAL PRIMARY KEY,
  merchant_id TEXT,
  product_id TEXT,
  product_name TEXT,
  delta INT NOT NULL,
  old_stock INT,
  new_stock INT,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 1.4 Riwayat Perubahan Harga Produk (Slowly Changing Dimension Tipe 2)
CREATE TABLE IF NOT EXISTS public.product_price_history (
  id BIGSERIAL PRIMARY KEY,
  merchant_id TEXT,
  product_id TEXT,
  product_name TEXT,
  old_price NUMERIC(12, 2),
  new_price NUMERIC(12, 2) NOT NULL,
  valid_from TIMESTAMPTZ NOT NULL DEFAULT now(),
  valid_to TIMESTAMPTZ,
  is_current BOOLEAN NOT NULL DEFAULT TRUE,
  reason TEXT DEFAULT 'Pembaruan harga menu (SCD Tipe 2)'
);

-- 1.5 Pastikan kolom Fase 2 & Fase 3 tersedia pada public.orders
DO $$
BEGIN
  IF to_regclass('public.orders') IS NOT NULL THEN
    ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS kategori_pembeli TEXT DEFAULT 'umum';
    ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS nomor_identitas TEXT;
    ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS rejection_reason TEXT;
    ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();
  END IF;
END $$;

-- 1.6 Trigger SCD Tipe 2 otomatis ketika pedagang mengubah harga di public.products
CREATE OR REPLACE FUNCTION public.trg_fn_products_price_scd2()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.product_price_history (
      merchant_id, product_id, product_name, old_price, new_price,
      valid_from, valid_to, is_current, reason
    ) VALUES (
      NEW.merchant_id::text, NEW.id::text, NEW.name, NEW.price, NEW.price,
      now(), NULL, TRUE, 'Harga awal terdaftar (v1)'
    );
  ELSIF TG_OP = 'UPDATE' AND (NEW.price IS DISTINCT FROM OLD.price) THEN
    UPDATE public.product_price_history
    SET valid_to = now(), is_current = FALSE
    WHERE product_id = NEW.id::text AND is_current = TRUE;

    INSERT INTO public.product_price_history (
      merchant_id, product_id, product_name, old_price, new_price,
      valid_from, valid_to, is_current, reason
    ) VALUES (
      NEW.merchant_id::text, NEW.id::text, NEW.name, OLD.price, NEW.price,
      now(), NULL, TRUE, 'Penyesuaian harga menu oleh pedagang'
    );
  END IF;
  RETURN NEW;
END;
$$;

DO $$
BEGIN
  IF to_regclass('public.products') IS NOT NULL THEN
    DROP TRIGGER IF EXISTS trg_products_price_scd2 ON public.products;
    CREATE TRIGGER trg_products_price_scd2
      AFTER INSERT OR UPDATE OF price ON public.products
      FOR EACH ROW
      EXECUTE FUNCTION public.trg_fn_products_price_scd2();
  END IF;
END $$;

-- ============================================================================
-- BAGIAN 2: RPC AUTENTIKASI ADMIN SERVER-SIDE (FASE 1)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.fn_verify_admin_pin(p_pin TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_hash TEXT;
  v_token TEXT;
BEGIN
  IF p_pin IS NULL OR btrim(p_pin) = '' THEN
    RETURN jsonb_build_object('valid', FALSE, 'token', '', 'message', 'PIN Pengelola wajib diisi.');
  END IF;

  SELECT value_hash INTO v_hash
  FROM public.admin_config
  WHERE key = 'admin_pin';

  IF v_hash IS NULL OR crypt(btrim(p_pin), v_hash) <> v_hash THEN
    RETURN jsonb_build_object('valid', FALSE, 'token', '', 'message', 'PIN Pengelola salah. Akses ditolak.');
  END IF;

  -- Bersihkan sesi kedaluwarsa secara berkala
  DELETE FROM public.admin_sessions WHERE expires_at < now() OR revoked_at IS NOT NULL;

  v_token := encode(gen_random_bytes(24), 'hex');
  INSERT INTO public.admin_sessions (token, expires_at)
  VALUES (v_token, now() + interval '12 hours');

  RETURN jsonb_build_object(
    'valid', TRUE,
    'token', v_token,
    'message', 'Verifikasi PIN berhasil.'
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.fn_validate_admin_session(p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_exists BOOLEAN := FALSE;
BEGIN
  IF p_token IS NULL OR btrim(p_token) = '' THEN
    RETURN jsonb_build_object('valid', FALSE, 'message', 'Token sesi admin kosong.');
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.admin_sessions
    WHERE token = btrim(p_token)
      AND revoked_at IS NULL
      AND expires_at > now()
  ) INTO v_exists;

  RETURN jsonb_build_object(
    'valid', v_exists,
    'message', CASE WHEN v_exists THEN 'Sesi aktif.' ELSE 'Sesi tidak valid atau telah berakhir.' END
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.fn_logout_admin_session(p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_token IS NOT NULL AND btrim(p_token) <> '' THEN
    UPDATE public.admin_sessions
    SET revoked_at = now()
    WHERE token = btrim(p_token);
  END IF;

  RETURN jsonb_build_object('valid', FALSE, 'message', 'Sesi Admin telah dikunci.');
END;
$$;

-- ============================================================================
-- BAGIAN 3: RPC PEMBELI MULTI-PENGGUNA & CHECKOUT ACID (FASE 2)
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

    INSERT INTO public.stock_logs (
      merchant_id, product_id, product_name, delta, old_stock, new_stock, reason
    ) VALUES (
      p_merchant_id, v_prod.id::text, v_prod.name, -v_qty, v_prod.stock, v_new_stock,
      'Checkout ACID pesanan ' || v_order_id
    );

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
    id, merchant_id, buyer_name, npm, nomor_identitas, kategori_pembeli,
    wa, pickup_time, note, proof_photo, items, total, status,
    created_at_label, date_key
  ) VALUES (
    v_order_id,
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
    'total', v_total,
    'message', 'Pesanan berhasil dibuat secara ACID.'
  );
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object(
    'success', FALSE,
    'order_id', '',
    'total', 0,
    'message', SQLERRM
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.fn_track_buyer_orders(
  p_wa TEXT DEFAULT NULL,
  p_order_id TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_wa_digits TEXT;
  v_clean_id TEXT;
  v_rows JSONB := '[]'::jsonb;
BEGIN
  v_wa_digits := regexp_replace(COALESCE(p_wa, ''), '[^0-9]', '', 'g');
  v_clean_id := upper(btrim(regexp_replace(COALESCE(p_order_id, ''), '^#+', '')));

  IF v_wa_digits = '' AND v_clean_id = '' THEN
    RETURN '[]'::jsonb;
  END IF;

  SELECT COALESCE(jsonb_agg(to_jsonb(o) ORDER BY o.created_at DESC), '[]'::jsonb)
  INTO v_rows
  FROM public.orders o
  WHERE (
    v_wa_digits = ''
    OR regexp_replace(COALESCE(o.wa, ''), '[^0-9]', '', 'g') = v_wa_digits
    OR right(regexp_replace(COALESCE(o.wa, ''), '[^0-9]', '', 'g'), 9) = right(v_wa_digits, 9)
  )
  AND (
    v_clean_id = ''
    OR upper(regexp_replace(COALESCE(o.id::text, ''), '^#+', '')) = v_clean_id
  );

  RETURN v_rows;
END;
$$;

-- ============================================================================
-- BAGIAN 4: RPC PORTAL PEDAGANG MINIM KETIK & ANALITIK OLAP (FASE 3)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.fn_merchant_update_order_status(
  p_order_id TEXT,
  p_merchant_id TEXT,
  p_new_status TEXT,
  p_rejection_reason TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order RECORD;
  v_item JSONB;
  v_pid TEXT;
  v_qty INT;
  v_restocked_total INT := 0;
  v_old_stock INT;
  v_new_stock INT;
  v_prod_name TEXT;
BEGIN
  SELECT * INTO v_order
  FROM public.orders
  WHERE id::text = btrim(p_order_id)
    AND merchant_id::text = btrim(p_merchant_id)
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', FALSE, 'message', 'Pesanan tidak ditemukan untuk stand ini.');
  END IF;

  -- Jika diubah ke Ditolak dari status non-Ditolak -> auto-restock atomik
  IF lower(btrim(p_new_status)) = 'ditolak' AND lower(COALESCE(v_order.status, '')) <> 'ditolak' THEN
    IF v_order.items IS NOT NULL AND jsonb_typeof(v_order.items) = 'array' THEN
      FOR v_item IN SELECT * FROM jsonb_array_elements(v_order.items)
      LOOP
        v_pid := COALESCE(v_item->>'productId', v_item->>'product_id', v_item->>'id');
        v_qty := GREATEST(1, COALESCE((v_item->>'qty')::INT, (v_item->>'quantity')::INT, 1));

        SELECT stock, name INTO v_old_stock, v_prod_name
        FROM public.products
        WHERE id::text = v_pid
        FOR UPDATE;

        IF FOUND THEN
          v_new_stock := COALESCE(v_old_stock, 0) + v_qty;
          UPDATE public.products SET stock = v_new_stock WHERE id::text = v_pid;
          INSERT INTO public.stock_logs (
            merchant_id, product_id, product_name, delta, old_stock, new_stock, reason
          ) VALUES (
            p_merchant_id, v_pid, v_prod_name, v_qty, v_old_stock, v_new_stock,
            'Auto-Restock pesanan ditolak ' || v_order.id::text ||
            CASE WHEN NULLIF(btrim(COALESCE(p_rejection_reason, '')), '') IS NOT NULL
                 THEN ' (' || btrim(p_rejection_reason) || ')'
                 ELSE '' END
          );
          v_restocked_total := v_restocked_total + v_qty;
        END IF;
      END LOOP;
    END IF;
  END IF;

  UPDATE public.orders
  SET status = btrim(p_new_status),
      rejection_reason = CASE
        WHEN lower(btrim(p_new_status)) = 'ditolak' THEN NULLIF(btrim(COALESCE(p_rejection_reason, '')), '')
        ELSE rejection_reason
      END,
      updated_at = now()
  WHERE id = v_order.id;

  RETURN jsonb_build_object(
    'success', TRUE,
    'order_id', v_order.id::text,
    'new_status', btrim(p_new_status),
    'restocked_qty', v_restocked_total,
    'message', 'Status pesanan berhasil diperbarui.'
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.fn_merchant_quick_stock(
  p_product_id TEXT,
  p_merchant_id TEXT,
  p_action TEXT DEFAULT 'add',
  p_delta INT DEFAULT 0,
  p_new_stock INT DEFAULT NULL,
  p_reason TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prod RECORD;
  v_target INT;
  v_actual_delta INT;
BEGIN
  SELECT id, name, stock INTO v_prod
  FROM public.products
  WHERE id::text = btrim(p_product_id)
    AND merchant_id::text = btrim(p_merchant_id)
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', FALSE, 'message', 'Menu tidak ditemukan untuk stand ini.');
  END IF;

  IF lower(COALESCE(p_action, '')) IN ('mark_empty', 'set') OR p_new_stock IS NOT NULL THEN
    v_target := GREATEST(0, COALESCE(p_new_stock, 0));
  ELSE
    v_target := GREATEST(0, COALESCE(v_prod.stock, 0) + COALESCE(p_delta, 0));
  END IF;

  v_actual_delta := v_target - COALESCE(v_prod.stock, 0);

  UPDATE public.products
  SET stock = v_target
  WHERE id = v_prod.id;

  IF v_actual_delta <> 0 THEN
    INSERT INTO public.stock_logs (
      merchant_id, product_id, product_name, delta, old_stock, new_stock, reason
    ) VALUES (
      p_merchant_id, v_prod.id::text, v_prod.name, v_actual_delta,
      COALESCE(v_prod.stock, 0), v_target,
      COALESCE(NULLIF(btrim(COALESCE(p_reason, '')), ''), 'Quick Stock 1-klik pedagang')
    );
  END IF;

  RETURN jsonb_build_object(
    'success', TRUE,
    'product_id', v_prod.id::text,
    'old_stock', COALESCE(v_prod.stock, 0),
    'new_stock', v_target,
    'delta', v_actual_delta,
    'message', 'Stok menu berhasil diperbarui.'
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.fn_merchant_olap_analytics(
  p_merchant_id TEXT,
  p_days INT DEFAULT 30
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_days INT := GREATEST(1, LEAST(365, COALESCE(p_days, 30)));
  v_since TIMESTAMPTZ := now() - make_interval(days => v_days);
  v_kpi JSONB;
  v_rollup JSONB;
  v_top_menus JSONB;
  v_peak_hours JSONB;
  v_segments JSONB;
  v_price_history JSONB := '[]'::jsonb;
  v_stock_logs JSONB := '[]'::jsonb;
BEGIN
  -- 1. KPI Ringkas
  SELECT jsonb_build_object(
    'total_revenue', COALESCE(SUM(CASE WHEN lower(COALESCE(status, '')) <> 'ditolak' THEN COALESCE(total, 0) ELSE 0 END), 0),
    'completed_orders', COUNT(*) FILTER (WHERE lower(COALESCE(status, '')) <> 'ditolak'),
    'rejected_orders', COUNT(*) FILTER (WHERE lower(COALESCE(status, '')) = 'ditolak'),
    'avg_order_value', COALESCE(
      ROUND(AVG(COALESCE(total, 0)) FILTER (WHERE lower(COALESCE(status, '')) <> 'ditolak')),
      0
    )
  )
  INTO v_kpi
  FROM public.orders
  WHERE merchant_id::text = btrim(p_merchant_id)
    AND created_at >= v_since;

  -- 2. Omzet Harian (GROUP BY ROLLUP)
  SELECT COALESCE(jsonb_agg(r ORDER BY is_grand_total ASC, tanggal ASC), '[]'::jsonb)
  INTO v_rollup
  FROM (
    SELECT
      to_char(created_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD') AS tanggal,
      CASE WHEN GROUPING(to_char(created_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD')) = 1
           THEN 'TOTAL KESELURUHAN'
           ELSE to_char(created_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD')
      END AS date_label,
      (GROUPING(to_char(created_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD')) = 1) AS is_grand_total,
      COUNT(*)::int AS order_count,
      COALESCE(SUM(total), 0)::numeric AS revenue
    FROM public.orders
    WHERE merchant_id::text = btrim(p_merchant_id)
      AND created_at >= v_since
      AND lower(COALESCE(status, '')) <> 'ditolak'
    GROUP BY ROLLUP (to_char(created_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD'))
  ) r;

  -- 3. Peringkat Menu Terlaris (RANK())
  SELECT COALESCE(jsonb_agg(m ORDER BY rank_no ASC), '[]'::jsonb)
  INTO v_top_menus
  FROM (
    SELECT
      RANK() OVER (ORDER BY SUM(COALESCE((it->>'qty')::INT, 1)) DESC, SUM(COALESCE((it->>'qty')::INT, 1) * COALESCE((it->>'price')::NUMERIC, 0)) DESC)::int AS rank_no,
      COALESCE(it->>'name', 'Menu') AS menu_name,
      SUM(COALESCE((it->>'qty')::INT, 1))::int AS total_qty,
      SUM(COALESCE((it->>'qty')::INT, 1) * COALESCE((it->>'price')::NUMERIC, 0))::numeric AS total_revenue
    FROM public.orders o,
         jsonb_array_elements(CASE WHEN jsonb_typeof(o.items) = 'array' THEN o.items ELSE '[]'::jsonb END) AS it
    WHERE o.merchant_id::text = btrim(p_merchant_id)
      AND o.created_at >= v_since
      AND lower(COALESCE(o.status, '')) <> 'ditolak'
    GROUP BY COALESCE(it->>'name', 'Menu')
    LIMIT 15
  ) m;

  -- 4. Jam Ambil Tersibuk (Peak Hours)
  SELECT COALESCE(jsonb_agg(p ORDER BY order_count DESC), '[]'::jsonb)
  INTO v_peak_hours
  FROM (
    SELECT
      COALESCE(NULLIF(btrim(pickup_time), ''), '-') AS pickup_slot,
      COUNT(*)::int AS order_count,
      COALESCE(SUM(total), 0)::numeric AS revenue
    FROM public.orders
    WHERE merchant_id::text = btrim(p_merchant_id)
      AND created_at >= v_since
      AND lower(COALESCE(status, '')) <> 'ditolak'
    GROUP BY COALESCE(NULLIF(btrim(pickup_time), ''), '-')
  ) p;

  -- 5. Segmen Pembeli
  SELECT COALESCE(jsonb_agg(s ORDER BY order_count DESC), '[]'::jsonb)
  INTO v_segments
  FROM (
    SELECT
      CASE
        WHEN lower(COALESCE(kategori_pembeli, '')) = 'mahasiswa_upn' OR NULLIF(btrim(COALESCE(nomor_identitas, npm, '')), '') IS NOT NULL THEN 'mahasiswa_upn'
        WHEN lower(COALESCE(kategori_pembeli, '')) IN ('dosen', 'staff', 'tendik') THEN 'dosen'
        ELSE 'umum'
      END AS kategori_pembeli,
      COUNT(*)::int AS order_count,
      COALESCE(SUM(total), 0)::numeric AS revenue
    FROM public.orders
    WHERE merchant_id::text = btrim(p_merchant_id)
      AND created_at >= v_since
      AND lower(COALESCE(status, '')) <> 'ditolak'
    GROUP BY 1
  ) s;

  -- 6. Audit Harga SCD Tipe 2 & Log Mutasi Stok
  SELECT COALESCE(jsonb_agg(to_jsonb(ph) ORDER BY ph.valid_from DESC), '[]'::jsonb)
  INTO v_price_history
  FROM (
    SELECT * FROM public.product_price_history
    WHERE merchant_id::text = btrim(p_merchant_id)
    ORDER BY valid_from DESC
    LIMIT 50
  ) ph;

  SELECT COALESCE(jsonb_agg(to_jsonb(sl) ORDER BY sl.created_at DESC), '[]'::jsonb)
  INTO v_stock_logs
  FROM (
    SELECT * FROM public.stock_logs
    WHERE merchant_id::text = btrim(p_merchant_id)
    ORDER BY created_at DESC
    LIMIT 60
  ) sl;

  RETURN jsonb_build_object(
    'kpi', v_kpi,
    'daily_rollup', v_rollup,
    'top_menus', v_top_menus,
    'peak_hours', v_peak_hours,
    'buyer_segments', v_segments,
    'price_history', v_price_history,
    'stock_logs', v_stock_logs
  );
END;
$$;

-- ============================================================================
-- BAGIAN 5: 3 INDEKS B-TREE PERFORMA FASE 4
-- ============================================================================

DO $$
BEGIN
  IF to_regclass('public.orders') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_orders_merchant_created
      ON public.orders (merchant_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_orders_wa_code
      ON public.orders (wa, id);
  END IF;

  IF to_regclass('public.products') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_products_merchant_id
      ON public.products (merchant_id);
  END IF;
END $$;

-- ============================================================================
-- BAGIAN 6: AKTIVASI ROW LEVEL SECURITY (RLS) 16 TABEL SKEMA PUBLIC
-- ============================================================================
-- Mengaktifkan RLS secara idempoten pada seluruh tabel operasional, keamanan,
-- audit, OLAP Star Schema, dan 3 tabel partisi horizontal transaksi_kantin_*.

DO $$
DECLARE
  v_tbl TEXT;
  v_tables TEXT[] := ARRAY[
    -- Operasional utama
    'merchants',
    'products',
    'orders',
    -- Keamanan & Audit Fase 1-4 (tanpa policy baca {public}; akses via RPC SECURITY DEFINER)
    'admin_config',
    'admin_sessions',
    'stock_logs',
    'product_price_history',
    -- OLAP Star Schema
    'dim_waktu',
    'dim_stand',
    'dim_produk',
    'fakta_penjualan',
    -- Fragmentasi Horizontal (Induk + 3 Partisi Anak)
    'transaksi_kantin',
    'transaksi_kantin_fasilkom',
    'transaksi_kantin_feb',
    'transaksi_kantin_pusat',
    -- Tabel relasional OLTP akademik (jika tersedia di skema public)
    'pedagang',
    'stand',
    'produk',
    'pesanan',
    'detail_pesanan'
  ];
BEGIN
  FOREACH v_tbl IN ARRAY v_tables
  LOOP
    IF to_regclass('public.' || v_tbl) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', v_tbl);
    END IF;
  END LOOP;
END $$;

-- Pastikan tidak ada policy baca publik terbuka pada tabel sensitif keamanan/audit
DO $$
BEGIN
  DROP POLICY IF EXISTS "allow_public_all_admin_config" ON public.admin_config;
  DROP POLICY IF EXISTS "allow_public_all_admin_sessions" ON public.admin_sessions;
  DROP POLICY IF EXISTS "allow_public_all_stock_logs" ON public.stock_logs;
  DROP POLICY IF EXISTS "allow_public_all_price_history" ON public.product_price_history;
END $$;

-- ============================================================================
-- BAGIAN 7: HAK AKSES EKSEKUSI RPC (PRINCIPLE OF LEAST PRIVILEGE)
-- ============================================================================

REVOKE ALL ON FUNCTION public.fn_verify_admin_pin(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_verify_admin_pin(TEXT) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.fn_validate_admin_session(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_validate_admin_session(TEXT) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.fn_logout_admin_session(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_logout_admin_session(TEXT) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.fn_checkout_acid_lock(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_checkout_acid_lock(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, TEXT, TEXT) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.fn_track_buyer_orders(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_track_buyer_orders(TEXT, TEXT) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.fn_merchant_update_order_status(TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_merchant_update_order_status(TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.fn_merchant_quick_stock(TEXT, TEXT, TEXT, INT, INT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_merchant_quick_stock(TEXT, TEXT, TEXT, INT, INT, TEXT) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.fn_merchant_olap_analytics(TEXT, INT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_merchant_olap_analytics(TEXT, INT) TO anon, authenticated;
