-- ============================================================
-- 06_etl_trigger_oltp_to_olap.sql
-- Menghubungkan DB 1 (orders) -> DB 2 (OLAP + Partisi) Otomatis
-- ============================================================

-- 1. Bersihkan data dummy lama agar 100% berisi data asli web
TRUNCATE TABLE public.fakta_penjualan, public.dim_produk, public.dim_stand, public.dim_waktu, public.transaksi_kantin
RESTART IDENTITY CASCADE;

-- 2. Buat Fungsi ETL (Dipakai oleh Trigger & Backfill)
CREATE OR REPLACE FUNCTION public.fn_sync_order_to_dw(p_order public.orders)
RETURNS VOID AS $$
DECLARE
    v_merchant      RECORD;
    v_product       RECORD;
    v_item          JSONB;
    v_tgl           DATE;
    v_id_waktu      INT;
    v_id_stand      INT;
    v_id_produk_sk  INT;
    v_area          VARCHAR(50);
    v_prod_id       VARCHAR(20);
    v_prod_name     VARCHAR(150);
    v_prod_cat      VARCHAR(50);
    v_qty           SMALLINT;
    v_price         NUMERIC(12, 2);
    v_last_price    NUMERIC(12, 2);
    v_last_versi    SMALLINT;
    v_hari          VARCHAR(20);
    v_nama_bulan    VARCHAR(20);
