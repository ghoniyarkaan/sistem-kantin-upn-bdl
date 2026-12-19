-- ============================================================================
-- 13_stand_preparing_queue_counts.sql
-- Informasi Jumlah Pesanan yang Sedang Disiapkan per Stand Kantin
--
-- Tujuan:
--   1. Menyediakan Partial Index `idx_orders_active_queue_by_merchant` khusus
--      pesanan aktif (`Sedang Disiapkan`, `Menunggu Konfirmasi`) agar perhitungan
--      antrean per stand berjalan lewat Index-Only Scan (< 0.1 ms).
--   2. Menyediakan RPC `public.fn_get_stand_queue_counts()` (`SECURITY DEFINER`)
--      yang mengembalikan agregat jumlah pesanan `Sedang Disiapkan` &
--      `Menunggu Konfirmasi` per stand TANPA mengekspos data pribadi pembeli
--      (nama, NPM, WA, atau bukti transfer) ke publik (`anon`).
--   3. Menyediakan View analitik ringkas `public.v_stand_antrean_aktif` untuk
--      pemantauan di Supabase Dashboard.
-- ============================================================================

-- 1. Partial Index khusus antrean aktif per stand
CREATE INDEX IF NOT EXISTS idx_orders_active_queue_by_merchant
  ON public.orders (merchant_id, status)
  WHERE status IN ('Sedang Disiapkan', 'Menunggu Konfirmasi');


-- 2. RPC Agregasi Antrean Stand Tanpa Ekspos PII Pembeli
CREATE OR REPLACE FUNCTION public.fn_get_stand_queue_counts()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result JSONB := '[]'::jsonb;
BEGIN
  -- Bersihkan transaksi kadaluarsa secara ringan bila fungsi sweeper tersedia
  IF to_regprocedure('public.fn_expire_unpaid_orders(integer)') IS NOT NULL THEN
    PERFORM public.fn_expire_unpaid_orders(20);
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'merchant_id', m.id::text,
        'preparing_count', COALESCE(q.preparing_count, 0),
        'waiting_count', COALESCE(q.waiting_count, 0),
        'active_queue_count', COALESCE(q.preparing_count, 0) + COALESCE(q.waiting_count, 0)
      )
      ORDER BY m.created_at ASC
    ),
    '[]'::jsonb
  )
  INTO v_result
  FROM public.merchants m
  LEFT JOIN (
    SELECT
      o.merchant_id::text AS merchant_id,
      COUNT(*) FILTER (WHERE o.status = 'Sedang Disiapkan')::INT AS preparing_count,
      COUNT(*) FILTER (WHERE o.status = 'Menunggu Konfirmasi')::INT AS waiting_count
    FROM public.orders o
    WHERE o.status IN ('Sedang Disiapkan', 'Menunggu Konfirmasi')
    GROUP BY o.merchant_id::text
  ) q ON q.merchant_id = m.id::text;

  RETURN v_result;
END;
$$;

COMMENT ON FUNCTION public.fn_get_stand_queue_counts() IS
  'Mengembalikan jumlah pesanan Sedang Disiapkan dan Menunggu Konfirmasi per stand tanpa mengekspos PII pembeli.';


-- 3. View Ringkasan Antrean Aktif Stand (Read-Only Monitoring)
CREATE OR REPLACE VIEW public.v_stand_antrean_aktif AS
SELECT
  m.id::text AS merchant_id,
  m.shop_name AS nama_stand,
  m.area AS area_kantin,
  m.lapak AS nomor_lapak,
  COALESCE(m.is_open, FALSE) AS status_buka,
  COUNT(o.id) FILTER (WHERE o.status = 'Sedang Disiapkan')::INT AS sedang_disiapkan,
  COUNT(o.id) FILTER (WHERE o.status = 'Menunggu Konfirmasi')::INT AS menunggu_konfirmasi,
  COUNT(o.id) FILTER (WHERE o.status IN ('Sedang Disiapkan', 'Menunggu Konfirmasi'))::INT AS total_antrean_aktif
FROM public.merchants m
LEFT JOIN public.orders o
  ON o.merchant_id::text = m.id::text
 AND o.status IN ('Sedang Disiapkan', 'Menunggu Konfirmasi')
GROUP BY m.id, m.shop_name, m.area, m.lapak, m.is_open;


-- 4. Hak Akses Least Privilege
REVOKE ALL ON FUNCTION public.fn_get_stand_queue_counts() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_get_stand_queue_counts() TO anon, authenticated;
GRANT SELECT ON public.v_stand_antrean_aktif TO anon, authenticated;


-- 5. Verifikasi Otomatis
DO $$
DECLARE
  v_sample JSONB;
BEGIN
  v_sample := public.fn_get_stand_queue_counts();
  IF jsonb_typeof(v_sample) <> 'array' THEN
    RAISE EXCEPTION 'Verifikasi gagal: fn_get_stand_queue_counts() tidak mengembalikan JSONB array.';
  END IF;
  RAISE NOTICE 'VERIFIKASI SUKSES: Indeks parsial antrean aktif & fn_get_stand_queue_counts() siap! Data: %', v_sample;
END;
$$;
