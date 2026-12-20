-- ============================================================================
-- 13_sync_admin_bypass_hours.sql
-- Sinkronisasi Global Toggle Panel Admin:
--   "Buka Checkout di Luar Jam Operasional (09:00-15:00 WIB)"
--
-- Menyimpan flag boolean `bypass_operational_hours` (default false) pada tabel
-- key-value `public.admin_config` (mendukung skema live `config_key`/`secret_hash`
-- maupun skema dokumentasi `key`/`value_hash`), lalu menyediakan 2 RPC aman:
--   1. public.get_operational_hours_bypass()               -> BOOLEAN (publik)
--   2. public.set_operational_hours_bypass(p_token, p_enabled) -> JSONB (khusus Admin)
--
-- Sifat: 100% IDEMPOTEN, RLS tetap aktif (0 peringatan UNRESTRICTED baru).
-- ============================================================================

-- 1. Pastikan baris konfigurasi default `bypass_operational_hours` = 'false' ada
--    dan RLS tetap aktif pada public.admin_config
DO $$
DECLARE
  v_key_col TEXT;
  v_val_col TEXT;
  v_has_updated_at BOOLEAN := FALSE;
BEGIN
  IF to_regclass('public.admin_config') IS NULL THEN
    RAISE EXCEPTION 'Tabel public.admin_config tidak ditemukan.';
  END IF;

  SELECT column_name INTO v_key_col
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'admin_config'
    AND column_name IN ('config_key', 'key')
  ORDER BY CASE WHEN column_name = 'config_key' THEN 0 ELSE 1 END
  LIMIT 1;

  SELECT column_name INTO v_val_col
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'admin_config'
    AND column_name IN ('secret_hash', 'value_hash')
  ORDER BY CASE WHEN column_name = 'secret_hash' THEN 0 ELSE 1 END
  LIMIT 1;

  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'admin_config'
      AND column_name = 'updated_at'
  ) INTO v_has_updated_at;

  IF v_key_col IS NULL OR v_val_col IS NULL THEN
    RAISE EXCEPTION 'Kolom key/value pada public.admin_config tidak dikenali.';
  END IF;

  IF v_has_updated_at THEN
    EXECUTE format(
      'INSERT INTO public.admin_config (%I, %I, updated_at)
       SELECT $1, $2, now()
       WHERE NOT EXISTS (SELECT 1 FROM public.admin_config WHERE %I = $1)',
      v_key_col, v_val_col, v_key_col
    ) USING 'bypass_operational_hours', 'false';
  ELSE
    EXECUTE format(
      'INSERT INTO public.admin_config (%I, %I)
       SELECT $1, $2
       WHERE NOT EXISTS (SELECT 1 FROM public.admin_config WHERE %I = $1)',
      v_key_col, v_val_col, v_key_col
    ) USING 'bypass_operational_hours', 'false';
  END IF;

  -- Pastikan RLS tetap aktif (tanpa membuka akses baca langsung ke tabel admin_config)
  EXECUTE 'ALTER TABLE public.admin_config ENABLE ROW LEVEL SECURITY';
END $$;

-- 2. RPC Baca Publik Aman: HANYA mengembalikan status boolean bypass_operational_hours
--    tanpa mengekspos PIN/hash maupun kolom sensitif lain di public.admin_config
CREATE OR REPLACE FUNCTION public.get_operational_hours_bypass()
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_key_col TEXT;
  v_val_col TEXT;
  v_raw TEXT;
BEGIN
  IF to_regclass('public.admin_config') IS NULL THEN
    RETURN FALSE;
  END IF;

  SELECT column_name INTO v_key_col
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'admin_config'
    AND column_name IN ('config_key', 'key')
  ORDER BY CASE WHEN column_name = 'config_key' THEN 0 ELSE 1 END
  LIMIT 1;

  SELECT column_name INTO v_val_col
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'admin_config'
    AND column_name IN ('secret_hash', 'value_hash')
  ORDER BY CASE WHEN column_name = 'secret_hash' THEN 0 ELSE 1 END
  LIMIT 1;

  IF v_key_col IS NULL OR v_val_col IS NULL THEN
    RETURN FALSE;
  END IF;

  EXECUTE format(
    'SELECT %I::TEXT FROM public.admin_config WHERE %I = $1 LIMIT 1',
    v_val_col, v_key_col
  ) INTO v_raw USING 'bypass_operational_hours';

  RETURN lower(btrim(COALESCE(v_raw, 'false'))) IN ('true', '1', 't', 'yes', 'on');
END;
$$;

REVOKE ALL ON FUNCTION public.get_operational_hours_bypass() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_operational_hours_bypass() TO anon, authenticated;

