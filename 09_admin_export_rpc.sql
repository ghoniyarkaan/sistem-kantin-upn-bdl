-- ============================================================================
-- 09_admin_export_rpc.sql
-- RPC SECURITY DEFINER untuk Ekspor Laporan Multi-Sheet Panel Admin YupienClick
-- Tujuan:
--   1. Membaca stock_logs & product_price_history (yang mengaktifkan RLS tanpa
--      policy baca {public}) secara aman khusus untuk sesi Admin tervalidasi.
--   2. Memvalidasi token sesi admin melalui fn_validate_admin_session(p_token)
--      sebelum mengembalikan data audit.
--   3. Menggunakan serialisasi to_jsonb() yang tahan perbedaan minor nama kolom
--      serta menyertakan ringkasan partisi transaksi_kantin & status RLS aktual.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.fn_admin_export_report_data(p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_session_json JSONB;
  v_is_valid BOOLEAN := FALSE;
  v_stock_logs JSONB := '[]'::jsonb;
  v_price_history JSONB := '[]'::jsonb;
  v_partitions JSONB := '[]'::jsonb;
  v_rls_audit JSONB := '{}'::jsonb;
BEGIN
  -- 1. Validasi sesi Admin menggunakan RPC resmi Fase 1
  IF p_token IS NULL OR btrim(p_token) = '' THEN
    RETURN jsonb_build_object(
      'valid', FALSE,
      'message', 'Token sesi admin kosong. Silakan login kembali ke Panel Admin.'
    );
  END IF;

  IF to_regprocedure('public.fn_validate_admin_session(text)') IS NOT NULL THEN
    EXECUTE 'SELECT to_jsonb(public.fn_validate_admin_session($1))'
      INTO v_session_json
      USING p_token;

    IF jsonb_typeof(v_session_json) = 'boolean' THEN
      v_is_valid := (v_session_json)::boolean;
    ELSIF jsonb_typeof(v_session_json) = 'array' AND jsonb_array_length(v_session_json) > 0 THEN
      v_is_valid := COALESCE((v_session_json->0->>'valid')::boolean, FALSE);
    ELSIF jsonb_typeof(v_session_json) = 'object' THEN
      v_is_valid := COALESCE((v_session_json->>'valid')::boolean, FALSE);
    END IF;
  END IF;

  IF NOT v_is_valid THEN
    RETURN jsonb_build_object(
      'valid', FALSE,
      'message', 'Sesi Admin tidak valid atau telah berakhir.'
    );
  END IF;

  -- 2. Ambil data stock_logs (aman melewati RLS karena SECURITY DEFINER + sesi valid)
  IF to_regclass('public.stock_logs') IS NOT NULL THEN
    EXECUTE $sql$
      SELECT COALESCE(
        jsonb_agg(row_enriched ORDER BY sort_ts DESC),
        '[]'::jsonb
      )
      FROM (
        SELECT
          COALESCE(
            NULLIF(sl_j->>'created_at', '')::timestamptz,
            NULLIF(sl_j->>'logged_at', '')::timestamptz,
            now()
          ) AS sort_ts,
          sl_j || jsonb_build_object(
            'merchant_name', COALESCE(m.shop_name, sl_j->>'merchant_name', '-'),
            'merchant_area', COALESCE(m.area, '-'),
            'resolved_product_name', COALESCE(p.name, sl_j->>'product_name', sl_j->>'menu_name', '-')
          ) AS row_enriched
        FROM public.stock_logs sl
        CROSS JOIN LATERAL (SELECT to_jsonb(sl) AS sl_j) j
        LEFT JOIN public.products p
          ON p.id::text = COALESCE(sl_j->>'product_id', '')
        LEFT JOIN public.merchants m
          ON m.id::text = COALESCE(NULLIF(sl_j->>'merchant_id', ''), p.merchant_id::text, '')
        LIMIT 1500
      ) sub
    $sql$ INTO v_stock_logs;
  END IF;

  -- 3. Ambil data product_price_history (SCD Tipe 2)
  IF to_regclass('public.product_price_history') IS NOT NULL THEN
    EXECUTE $sql$
      SELECT COALESCE(
        jsonb_agg(row_enriched ORDER BY sort_ts DESC),
        '[]'::jsonb
      )
      FROM (
        SELECT
          COALESCE(
            NULLIF(ph_j->>'valid_from', '')::timestamptz,
            NULLIF(ph_j->>'effective_from', '')::timestamptz,
            NULLIF(ph_j->>'changed_at', '')::timestamptz,
            NULLIF(ph_j->>'created_at', '')::timestamptz,
            now()
          ) AS sort_ts,
          ph_j || jsonb_build_object(
            'merchant_name', COALESCE(m.shop_name, ph_j->>'merchant_name', '-'),
            'merchant_area', COALESCE(m.area, '-'),
            'resolved_product_name', COALESCE(p.name, ph_j->>'product_name', ph_j->>'menu_name', '-')
          ) AS row_enriched
        FROM public.product_price_history pph
        CROSS JOIN LATERAL (SELECT to_jsonb(pph) AS ph_j) j
        LEFT JOIN public.products p
          ON p.id::text = COALESCE(ph_j->>'product_id', '')
        LEFT JOIN public.merchants m
          ON m.id::text = COALESCE(NULLIF(ph_j->>'merchant_id', ''), p.merchant_id::text, '')
        LIMIT 1500
      ) sub
    $sql$ INTO v_price_history;
  END IF;

  -- Fallback pelengkap dari dim_produk (Star Schema SCD Tipe 2) jika product_price_history kosong
  IF jsonb_array_length(v_price_history) = 0 AND to_regclass('public.dim_produk') IS NOT NULL THEN
    EXECUTE $sql$
      SELECT COALESCE(
        jsonb_agg(
          jsonb_build_object(
            'product_id', dp.id_produk_asli,
            'resolved_product_name', dp.nama_produk,
            'merchant_name', COALESCE(ds.nama_stand, 'Stand Kantin'),
            'old_price', LAG(dp.harga) OVER (PARTITION BY dp.id_produk_asli ORDER BY dp.versi ASC),
            'new_price', dp.harga,
            'valid_from', dp.tanggal_mulai,
            'valid_to', dp.tanggal_selesai,
            'is_current', dp.is_current,
            'version', dp.versi,
            'reason', CASE WHEN dp.versi > 1 THEN 'Pembaruan harga SCD Tipe 2 (v' || dp.versi || ')' ELSE 'Harga awal terdaftar (v1)' END
          )
          ORDER BY dp.tanggal_mulai DESC, dp.versi DESC
        ),
        '[]'::jsonb
      )
      FROM public.dim_produk dp
      LEFT JOIN (
        SELECT DISTINCT fp.sk_produk, fp.sk_stand
        FROM public.fakta_penjualan fp
      ) map_ps ON map_ps.sk_produk = dp.sk_produk
      LEFT JOIN public.dim_stand ds ON ds.sk_stand = map_ps.sk_stand
    $sql$ INTO v_price_history;
  END IF;

  -- 4. Ambil ringkasan partisi horizontal transaksi_kantin (jika tabel tersedia)
  IF to_regclass('public.transaksi_kantin') IS NOT NULL THEN
    EXECUTE $sql$
      SELECT COALESCE(
        jsonb_agg(
          jsonb_build_object(
            'partition_table', part_tbl,
            'area_kantin', area_kantin,
            'tx_count', tx_count,
            'total_qty', total_qty,
            'total_revenue', total_revenue
          )
        ),
        '[]'::jsonb
      )
      FROM (
        SELECT
          tableoid::regclass::text AS part_tbl,
          area_kantin,
          COUNT(*)::int AS tx_count,
          COALESCE(SUM(jumlah_item), 0)::int AS total_qty,
          COALESCE(SUM(total_bayar), 0)::numeric AS total_revenue
        FROM public.transaksi_kantin
        WHERE lower(COALESCE(status_pesanan, 'selesai')) <> 'ditolak'
        GROUP BY tableoid, area_kantin
        ORDER BY total_revenue DESC
      ) p_agg
    $sql$ INTO v_partitions;
  END IF;

  -- 5. Ringkasan kepatuhan RLS aktual di skema public
  SELECT jsonb_build_object(
    'total_public_tables', COUNT(*)::int,
    'rls_enabled_tables', COUNT(*) FILTER (WHERE rowsecurity IS TRUE)::int,
    'tables', COALESCE(
      jsonb_agg(
        jsonb_build_object('table_name', tablename, 'rls_enabled', rowsecurity)
        ORDER BY tablename
      ),
      '[]'::jsonb
    )
  )
  INTO v_rls_audit
  FROM pg_tables
  WHERE schemaname = 'public';

  RETURN jsonb_build_object(
    'valid', TRUE,
    'stock_logs', v_stock_logs,
    'price_history', v_price_history,
    'partitions', v_partitions,
    'rls_audit', v_rls_audit,
    'generated_at', now()
  );
END;
$$;

REVOKE ALL ON FUNCTION public.fn_admin_export_report_data(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_admin_export_report_data(TEXT) TO anon, authenticated;
