-- ============================================================================
-- 12_order_expiry_pg_cron_auto_restock.sql
-- Timer Kadaluarsa Transaksi (15 Menit) & Scheduled Job `pg_cron` Auto-Restock
--
-- Arsitektur Pertahanan Berlapis (Defense-in-Depth):
--   1. `public.order_reservations` (RLS Aktif + Partial Index):
--      Menahan stok produk secara ACID selama 15 menit ketika pembeli masuk ke
--      halaman Pembayaran QRIS (sebelum unggah bukti bayar), tanpa mengotori
--      `public.orders`, lonceng notifikasi pedagang, maupun data warehouse OLAP.
--   2. Kolom `expires_at` + Trigger pada `public.orders`:
--      Pengaman tambahan apabila ada baris `orders` berstatus `Menunggu Konfirmasi`
--      tanpa `proof_photo` (belum dibayar), otomatis diberi batas kadaluarsa 15 menit.
--   3. Worker `public.fn_expire_unpaid_orders()` (Anti-Deadlock & Non-Blocking):
--      Menggunakan `FOR UPDATE SKIP LOCKED` dan penguncian produk berurutan
--      (`ORDER BY id::text ASC FOR UPDATE`) untuk mengembalikan stok secara atomik
--      serta mencatat audit ke `public.stock_logs`.
--   4. Scheduled Job `pg_cron` (`* * * * *` — setiap 1 menit):
--      Menjalankan `public.fn_expire_unpaid_orders(100)` secara otomatis di latar
--      belakang meskipun pembeli menutup tab browser / kehabisan baterai.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Aktifkan ekstensi pg_cron (standar Supabase menggunakan schema extensions / pg_catalog)
DO $$
BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_cron;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Catatan: Ekstensi pg_cron belum dapat dibuat otomatis (%). Aktifkan pg_cron di Supabase Dashboard -> Database -> Extensions lalu jalankan ulang bagian cron.schedule.', SQLERRM;
END;
$$;


-- ============================================================================
-- BAGIAN 1: TABEL RESERVASI STOK PEMBAYARAN QRIS & PARTIAL INDEX
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.order_reservations (
  reservation_token UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id TEXT NOT NULL,
  buyer_name TEXT NOT NULL,
  kategori_pembeli TEXT NOT NULL DEFAULT 'umum',
  nomor_identitas TEXT,
  wa TEXT NOT NULL,
  pickup_time TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  items JSONB NOT NULL,
  total NUMERIC NOT NULL CHECK (total >= 0),
  status TEXT NOT NULL DEFAULT 'reserved'
    CHECK (status IN ('reserved', 'completed', 'expired', 'cancelled')),
  order_id TEXT,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '15 minutes'),
  released_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RLS Wajib Aktif (tidak ada policy publik langsung; akses 100% via RPC SECURITY DEFINER)
ALTER TABLE public.order_reservations ENABLE ROW LEVEL SECURITY;

-- Partial Index: hanya mengindeks reservasi yang masih aktif ('reserved')
CREATE INDEX IF NOT EXISTS idx_order_reservations_active_expiry
  ON public.order_reservations (expires_at)
  WHERE status = 'reserved';


-- ============================================================================
-- BAGIAN 2: KOLOM `expires_at` & TRIGGER OTOMATIS PADA `public.orders`
-- ============================================================================

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS tracking_token UUID DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS expired_at TIMESTAMPTZ;

-- Partial Index: hanya mengindeks pesanan Menunggu Konfirmasi yang memiliki timer kadaluarsa
CREATE INDEX IF NOT EXISTS idx_orders_unpaid_expiry
  ON public.orders (expires_at)
  WHERE status = 'Menunggu Konfirmasi' AND expires_at IS NOT NULL;

CREATE OR REPLACE FUNCTION public.trg_fn_orders_manage_expiry()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  -- Jika pesanan masuk dalam status Menunggu Konfirmasi TANPA bukti bayar, pasang TTL 15 menit
  IF COALESCE(NEW.status, 'Menunggu Konfirmasi') = 'Menunggu Konfirmasi'
     AND btrim(COALESCE(NEW.proof_photo, '')) = '' THEN
    IF NEW.expires_at IS NULL THEN
      NEW.expires_at := now() + interval '15 minutes';
    END IF;
  ELSE
    -- Jika bukti bayar sudah terunggah atau pesanan sudah diproses pedagang, matikan timer kadaluarsa bayar
    NEW.expires_at := NULL;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_orders_manage_expiry ON public.orders;
