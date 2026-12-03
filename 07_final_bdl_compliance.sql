-- ============================================================
-- 07_final_bdl_compliance.sql
-- Melengkapi: Object-Relational, ACID/CP, & Query Optimization
-- ============================================================

-- 1. OBJECT-RELATIONAL: Tipe Komposit info_kontak_stand
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'info_kontak_stand') THEN
        CREATE TYPE public.info_kontak_stand AS (
            no_wa       TEXT,
            area_kantin TEXT,
            nomor_lapak TEXT
        );
    END IF;
END $$;

-- View Object-Relational yang langsung memakai data asli tabel merchants
CREATE OR REPLACE VIEW public.v_stand_object_relational AS
SELECT 
    id AS id_stand,
    shop_name AS nama_toko,
    shop_type AS jenis_toko,
    ROW(phone, area, lapak)::public.info_kontak_stand AS kontak_stand
FROM public.merchants;

GRANT SELECT ON public.v_stand_object_relational TO anon, authenticated;

-- 2. RDBMS & ACID: CHECK Constraints (NOT VALID agar aman untuk data lama)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_products_stock_non_negative') THEN
        ALTER TABLE public.products
        ADD CONSTRAINT chk_products_stock_non_negative CHECK (stock >= 0) NOT VALID;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_orders_npm_10_digit') THEN
        ALTER TABLE public.orders
        ADD CONSTRAINT chk_orders_npm_10_digit CHECK (TRIM(npm) ~ '^[0-9]{10}$') NOT VALID;
    END IF;
END $$;

-- 3. ACID & CONCURRENCY (CP): Fungsi Checkout dengan SELECT ... FOR UPDATE
CREATE OR REPLACE FUNCTION public.fn_checkout_acid_lock(
    p_product_id TEXT,
    p_qty INT
)
RETURNS TEXT AS $$
DECLARE
    v_stok_sekarang INT;
BEGIN
    -- Kunci baris produk agar tidak terjadi race condition / stok minus
    SELECT stock INTO v_stok_sekarang
    FROM public.products
    WHERE id = p_product_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Produk % tidak ditemukan', p_product_id;
    END IF;

    IF v_stok_sekarang < p_qty THEN
        RAISE EXCEPTION 'Stok tidak mencukupi (Tersisa: %, Diminta: %)', v_stok_sekarang, p_qty;
    END IF;

    UPDATE public.products
    SET stock = stock - p_qty
    WHERE id = p_product_id;

    RETURN 'OK: Stok berhasil dikurangi secara ACID. Sisa stok: ' || (v_stok_sekarang - p_qty);
END;
$$ LANGUAGE plpgsql;

-- 4. AUTO-ROLLBACK STOK: Fungsi saat Pedagang Menolak Pesanan
CREATE OR REPLACE FUNCTION public.fn_tolak_pesanan_rollback(p_order_id TEXT)
RETURNS TEXT AS $$
DECLARE
    v_order RECORD;
    v_item  JSONB;
    v_pid   TEXT;
    v_qty   INT;
BEGIN
    SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Pesanan % tidak ditemukan', p_order_id;
    END IF;

    -- Kembalikan stok setiap item di dalam pesanan
    IF v_order.items IS NOT NULL AND jsonb_typeof(v_order.items) = 'array' THEN
        FOR v_item IN SELECT * FROM jsonb_array_elements(v_order.items)
        LOOP
            v_pid := COALESCE(v_item->>'productId', v_item->>'id');
            v_qty := COALESCE((v_item->>'qty')::INT, (v_item->>'quantity')::INT, 1);
            UPDATE public.products SET stock = stock + v_qty WHERE id = v_pid;
        END LOOP;
    END IF;

    UPDATE public.orders SET status = 'Ditolak' WHERE id = p_order_id;
    RETURN 'OK: Pesanan ' || p_order_id || ' ditolak & stok berhasil di-rollback otomatis.';
END;
$$ LANGUAGE plpgsql;

-- 5. QUERY OPTIMIZATION: 3 Indeks Utama sesuai Jobdesk DB 1
CREATE INDEX IF NOT EXISTS idx_produk_stand ON public.products (merchant_id);
CREATE INDEX IF NOT EXISTS idx_pesanan_stand_status ON public.orders (merchant_id, status);
CREATE INDEX IF NOT EXISTS idx_pesanan_npm ON public.orders (npm);