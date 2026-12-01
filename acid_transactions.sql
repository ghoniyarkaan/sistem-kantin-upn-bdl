-- ============================================================================
--  ACID TRANSACTIONS & QUERY OPTIMIZATION PROOF — YupienClick (Kantin UPN)
--  Database Engineer 1 (T-05: ACID/Concurrency & T-06: Query Optimization)
--  Target DBMS : PostgreSQL 15+ / Supabase
--  Prasyarat   : schema_oltp.sql sudah dieksekusi sebelumnya
--  Idempoten   : Aman dijalankan berulang kali
-- ============================================================================


-- ============================================================================
-- SKENARIO 1: CHECKOUT ACID & ANTI-RACE CONDITION (Pessimistic Locking)
-- ============================================================================
-- Tujuan:
--   1. Mengunci baris produk dengan SELECT ... FOR UPDATE agar dua mahasiswa
--      yang checkout bersamaan tidak mengalami race condition (overselling).
--   2. Memvalidasi is_aktif = TRUE, jumlah <= stok, dan jumlah <= max_pemesanan.
--   3. Mengurangi stok secara atomik, lalu membuat header pesanan (QRIS) & detail.
--   4. Jika ada kegagalan validasi, RAISE EXCEPTION memicu auto-ROLLBACK penuh.
-- ============================================================================

BEGIN;

DO $$
DECLARE
    v_id_stand       INT            := 1;                    -- Warung Pak Budi (Fasilkom)
    v_id_produk      INT            := 1;                    -- Nasi Goreng Spesial
    v_jumlah_pesan   INT            := 2;                    -- Jumlah beli
    v_stok_tersedia  INT;
    v_max_pesan      INT;
    v_harga_satuan   NUMERIC(12,2);
    v_is_aktif       BOOLEAN;
    v_total_bayar    NUMERIC(14,2);
    v_id_pesanan_new INT;
BEGIN
    -- 1. Kunci baris produk (Row-Level Exclusive Lock / FOR UPDATE)
    SELECT stok, max_pemesanan, harga, is_aktif
      INTO v_stok_tersedia, v_max_pesan, v_harga_satuan, v_is_aktif
      FROM produk
     WHERE id_produk = v_id_produk
       AND id_stand  = v_id_stand
       FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Produk % pada stand % tidak ditemukan.', v_id_produk, v_id_stand;
    END IF;

    -- 2. Validasi bisnis & konsistensi (CP / Strict Consistency)
    IF NOT v_is_aktif THEN
        RAISE EXCEPTION 'Produk % sedang non-aktif.', v_id_produk;
    END IF;

    IF v_jumlah_pesan <= 0 THEN
        RAISE EXCEPTION 'Jumlah pemesanan harus lebih dari 0.';
    END IF;

    IF v_jumlah_pesan > v_max_pesan THEN
        RAISE EXCEPTION 'Melebihi batas maksimal pemesanan (% > %). Transaksi dibatalkan.',
            v_jumlah_pesan, v_max_pesan;
    END IF;

    IF v_jumlah_pesan > v_stok_tersedia THEN
        RAISE EXCEPTION 'Stok tidak mencukupi (diminta %, tersisa %). Transaksi dibatalkan.',
            v_jumlah_pesan, v_stok_tersedia;
    END IF;

    -- 3. Kurangi stok produk
    UPDATE produk
       SET stok = stok - v_jumlah_pesan
     WHERE id_produk = v_id_produk;

    -- 4. Hitung total & insert header pesanan (Pembayaran QRIS)
    v_total_bayar := v_jumlah_pesan * v_harga_satuan;

    INSERT INTO pesanan (
        id_stand, nama_lengkap, npm, no_wa, jam_ambil,
        total_bayar, bukti_tf_url, status_pesanan, status_konfirmasi_wa
    ) VALUES (
        v_id_stand,
        'Fajar Maulana',
        '2208101888',
        '085699998888',
        '11:45:00',
        v_total_bayar,
        'https://cdn.yupienclick.id/bukti/qris-uji-acid.jpg',
        'menunggu_konfirmasi',
        FALSE
    )
    RETURNING id_pesanan INTO v_id_pesanan_new;

    -- 5. Insert detail pesanan (subtotal terhitung otomatis oleh GENERATED column)
    INSERT INTO detail_pesanan (id_pesanan, id_produk, jumlah, harga_satuan)
    VALUES (v_id_pesanan_new, v_id_produk, v_jumlah_pesan, v_harga_satuan);

    RAISE NOTICE 'SKENARIO 1 BERHASIL: Pesanan #% dibuat (Total: Rp%), stok produk #% berkurang menjadi %.',
        v_id_pesanan_new, v_total_bayar, v_id_produk, (v_stok_tersedia - v_jumlah_pesan);