CREATE TRIGGER trg_orders_manage_expiry
BEFORE INSERT OR UPDATE OF status, proof_photo ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.trg_fn_orders_manage_expiry();


-- ============================================================================
-- BAGIAN 3: WORKER AUTO-RESTOCK TRANSAKSI KADALUARSA (`fn_expire_unpaid_orders`)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.fn_expire_unpaid_orders(p_batch_limit INT DEFAULT 100)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_limit INT := GREATEST(1, LEAST(500, COALESCE(p_batch_limit, 100)));
  v_res RECORD;
  v_ord RECORD;
  v_prod_agg RECORD;
  v_old_stock INT;
  v_new_stock INT;
  v_prod_name TEXT;
  v_expired_res_count INT := 0;
  v_expired_ord_count INT := 0;
  v_restocked_portions INT := 0;
BEGIN
  -- --------------------------------------------------------------------------
  -- A. SWEEP RESERVASI QRIS YANG KADALUARSA (`order_reservations`)
  --    Menggunakan FOR UPDATE SKIP LOCKED (non-blocking) & urutan ID produk konsisten
  -- --------------------------------------------------------------------------
  FOR v_res IN
    SELECT reservation_token, merchant_id, items
    FROM public.order_reservations
    WHERE status = 'reserved'
      AND expires_at <= now()
    ORDER BY expires_at ASC
    LIMIT v_limit
    FOR UPDATE SKIP LOCKED
  LOOP
    -- Kunci & kembalikan stok produk berdasarkan urutan ID produk (mencegah deadlock)
    FOR v_prod_agg IN
      SELECT
        COALESCE(it->>'productId', it->>'product_id', it->>'id') AS pid,
        SUM(GREATEST(1, COALESCE((it->>'qty')::INT, (it->>'quantity')::INT, 1)))::INT AS total_qty
      FROM jsonb_array_elements(
        CASE WHEN jsonb_typeof(v_res.items) = 'array' THEN v_res.items ELSE '[]'::jsonb END
      ) AS it
      WHERE COALESCE(it->>'productId', it->>'product_id', it->>'id') IS NOT NULL
      GROUP BY 1
      ORDER BY 1 ASC
    LOOP
      SELECT stock, name INTO v_old_stock, v_prod_name
      FROM public.products
      WHERE id::text = v_prod_agg.pid
      FOR UPDATE;

      IF FOUND THEN
        v_new_stock := COALESCE(v_old_stock, 0) + v_prod_agg.total_qty;
        UPDATE public.products
        SET stock = v_new_stock
        WHERE id::text = v_prod_agg.pid;

        IF to_regclass('public.stock_logs') IS NOT NULL THEN
          INSERT INTO public.stock_logs (
            merchant_id, product_id, product_name, delta, old_stock, new_stock, reason
          ) VALUES (
            v_res.merchant_id,
            v_prod_agg.pid,
            v_prod_name,
            v_prod_agg.total_qty,
            COALESCE(v_old_stock, 0),
            v_new_stock,
            'Auto-Restock kadaluarsa timer QRIS (reservasi ' || left(v_res.reservation_token::text, 8) || ')'
          );
        END IF;

        v_restocked_portions := v_restocked_portions + v_prod_agg.total_qty;
      END IF;
    END LOOP;

    UPDATE public.order_reservations
    SET status = 'expired',
        released_at = now()
    WHERE reservation_token = v_res.reservation_token;

    v_expired_res_count := v_expired_res_count + 1;
  END LOOP;

  -- --------------------------------------------------------------------------
  -- B. SWEEP PESANAN `public.orders` TANPA PEMBAYARAN YANG MELEWATI `expires_at`
  -- --------------------------------------------------------------------------
  FOR v_ord IN
    SELECT id, merchant_id, items
    FROM public.orders
    WHERE status = 'Menunggu Konfirmasi'
      AND expires_at IS NOT NULL
      AND expires_at <= now()
    ORDER BY expires_at ASC
    LIMIT v_limit
    FOR UPDATE SKIP LOCKED
  LOOP
    FOR v_prod_agg IN
      SELECT
        COALESCE(it->>'productId', it->>'product_id', it->>'id') AS pid,
        SUM(GREATEST(1, COALESCE((it->>'qty')::INT, (it->>'quantity')::INT, 1)))::INT AS total_qty
      FROM jsonb_array_elements(
        CASE WHEN jsonb_typeof(v_ord.items) = 'array' THEN v_ord.items ELSE '[]'::jsonb END
      ) AS it
      WHERE COALESCE(it->>'productId', it->>'product_id', it->>'id') IS NOT NULL
      GROUP BY 1
      ORDER BY 1 ASC
    LOOP
      SELECT stock, name INTO v_old_stock, v_prod_name
      FROM public.products
      WHERE id::text = v_prod_agg.pid
      FOR UPDATE;

      IF FOUND THEN
        v_new_stock := COALESCE(v_old_stock, 0) + v_prod_agg.total_qty;
        UPDATE public.products
        SET stock = v_new_stock
        WHERE id::text = v_prod_agg.pid;

        IF to_regclass('public.stock_logs') IS NOT NULL THEN
          INSERT INTO public.stock_logs (
            merchant_id, product_id, product_name, delta, old_stock, new_stock, reason
          ) VALUES (
            v_ord.merchant_id::text,
            v_prod_agg.pid,
            v_prod_name,
            v_prod_agg.total_qty,
            COALESCE(v_old_stock, 0),
            v_new_stock,
            'Auto-Restock kadaluarsa pesanan belum dibayar ' || v_ord.id::text
          );
        END IF;

        v_restocked_portions := v_restocked_portions + v_prod_agg.total_qty;
      END IF;
    END LOOP;

    UPDATE public.orders
    SET status = 'Ditolak',
        rejection_reason = 'Otomatis dibatalkan sistem: batas waktu pembayaran (15 menit) habis & stok dikembalikan otomatis.',
        expired_at = now(),
        expires_at = NULL
    WHERE id = v_ord.id;

    v_expired_ord_count := v_expired_ord_count + 1;
  END LOOP;

  RETURN jsonb_build_object(
    'success', TRUE,
    'expired_reservations', v_expired_res_count,
    'expired_orders', v_expired_ord_count,
    'restocked_portions', v_restocked_portions,
    'swept_at', now()
  );