-- 3. RPC Ubah Khusus Admin: Memvalidasi token sesi admin lewat fn_validate_admin_session(p_token)
--    (konsisten dengan 09_admin_export_rpc.sql), lalu memperbarui flag global
CREATE OR REPLACE FUNCTION public.set_operational_hours_bypass(
  p_token TEXT,
  p_enabled BOOLEAN
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_session_json JSONB;
  v_is_valid BOOLEAN := FALSE;
  v_key_col TEXT;
  v_val_col TEXT;
  v_has_updated_at BOOLEAN := FALSE;
  v_next_bool BOOLEAN := COALESCE(p_enabled, FALSE);
  v_next_str TEXT := CASE WHEN COALESCE(p_enabled, FALSE) THEN 'true' ELSE 'false' END;
  v_rows INT := 0;
BEGIN
  -- 3.1 Validasi sesi Admin menggunakan RPC resmi Fase 1
  IF p_token IS NULL OR btrim(p_token) = '' THEN
    RETURN jsonb_build_object(
      'valid', FALSE,
      'enabled', public.get_operational_hours_bypass(),
      'message', 'Token sesi admin kosong. Silakan login kembali ke Panel Admin.'
    );
  END IF;

  IF to_regprocedure('public.fn_validate_admin_session(text)') IS NOT NULL THEN
    EXECUTE 'SELECT to_jsonb(public.fn_validate_admin_session($1))'
      INTO v_session_json
      USING p_token;

    IF jsonb_typeof(v_session_json) = 'boolean' THEN
      v_is_valid := (v_session_json)::BOOLEAN;
    ELSIF jsonb_typeof(v_session_json) = 'array' AND jsonb_array_length(v_session_json) > 0 THEN
      v_is_valid := COALESCE((v_session_json->0->>'valid')::BOOLEAN, FALSE);
    ELSIF jsonb_typeof(v_session_json) = 'object' THEN
      v_is_valid := COALESCE((v_session_json->>'valid')::BOOLEAN, FALSE);
    END IF;
  END IF;

  IF NOT v_is_valid THEN
    RETURN jsonb_build_object(
      'valid', FALSE,
      'enabled', public.get_operational_hours_bypass(),
      'message', 'Sesi Admin tidak valid atau telah berakhir. Silakan login ulang.'
    );
  END IF;

  -- 3.2 Deteksi nama kolom key/value aktual di public.admin_config
  SELECT column_name INTO v_key_col
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'admin_config'
    AND column_name IN ('config_key', 'key')
  ORDER BY CASE WHEN column_name = 'config_key' THEN 0 ELSE 1 END
  LIMIT 1;

  SELECT column_name INTO v_val_col
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'admin_config'
    AND column_name IN ('secret_hash', 'value_hash')
  ORDER BY CASE WHEN column_name = 'secret_hash' THEN 0 ELSE 1 END
  LIMIT 1;

  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'admin_config'
      AND column_name = 'updated_at'
  ) INTO v_has_updated_at;

  IF v_key_col IS NULL OR v_val_col IS NULL THEN
    RETURN jsonb_build_object(
      'valid', FALSE,
      'enabled', FALSE,
      'message', 'Struktur kolom public.admin_config tidak dikenali.'
    );
  END IF;

  -- 3.3 Update atau Insert baris bypass_operational_hours secara atomik
  IF v_has_updated_at THEN
    EXECUTE format(
      'UPDATE public.admin_config SET %I = $1, updated_at = now() WHERE %I = $2',
      v_val_col, v_key_col
    ) USING v_next_str, 'bypass_operational_hours';
    GET DIAGNOSTICS v_rows = ROW_COUNT;

    IF v_rows = 0 THEN
      EXECUTE format(
        'INSERT INTO public.admin_config (%I, %I, updated_at) VALUES ($1, $2, now())',
        v_key_col, v_val_col
      ) USING 'bypass_operational_hours', v_next_str;
    END IF;
  ELSE
    EXECUTE format(
      'UPDATE public.admin_config SET %I = $1 WHERE %I = $2',
      v_val_col, v_key_col
    ) USING v_next_str, 'bypass_operational_hours';
    GET DIAGNOSTICS v_rows = ROW_COUNT;

    IF v_rows = 0 THEN
      EXECUTE format(
        'INSERT INTO public.admin_config (%I, %I) VALUES ($1, $2)',
        v_key_col, v_val_col
      ) USING 'bypass_operational_hours', v_next_str;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'valid', TRUE,
    'enabled', v_next_bool,
    'message', CASE
      WHEN v_next_bool THEN 'Checkout di luar jam operasional dibuka secara global untuk seluruh perangkat.'
      ELSE 'Validasi jam operasional dikembalikan ke mode Normal (09:00-15:00 WIB) secara global.'
    END
  );
END;
$$;

REVOKE ALL ON FUNCTION public.set_operational_hours_bypass(TEXT, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_operational_hours_bypass(TEXT, BOOLEAN) TO anon, authenticated;

-- 4. Verifikasi status flag global
SELECT public.get_operational_hours_bypass() AS bypass_operational_hours;