BEGIN
    -- Ambil data stand asli dari tabel merchants
    SELECT * INTO v_merchant FROM public.merchants WHERE id = p_order.merchant_id;
    IF NOT FOUND THEN RETURN; END IF;

    -- Normalisasi nama area agar cocok dengan partisi transaksi_kantin
    v_area := CASE
        WHEN COALESCE(v_merchant.area, '') ILIKE '%fik%' OR COALESCE(v_merchant.area, '') ILIKE '%fasilkom%' THEN 'Fasilkom'
        WHEN COALESCE(v_merchant.area, '') ILIKE '%feb%' THEN 'FEB'
        ELSE 'Pusat'
    END;

    -- A. SINKRONISASI DIM_WAKTU
    v_tgl := COALESCE(p_order.created_at, NOW())::DATE;
    SELECT id_waktu INTO v_id_waktu FROM public.dim_waktu WHERE tanggal = v_tgl;

    IF v_id_waktu IS NULL THEN
        v_hari := (ARRAY['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'])[EXTRACT(DOW FROM v_tgl)::INT + 1];
        v_nama_bulan := (ARRAY['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'])[EXTRACT(MONTH FROM v_tgl)::INT];

        INSERT INTO public.dim_waktu (tanggal, hari, minggu_ke, bulan, nama_bulan, kuartal, tahun, is_hari_libur)
        VALUES (
            v_tgl, v_hari, EXTRACT(WEEK FROM v_tgl)::SMALLINT,
            EXTRACT(MONTH FROM v_tgl)::SMALLINT, v_nama_bulan,
            EXTRACT(QUARTER FROM v_tgl)::SMALLINT, EXTRACT(YEAR FROM v_tgl)::SMALLINT,
            EXTRACT(DOW FROM v_tgl) IN (0, 6)
        )
        RETURNING id_waktu INTO v_id_waktu;
    END IF;

    -- B. SINKRONISASI DIM_STAND
    SELECT id_stand INTO v_id_stand
    FROM public.dim_stand
    WHERE nama_stand = v_merchant.shop_name AND area_kantin = v_area
    LIMIT 1;

    IF v_id_stand IS NULL THEN
        INSERT INTO public.dim_stand (nama_stand, nama_pedagang, area_kantin, nomor_lapak, aktif)
        VALUES (
            v_merchant.shop_name,
            COALESCE(v_merchant.owner_name, 'Pedagang'),
            v_area,
            LEFT(COALESCE(v_merchant.lapak, '-'), 10),
            COALESCE(v_merchant.is_open, TRUE)
        )
        RETURNING id_stand INTO v_id_stand;
    END IF;

    -- C. LOOP SETIAP ITEM DI KOLOM JSONB orders.items
    IF p_order.items IS NOT NULL AND jsonb_typeof(p_order.items) = 'array' THEN
        FOR v_item IN SELECT * FROM jsonb_array_elements(p_order.items)
        LOOP
            v_prod_id   := LEFT(COALESCE(v_item->>'productId', v_item->>'id', 'P-WEB'), 20);
            v_qty       := GREATEST(COALESCE((v_item->>'qty')::SMALLINT, (v_item->>'quantity')::SMALLINT, 1), 1);
            v_price     := COALESCE((v_item->>'price')::NUMERIC, (v_item->>'harga')::NUMERIC, 0);
            v_prod_name := COALESCE(v_item->>'name', v_item->>'nama_produk', 'Menu Kantin');

            -- Cek kategori asli dari tabel products (dinormalisasi ke Foods / Drinks / Dessert / Snack)
            SELECT category, name, price INTO v_product FROM public.products WHERE id = v_prod_id LIMIT 1;
            v_prod_cat := CASE
                WHEN lower(btrim(COALESCE(v_product.category, ''))) LIKE '%dessert%' THEN 'Dessert'
                WHEN lower(btrim(COALESCE(v_product.category, ''))) LIKE '%snack%'
                  OR lower(btrim(COALESCE(v_product.category, ''))) LIKE '%camil%'
                  OR lower(btrim(COALESCE(v_product.category, ''))) LIKE '%jajan%' THEN 'Snack'
                WHEN lower(btrim(COALESCE(v_product.category, ''))) LIKE '%minum%'
                  OR lower(btrim(COALESCE(v_product.category, ''))) LIKE '%drink%'
                  OR lower(btrim(COALESCE(v_product.category, ''))) LIKE '%beverage%' THEN 'Drinks'
                ELSE 'Foods'
            END;
            IF v_price = 0 AND v_product.price IS NOT NULL THEN v_price := v_product.price; END IF;

            -- D. SINKRONISASI DIM_PRODUK (SCD TIPE 2: Cek perubahan harga)
            SELECT id_produk_sk, harga, versi INTO v_id_produk_sk, v_last_price, v_last_versi
            FROM public.dim_produk
            WHERE id_produk_bk = v_prod_id AND is_current = TRUE
            LIMIT 1;

            IF v_id_produk_sk IS NULL THEN
                INSERT INTO public.dim_produk (id_produk_bk, nama_produk, kategori, harga, id_stand, tanggal_mulai, is_current, versi)
                VALUES (v_prod_id, v_prod_name, v_prod_cat, v_price, v_id_stand, v_tgl, TRUE, 1)
                RETURNING id_produk_sk INTO v_id_produk_sk;
            ELSIF v_last_price <> v_price THEN
                -- Harga berubah -> tutup versi lama, buat versi baru (SCD Type 2)
                UPDATE public.dim_produk
                SET is_current = FALSE, tanggal_selesai = v_tgl
                WHERE id_produk_sk = v_id_produk_sk;

                INSERT INTO public.dim_produk (id_produk_bk, nama_produk, kategori, harga, id_stand, tanggal_mulai, is_current, versi)
                VALUES (v_prod_id, v_prod_name, v_prod_cat, v_price, v_id_stand, v_tgl, TRUE, v_last_versi + 1)
                RETURNING id_produk_sk INTO v_id_produk_sk;
            END IF;

            -- E. INSERT KE FAKTA_PENJUALAN (OLAP)
            INSERT INTO public.fakta_penjualan (
                id_waktu, id_stand, id_produk_sk, id_transaksi,
                jumlah_item, harga_satuan, metode_bayar, jam_pesan
            ) VALUES (
                v_id_waktu, v_id_stand, v_id_produk_sk, LEFT(p_order.id, 30),
                v_qty, v_price, 'qris', COALESCE(p_order.created_at, NOW())::TIME
            );

            -- F. INSERT KE TRANSAKSI_KANTIN (FRAGMENTASI HORIZONTAL / PARTISI)
            INSERT INTO public.transaksi_kantin (
                kode_transaksi, area_kantin, id_stand, nama_stand,
                id_produk, nama_produk, kategori, jumlah_item,
                harga_satuan, total_harga, metode_bayar, jam_pesan
            ) VALUES (
                LEFT(p_order.id, 30), v_area, v_id_stand, v_merchant.shop_name,
                v_prod_id, v_prod_name, v_prod_cat, v_qty,
                v_price, (v_qty * v_price), 'qris', COALESCE(p_order.created_at, NOW())
            );
        END LOOP;
    END IF;
END;
$$ LANGUAGE plpgsql;

-- 3. Pasang Trigger Otomatis pada Tabel orders
CREATE OR REPLACE FUNCTION public.trg_fn_orders_to_dw()
RETURNS TRIGGER AS $$
BEGIN
    PERFORM public.fn_sync_order_to_dw(NEW);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_orders_to_dw ON public.orders;
CREATE TRIGGER trg_sync_orders_to_dw
AFTER INSERT ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.trg_fn_orders_to_dw();

-- 4. Tarik semua pesanan ASLI yang sudah ada di orders sekarang (Backfill)
DO $$
DECLARE
    r public.orders%ROWTYPE;
BEGIN
    FOR r IN SELECT * FROM public.orders ORDER BY created_at ASC LOOP
        PERFORM public.fn_sync_order_to_dw(r);
    END LOOP;
END $$;

-- 5. Cek hasilnya di View OLAP!
SELECT * FROM public.v_menu_terlaris;