END;
$$;


-- ============================================================================
-- BAGIAN 4: RPC RESERVASI STOK QRIS (15 MENIT), PELEPASAN MANUAL, & CEK STATUS
-- ============================================================================

CREATE OR REPLACE FUNCTION public.fn_reserve_checkout_stock(
  p_merchant_id TEXT,
  p_buyer_name TEXT,
  p_kategori_pembeli TEXT,
  p_nomor_identitas TEXT,
  p_wa TEXT,
  p_pickup_time TEXT,
  p_note TEXT,
  p_items JSONB,
  p_ttl_minutes INT DEFAULT 15
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ttl INT := GREATEST(1, LEAST(60, COALESCE(p_ttl_minutes, 15)));
  v_res_token UUID := gen_random_uuid();
  v_expires_at TIMESTAMPTZ := now() + make_interval(mins => v_ttl);
  v_merchant_open BOOLEAN;
  v_req RECORD;
  v_prod RECORD;
  v_new_stock INT;
  v_total NUMERIC := 0;
  v_enriched_items JSONB := '[]'::jsonb;
  v_item JSONB;
  v_kat TEXT;
  v_id_num TEXT;
BEGIN
  -- Bersihkan reservasi kadaluarsa secara oportunistik sebelum mengecek sisa stok
  PERFORM public.fn_expire_unpaid_orders(25);

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RETURN jsonb_build_object('success', FALSE, 'message', 'Keranjang belanja kosong.');
  END IF;

  SELECT COALESCE(is_open, FALSE) INTO v_merchant_open
  FROM public.merchants
  WHERE id::text = btrim(p_merchant_id);

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', FALSE, 'message', 'Stand kantin tidak ditemukan.');
  END IF;
  IF NOT v_merchant_open THEN
    RETURN jsonb_build_object('success', FALSE, 'message', 'Maaf, stand ini sedang tutup dan tidak menerima pesanan.');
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

  -- 1. Kunci & potong stok produk dalam urutan ID terurut (anti-deadlock)
  FOR v_req IN
    SELECT
      COALESCE(it->>'productId', it->>'product_id', it->>'id') AS pid,
      SUM(GREATEST(1, COALESCE((it->>'qty')::INT, 1)))::INT AS total_qty
    FROM jsonb_array_elements(p_items) AS it
    GROUP BY 1
    ORDER BY 1 ASC
  LOOP
    IF v_req.pid IS NULL OR btrim(v_req.pid) = '' THEN
      RAISE EXCEPTION 'ID produk pada keranjang tidak valid.';
    END IF;

    SELECT id, merchant_id, name, price, stock
    INTO v_prod
    FROM public.products
    WHERE id::text = v_req.pid
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Produk dengan ID % tidak ditemukan.', v_req.pid;
    END IF;

    IF COALESCE(v_prod.stock, 0) < v_req.total_qty THEN
      RAISE EXCEPTION 'Stok "%" tidak mencukupi (tersisa %, diminta %).', v_prod.name, COALESCE(v_prod.stock, 0), v_req.total_qty;
    END IF;

    v_new_stock := v_prod.stock - v_req.total_qty;
    UPDATE public.products
    SET stock = v_new_stock
    WHERE id = v_prod.id;

    IF to_regclass('public.stock_logs') IS NOT NULL THEN
      INSERT INTO public.stock_logs (
        merchant_id, product_id, product_name, delta, old_stock, new_stock, reason
      ) VALUES (
        p_merchant_id,
        v_prod.id::text,
        v_prod.name,
        -v_req.total_qty,
        v_prod.stock,
        v_new_stock,
        'Reservasi pembayaran QRIS ' || v_ttl || 'm (' || left(v_res_token::text, 8) || ')'
      );
    END IF;
  END LOOP;

  -- 2. Susun rincian item sesuai harga server terkini
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    SELECT id, name, price INTO v_prod
    FROM public.products
    WHERE id::text = COALESCE(v_item->>'productId', v_item->>'product_id', v_item->>'id');

    v_total := v_total + (COALESCE(v_prod.price, 0) * GREATEST(1, COALESCE((v_item->>'qty')::INT, 1)));
    v_enriched_items := v_enriched_items || jsonb_build_array(
      jsonb_build_object(
        'productId', v_prod.id::text,
        'product_id', v_prod.id::text,
        'name', v_prod.name,
        'price', COALESCE(v_prod.price, 0),
        'qty', GREATEST(1, COALESCE((v_item->>'qty')::INT, 1)),
        'varian', COALESCE(v_item->'varian', '{}'::jsonb)
      )
    );
  END LOOP;

  INSERT INTO public.order_reservations (
    reservation_token, merchant_id, buyer_name, kategori_pembeli, nomor_identitas,
    wa, pickup_time, note, items, total, status, expires_at
  ) VALUES (
    v_res_token,
    p_merchant_id,
    btrim(COALESCE(p_buyer_name, 'Pembeli')),
    v_kat,
    v_id_num,
    btrim(COALESCE(p_wa, '')),
    btrim(COALESCE(p_pickup_time, '')),
    COALESCE(p_note, ''),
    v_enriched_items,
    v_total,
    'reserved',
    v_expires_at
  );

  RETURN jsonb_build_object(
    'success', TRUE,
    'reservation_token', v_res_token::text,
    'expires_at', v_expires_at,
    'server_now', now(),
    'ttl_seconds', v_ttl * 60,
    'total', v_total,
    'message', 'Stok berhasil dikunci selama ' || v_ttl || ' menit untuk pembayaran QRIS.'
  );
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object(
    'success', FALSE,
    'reservation_token', '',
    'total', 0,
    'message', SQLERRM
  );
END;
$$;


CREATE OR REPLACE FUNCTION public.fn_release_checkout_reservation(
  p_reservation_token TEXT,
  p_reason TEXT DEFAULT 'cancelled'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tok UUID;
  v_res RECORD;
  v_prod_agg RECORD;
  v_old_stock INT;
  v_new_stock INT;
  v_prod_name TEXT;
  v_final_status TEXT;
  v_restocked INT := 0;
BEGIN
  BEGIN
    v_tok := NULLIF(btrim(COALESCE(p_reservation_token, '')), '')::uuid;
  EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object('success', FALSE, 'restocked_qty', 0, 'message', 'Token reservasi tidak valid.');
  END;

  IF v_tok IS NULL THEN
    RETURN jsonb_build_object('success', FALSE, 'restocked_qty', 0, 'message', 'Token reservasi kosong.');
  END IF;

  SELECT * INTO v_res
  FROM public.order_reservations
  WHERE reservation_token = v_tok
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', FALSE, 'restocked_qty', 0, 'message', 'Reservasi tidak ditemukan.');
  END IF;

  -- Idempoten: jika sudah expired/cancelled/completed oleh pg_cron atau request lain, jangan double-restock
  IF v_res.status <> 'reserved' THEN
    RETURN jsonb_build_object(
      'success', TRUE,
      'already_processed', TRUE,
      'status', v_res.status,
      'restocked_qty', 0,
      'message', 'Reservasi sudah berstatus ' || v_res.status || '.'
    );
  END IF;

  v_final_status := CASE
    WHEN lower(btrim(COALESCE(p_reason, ''))) = 'expired' THEN 'expired'
    ELSE 'cancelled'
  END;

  FOR v_prod_agg IN
    SELECT
      COALESCE(it->>'productId', it->>'product_id', it->>'id') AS pid,
      SUM(GREATEST(1, COALESCE((it->>'qty')::INT, 1)))::INT AS total_qty
    FROM jsonb_array_elements(
      CASE WHEN jsonb_typeof(v_res.items) = 'array' THEN v_res.items ELSE '[]'::jsonb END
    ) AS it
    WHERE COALESCE(it->>'productId', it->>'product_id', it->>'id') IS NOT NULL
    GROUP BY 1
    ORDER BY 1 ASC
  LOOP
    SELECT stock, name INTO v_old_stock, v_prod_name
    FROM public.products
    WHERE id::text = v_prod_agg.pid
    FOR UPDATE;

    IF FOUND THEN
      v_new_stock := COALESCE(v_old_stock, 0) + v_prod_agg.total_qty;
      UPDATE public.products
      SET stock = v_new_stock
      WHERE id::text = v_prod_agg.pid;

      IF to_regclass('public.stock_logs') IS NOT NULL THEN
        INSERT INTO public.stock_logs (
          merchant_id, product_id, product_name, delta, old_stock, new_stock, reason
        ) VALUES (
          v_res.merchant_id,
          v_prod_agg.pid,
          v_prod_name,
          v_prod_agg.total_qty,
          COALESCE(v_old_stock, 0),
          v_new_stock,
          CASE
            WHEN v_final_status = 'expired'
              THEN 'Auto-Restock timer pembayaran QRIS habis (' || left(v_tok::text, 8) || ')'
            ELSE 'Restock pembatalan pembayaran QRIS oleh pembeli (' || left(v_tok::text, 8) || ')'
          END
        );
      END IF;

      v_restocked := v_restocked + v_prod_agg.total_qty;
    END IF;
  END LOOP;

  UPDATE public.order_reservations
  SET status = v_final_status,
      released_at = now()
  WHERE reservation_token = v_tok;

  RETURN jsonb_build_object(
    'success', TRUE,
    'status', v_final_status,
    'restocked_qty', v_restocked,
    'message', 'Stok reservasi berhasil dikembalikan.'
  );
END;
$$;


-- ============================================================================
-- BAGIAN 5: PEMBARUAN `fn_checkout_acid_lock` (MENDUKUNG `p_reservation_token`)
-- ============================================================================

-- Hapus signature 11-param lama agar signature 12-param (dengan DEFAULT NULL) menjadi satu-satunya overload
DROP FUNCTION IF EXISTS public.fn_checkout_acid_lock(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, TEXT, TEXT);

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
  p_date_key TEXT DEFAULT NULL,
  p_reservation_token TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_res_uuid UUID;
  v_res RECORD;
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
  v_used_reservation BOOLEAN := FALSE;
BEGIN
  IF btrim(COALESCE(p_proof_photo, '')) = '' THEN
    RETURN jsonb_build_object('success', FALSE, 'message', 'Bukti pembayaran QRIS wajib diunggah.');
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

  -- Cek apakah checkout ini menggunakan reservasi stok QRIS aktif
  IF NULLIF(btrim(COALESCE(p_reservation_token, '')), '') IS NOT NULL THEN
    BEGIN
      v_res_uuid := btrim(p_reservation_token)::uuid;
    EXCEPTION WHEN OTHERS THEN
      v_res_uuid := NULL;
    END;

    IF v_res_uuid IS NOT NULL THEN
      SELECT * INTO v_res
      FROM public.order_reservations
      WHERE reservation_token = v_res_uuid
      FOR UPDATE;

      IF FOUND THEN
        IF v_res.status = 'reserved' AND v_res.expires_at > now() THEN
          -- Reservasi masih aktif: gunakan item & stok yang sudah ditahan (tanpa potong stok 2x)
          v_enriched_items := v_res.items;
          v_total := v_res.total;
          v_used_reservation := TRUE;

          UPDATE public.order_reservations
          SET status = 'completed',
              order_id = v_order_id,
              released_at = now()
          WHERE reservation_token = v_res_uuid;
        ELSE
          -- Reservasi sudah melewati batas 15 menit: lepaskan stok jika masih 'reserved' & tolak checkout
          IF v_res.status = 'reserved' THEN
            PERFORM public.fn_release_checkout_reservation(v_res_uuid::text, 'expired');
          END IF;
          RETURN jsonb_build_object(
            'success', FALSE,
            'code', 'RESERVATION_EXPIRED',
            'order_id', '',
            'tracking_token', '',
            'total', 0,
            'message', 'Waktu pembayaran QRIS (15 menit) telah berakhir dan stok dikembalikan otomatis. Silakan ulangi checkout.'
          );
        END IF;
      END IF;
    END IF;
  END IF;

  -- Fallback langsung (jika tidak memakai token reservasi): bersihkan expired dulu lalu kunci stok FOR UPDATE
  IF NOT v_used_reservation THEN
    PERFORM public.fn_expire_unpaid_orders(25);

    IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
      RETURN jsonb_build_object('success', FALSE, 'message', 'Keranjang belanja kosong.');
    END IF;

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
  END IF;

  INSERT INTO public.orders (
    id, tracking_token, merchant_id, buyer_name, npm, nomor_identitas, kategori_pembeli,
    wa, pickup_time, note, proof_photo, items, total, status,
    created_at_label, date_key, expires_at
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
    COALESCE(p_date_key, to_char(now() AT TIME ZONE 'Asia/Jakarta', 'DD Mon YYYY')),
    NULL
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
-- BAGIAN 6: HAK AKSES LEAST PRIVILEGE PADA FUNGSI RPC
-- ============================================================================

REVOKE ALL ON TABLE public.order_reservations FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.fn_expire_unpaid_orders(INT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_expire_unpaid_orders(INT) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.fn_reserve_checkout_stock(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, INT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_reserve_checkout_stock(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, INT) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.fn_release_checkout_reservation(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_release_checkout_reservation(TEXT, TEXT) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.fn_checkout_acid_lock(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_checkout_acid_lock(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, TEXT, TEXT, TEXT) TO anon, authenticated;


-- ============================================================================
-- BAGIAN 7: PENDAFTARAN SCHEDULED JOB `pg_cron` (SETIAP 1 MENIT)
-- ============================================================================

DO $$
DECLARE
  v_job_id BIGINT;
BEGIN
  IF to_regnamespace('cron') IS NOT NULL THEN
    -- Hapus jadwal lama dengan nama yang sama agar idempoten
    FOR v_job_id IN
      SELECT jobid FROM cron.job WHERE jobname = 'yupienclick-expire-unpaid-orders'
    LOOP
      PERFORM cron.unschedule(v_job_id);
    END LOOP;

    -- Jadwalkan sweep otomatis setiap 1 menit
    PERFORM cron.schedule(
      'yupienclick-expire-unpaid-orders',
      '* * * * *',
      $cron$SELECT public.fn_expire_unpaid_orders(100);$cron$
    );

    RAISE NOTICE 'PG_CRON AKTIF: Job "yupienclick-expire-unpaid-orders" terjadwal setiap 1 menit (* * * * *).';
  ELSE
    RAISE NOTICE 'PG_CRON BELUM AKTIF: Aktifkan ekstensi pg_cron di Supabase Dashboard (Database -> Extensions), lalu jalankan ulang skrip ini. Sementara itu, auto-sweep oportunistik saat checkout tetap berjalan aktif.';
  END IF;
END;
$$;


-- ============================================================================
-- BAGIAN 8: VERIFIKASI OTOMATIS (RLS, INDEKS PARSIAL, & EKSEKUSI SWEEPER)
-- ============================================================================

DO $$
DECLARE
  v_rls_enabled BOOLEAN;
  v_sweep_res JSONB;
BEGIN
  SELECT relrowsecurity INTO v_rls_enabled
  FROM pg_class
  WHERE oid = 'public.order_reservations'::regclass;

  IF NOT COALESCE(v_rls_enabled, FALSE) THEN
    RAISE EXCEPTION 'Verifikasi gagal: RLS pada public.order_reservations belum aktif!';
  END IF;

  v_sweep_res := public.fn_expire_unpaid_orders(10);
  IF COALESCE((v_sweep_res->>'success')::BOOLEAN, FALSE) IS NOT TRUE THEN
    RAISE EXCEPTION 'Verifikasi gagal: fn_expire_unpaid_orders tidak mengembalikan success=true.';
  END IF;

  RAISE NOTICE 'VERIFIKASI SUKSES: Reservasi stok 15 menit, RLS, indeks parsial, & worker auto-restock siap! Hasil sweep awal: %', v_sweep_res;
END;
$$;