END $$;

COMMIT;


-- ============================================================================
-- SKENARIO 2: TOLAK PESANAN & AUTO-ROLLBACK STOK (ACID Compensation)
-- ============================================================================
-- Tujuan:
--   1. Saat pedagang menolak pesanan (status_pesanan = 'ditolak'), stok seluruh
--      item di detail_pesanan harus otomatis dikembalikan ke tabel produk.
--   2. Menggunakan FOR UPDATE pada pesanan & produk agar tidak terjadi double-refund.
--   3. Menjamin Atomicity: update status pesanan dan pengembalian stok sukses
--      bersama atau gagal bersama.
-- ============================================================================

BEGIN;

DO $$
DECLARE
    v_id_pesanan_target INT;
    v_status_lama       VARCHAR(30);
    v_baris_dikembalikan INT;
BEGIN
    -- Ambil pesanan terbaru dari hasil Skenario 1 yang masih 'menunggu_konfirmasi'
    -- dan kunci barisnya (FOR UPDATE) agar tidak diproses dua kali bersamaan
    SELECT id_pesanan, status_pesanan
      INTO v_id_pesanan_target, v_status_lama
      FROM pesanan
     WHERE npm = '2208101888'
       AND status_pesanan = 'menunggu_konfirmasi'
     ORDER BY id_pesanan DESC
     LIMIT 1
       FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Tidak ada pesanan menunggu_konfirmasi untuk ditolak.';
    END IF;

    IF v_status_lama IN ('ditolak', 'selesai') THEN
        RAISE EXCEPTION 'Pesanan #% berstatus %, tidak dapat ditolak ulang.',
            v_id_pesanan_target, v_status_lama;
    END IF;

    -- 1. Kunci baris produk terkait terlebih dahulu (cegah deadlock)
    PERFORM 1
      FROM produk p
      JOIN detail_pesanan dp ON dp.id_produk = p.id_produk
     WHERE dp.id_pesanan = v_id_pesanan_target
       FOR UPDATE OF p;

    -- 2. Kembalikan stok ke tabel produk sesuai jumlah pada detail_pesanan
    UPDATE produk p
       SET stok = p.stok + dp.jumlah
      FROM detail_pesanan dp
     WHERE dp.id_produk  = p.id_produk
       AND dp.id_pesanan = v_id_pesanan_target;

    GET DIAGNOSTICS v_baris_dikembalikan = ROW_COUNT;

    -- 3. Ubah status pesanan menjadi 'ditolak'
    UPDATE pesanan
       SET status_pesanan = 'ditolak'
     WHERE id_pesanan = v_id_pesanan_target;

    RAISE NOTICE 'SKENARIO 2 BERHASIL: Pesanan #% ditolak, stok untuk % produk dikembalikan secara atomik.',
        v_id_pesanan_target, v_baris_dikembalikan;
END $$;

COMMIT;


-- ============================================================================
-- SKENARIO 3: QUERY OPTIMIZATION PROOF (T-06)
-- ============================================================================
-- Membuktikan efektivitas 3 indeks utama + Selection Pushdown sebelum Hash Join.
-- Catatan PostgreSQL Planner:
--   Pada tabel dengan jumlah baris sangat kecil (5-10 baris), PostgreSQL cost-based
--   optimizer dapat memilih Seq Scan secara alami karena 1 page I/O lebih murah
--   dari random index I/O. Bagian 3A menguji kondisi TANPA indeks; Bagian 3B
--   memasang kembali indeks dan menguji DENGAN indeks (dan menyertakan opsi
--   analisis jika diperlukan pada dataset kecil).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- BAGIAN 3A: SEBELUM INDEKS (Drop sementara 3 indeks optimasi)
-- ----------------------------------------------------------------------------
DROP INDEX IF EXISTS idx_produk_stand;
DROP INDEX IF EXISTS idx_pesanan_stand_status;
DROP INDEX IF EXISTS idx_pesanan_npm;
ANALYZE produk;
ANALYZE pesanan;
ANALYZE stand;

-- Q1 (Tanpa Index): Pencarian menu aktif berdasarkan id_stand
EXPLAIN (ANALYZE, BUFFERS)
SELECT id_produk, nama_produk, harga, stok, max_pemesanan
FROM produk
WHERE id_stand = 2
  AND is_aktif = TRUE;

-- Q2 (Tanpa Index): Daftar transaksi masuk berdasarkan (id_stand, status_pesanan)
EXPLAIN (ANALYZE, BUFFERS)
SELECT id_pesanan, nama_lengkap, npm, jam_ambil, total_bayar, status_pesanan
FROM pesanan
WHERE id_stand = 3
  AND status_pesanan = 'menunggu_konfirmasi';

-- Q3 (Tanpa Index): Pencarian riwayat pesanan mahasiswa berdasarkan npm
EXPLAIN (ANALYZE, BUFFERS)
SELECT id_pesanan, id_stand, jam_ambil, total_bayar, status_pesanan
FROM pesanan
WHERE npm = '2208101001';

-- Q4 (Tanpa Index): JOIN stand + produk dengan filter WHERE (Selection Pushdown)
EXPLAIN (ANALYZE, BUFFERS)
SELECT
    s.id_stand,
    s.nama_toko,
    (s.kontak).area_kantin AS area_kantin,
    p.nama_produk,
    p.harga,
    p.stok
FROM stand s
JOIN produk p ON p.id_stand = s.id_stand
WHERE s.status_buka = TRUE
  AND (s.kontak).area_kantin = 'Kantin Fasilkom'
  AND p.is_aktif = TRUE
  AND p.harga <= 16000;


-- ----------------------------------------------------------------------------
-- BAGIAN 3B: SESUDAH INDEKS (Pasang kembali 3 indeks optimasi)
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_produk_stand         ON produk(id_stand) WHERE is_aktif = TRUE;
CREATE INDEX IF NOT EXISTS idx_pesanan_stand_status ON pesanan(id_stand, status_pesanan);
CREATE INDEX IF NOT EXISTS idx_pesanan_npm          ON pesanan(npm);
ANALYZE produk;
ANALYZE pesanan;
ANALYZE stand;

-- Q1 (Dengan Partial Index idx_produk_stand)
EXPLAIN (ANALYZE, BUFFERS)
SELECT id_produk, nama_produk, harga, stok, max_pemesanan
FROM produk
WHERE id_stand = 2
  AND is_aktif = TRUE;

-- Q2 (Dengan Composite Index idx_pesanan_stand_status)
EXPLAIN (ANALYZE, BUFFERS)
SELECT id_pesanan, nama_lengkap, npm, jam_ambil, total_bayar, status_pesanan
FROM pesanan
WHERE id_stand = 3
  AND status_pesanan = 'menunggu_konfirmasi';

-- Q3 (Dengan B-Tree Index idx_pesanan_npm)
EXPLAIN (ANALYZE, BUFFERS)
SELECT id_pesanan, id_stand, jam_ambil, total_bayar, status_pesanan
FROM pesanan
WHERE npm = '2208101001';

-- Q4 (Dengan Index + Selection Pushdown sebelum Hash Join)
-- Memaksa Hash Join dengan menonaktifkan Nested Loop hanya di sesi/blok baca jika
-- tabel masih kecil, atau membiarkan planner memilih Hash Join saat data besar.
-- Kueri standar (tanpa memodifikasi planner):
EXPLAIN (ANALYZE, BUFFERS)
SELECT
    s.id_stand,
    s.nama_toko,
    (s.kontak).area_kantin AS area_kantin,
    p.nama_produk,
    p.harga,
    p.stok
FROM stand s
JOIN produk p ON p.id_stand = s.id_stand
WHERE s.status_buka = TRUE
  AND (s.kontak).area_kantin = 'Kantin Fasilkom'
  AND p.is_aktif = TRUE
  AND p.harga <= 16000;
