# Sistem Pre-order Kantin Digital UPN "Veteran" Jawa Timur — YupienClick

Repositori aplikasi web dan arsitektur basis data **YupienClick** (**Final Project Kelompok 2 • Basis Data Lanjut — B081**), sistem pre-order kantin digital untuk sivitas akademika dan tamu UPN "Veteran" Jawa Timur (Kantin Pusat, Kantin FP, dan Kantin Asrama).

Disusun bersama tim rekayasa basis data:
- **Database 1 (OLTP, ACID, Object-Relational & Indeks)**: Rasya Putra Ramudya
- **Database 2 (OLAP Star Schema, SCD Tipe 2, Partisi Horizontal & NoSQL)**: M. Ghoniy Arkaan Amanullah

---

## Struktur Repositori

```text
Sistem Pre order kantin/
├── App Backend/                    # Aplikasi Web Frontend + Integrasi Supabase RPC & Realtime
│   ├── index.html                  # Struktur SPA (Landing 3D, Panel Pembeli, Portal Tenant, Panel Admin)
│   ├── style.css                   # Desain Liquid Glass, Responsif Mobile, & Tema Terang/Gelap Kontras Tinggi
│   └── app.js                      # Logika State, RPC ACID/OLAP, Kompresi Storage, & Realtime Web Audio
├── schema_oltp.sql                 # Skema OLTP PostgreSQL + Object-Relational + Indeks Optimasi
├── acid_transactions.sql           # Transaksi Checkout ACID, Row Locking, Auto-Rollback Stok, & EXPLAIN ANALYZE
├── olap_star_schema.sql            # Star Schema OLAP (dim_waktu, dim_stand, dim_produk SCD2, fakta_penjualan)
├── fragmentasi_horizontal.sql      # Declarative LIST Partitioning transaksi_kantin (3 partisi area kantin)
├── olap_queries.sql                # Kueri analitik OLAP: GROUP BY ROLLUP, CUBE, RANK(), DENSE_RANK()
├── 04_view_menu_terlaris.sql       # View analitik peringkat menu lintas stand (public.v_menu_terlaris)
├── 06_etl_trigger_oltp_to_olap.sql # Trigger sinkronisasi otomatis OLTP (orders) -> Data Warehouse OLAP
├── 07_final_bdl_compliance.sql     # Fungsi RPC ACID server-side, rollback stok, & view object-relational
├── 08_bukti_demo_bdl.sql           # Skrip pengujian & pembuktian skenario demo Basis Data Lanjut
├── 09_admin_export_rpc.sql         # RPC SECURITY DEFINER ekspor laporan 7-sheet Admin (stock_logs & SCD2)
├── 10_fase4_security_rls_indexes.sql # Migrasi final idempoten Fase 1–4: seluruh RPC, RLS 16 tabel, & 3 indeks B-Tree
└── 11_penguatan_materi_bdl.sql     # Penguatan Bab 12–14: ORDBMS & SQL/XML, Keamanan Berlapis, & OLAP Materialized View
```

---

## Arsitektur Aplikasi & Evolusi Fitur (Fase 1–4)

### Fase 1 — Keamanan Go-Public & Media Cloud Storage
- **Autentikasi Admin Server-Side (Zero Hardcoded PIN)**: Verifikasi, validasi sesi, dan logout Panel Admin sepenuhnya dijalankan di PostgreSQL melalui RPC `fn_verify_admin_pin`, `fn_validate_admin_session`, dan `fn_logout_admin_session` menggunakan token sesi di `sessionStorage`.
- **Kompresi & Upload Supabase Storage (`yupienclick-media`)**: Seluruh unggahan foto bukti transfer QRIS (`proofs/`), foto profil/QRIS stand (`merchants/`), dan foto produk (`products/`) dikompresi otomatis di browser via HTML5 Canvas (`<= 1080px`, JPEG kualitas `0.78`, `< 2 MB`) dengan dukungan *backward-compatible* untuk data Base64 lama.
- **Manajemen Sesi Pedagang & Salin Cepat**: Persistensi sesi anti-kedip saat refresh, *idle timeout* 25 menit, tombol **Kunci Layar** instan untuk perangkat bersama, serta tombol **Salin ID / Salin Nominal / Salin WA** satu ketukan.

### Fase 2 — Panel Pembeli Multi-Pengguna & Checkout RPC ACID
- **Form Tunggal Multi-Kategori & Tata Letak NPM Dinamis**: Mendukung **Mahasiswa**, **Dosen/Tendik**, dan **Umum** dalam satu form ringkas. Kolom **NPM (10–11 digit)** hanya muncul dan wajib diisi saat kategori `Mahasiswa` dipilih, serta otomatis disembunyikan (`p_nomor_identitas: null`) untuk `Dosen/Tendik` dan `Umum` demi privasi.
- **Filter Slot Jam Ambil Real-Time & Catatan Varian JSONB**: Modal pemilih jam (`09:00–15:00 WIB`) otomatis menonaktifkan slot yang sudah terlewat dari waktu WIB saat ini. Setiap item di keranjang mendukung catatan varian opsional (`varian: { catatan }`).
- **Checkout Atomik (`fn_checkout_acid_lock`) & Pelacakan WA Tanpa `#` (`fn_track_buyer_orders`)**: Validasi stok, penguncian baris (`FOR UPDATE`), pemotongan stok, dan pembuatan ID pesanan dilakukan 100% di server. Halaman **Pesanan Saya** melacak pesanan menggunakan **No. WhatsApp** (+ filter opsional kode pesanan bersih tanpa awalan `#`, misalnya `ORD-261217-4821`) dan menyimpan profil terakhir di `localStorage`.

### Fase 3 — Portal Pedagang Minim Ketik (*Zero-Typing UX*) & Analitik OLAP
- **Pesanan Masuk Berbentuk Accordion & Filter Katalog Dinamis**:
  - Kartu pesanan tampil ringkas (hanya nama pemesan + indikator status + panah lipat) dan membuka rincian terstruktur vertikal dengan gelembung item hijau anti-meleber.
  - Baris **Filter Kategori & Menu Dinamis** membaca katalog aktif milik stand dan bekerja secara kombinasi **AND** bersama filter status (`productId` dengan *fallback* pencocokan nama menu untuk pesanan lama).
  - Tombol **Tolak Pesanan 1-Klik** membuka pilihan alasan cepat tanpa ketik dan memanggil `fn_merchant_update_order_status` untuk mengembalikan stok secara otomatis (*auto-restock*).
  - **Notifikasi Suara Realtime** (`🔔 Suara: Aktif/Mati`) membunyikan lonceng Web Audio API setiap ada `INSERT` pesanan baru untuk stand terkait.
- **Kelola Menu & Kontrol Stok Cepat 1-Klik**: Tombol `-5`, `+5`, dan `Habis` / `+10 Stok` memanggil RPC `fn_merchant_quick_stock`. Modal/bottom sheet Tambah/Edit Menu dilengkapi 4 tombol kategori 1-klik (**Makanan**, **Minuman**, **Snack**, **Paket / Lainnya**) dan chip angka stok cepat (`10`, `20`, `50`).
- **Riwayat & Analitik OLAP (`fn_merchant_olap_analytics`)**: Visualisasi rentang 7 / 30 / 90 hari mencakup 4 Kartu KPI, grafik & tabel **Omzet Harian (`GROUP BY ROLLUP`)** dengan sorotan `TOTAL KESELURUHAN`, **Peringkat Menu Terlaris (`RANK()`)**, **Jam Tersibuk**, **Segmen Pembeli**, panel lipat **Audit Harga (SCD Tipe 2) & Log Mutasi Stok**, kartu riwayat transaksi vertikal di layar HP, serta ekspor laporan **PDF** dan **Excel (`.xlsx`)**.
- **Tema Terang / Gelap / Auto Kontras Tinggi**: Seluruh 5 tab Portal Tenant beserta 3 modal pendukung tersinkronisasi penuh pada mode Terang maupun Gelap (termasuk latar gedung proporsional anti-zoom di perangkat mobile).

### Fase 4 — Audit Akses Tabel, Ketahanan Error RPC, & Kesiapan Pengerasan RLS
- Audit menyeluruh seluruh pemanggilan `supabase.from()` vs RPC `SECURITY DEFINER` sebagai peta migrasi pengetatan akses tabel.
- Penyeragaman blok `try / catch / finally` pada seluruh pemanggilan RPC agar setiap kegagalan jaringan/validasi menampilkan notifikasi jelas dan selalu memulihkan tombol dari status *loading*.

---

## Implementasi Konsep Basis Data Lanjut (BDL)

| Pilar BDL | Objek / Implementasi di PostgreSQL (Supabase) | Fungsi Utama |
|---|---|---|
| **Transaksi ACID & Concurrency** | `fn_checkout_acid_lock`, `fn_merchant_update_order_status`, `fn_tolak_pesanan_rollback` | Mencegah *race condition* stok saat banyak pembeli checkout bersamaan (`FOR UPDATE`) & *auto-restock* atomik saat pesanan ditolak. |
| **SCD Tipe 2 (Riwayat Harga)** | `product_price_history` & `dim_produk` (`valid_from`, `valid_to`, `is_current`, `versi`) | Menyimpan histori versi harga lama dan harga aktif setiap kali pedagang memperbarui harga menu tanpa merusak nilai transaksi historis. |
| **Audit Trail Mutasi Stok** | `stock_logs` & `fn_merchant_quick_stock` | Mencatat setiap penambahan (`+`) dan pengurangan (`-`) stok beserta stok akhir dan alasan mutasi (checkout, tolak pesanan, stok cepat). |
| **OLAP Star Schema & Windowing** | `dim_waktu`, `dim_stand`, `dim_produk`, `fakta_penjualan`, `v_menu_terlaris`, `fn_merchant_olap_analytics` | Agregasi multidimensi menggunakan `GROUP BY ROLLUP`, `CUBE`, serta pemeringkatan `RANK()` / `DENSE_RANK()` yang disinkronkan oleh trigger ETL `fn_sync_order_to_dw`. |
| **Partisi Horizontal** | `transaksi_kantin` (`PARTITION BY LIST (area_kantin)`) -> `transaksi_kantin_fasilkom`, `transaksi_kantin_feb`, `transaksi_kantin_pusat` | Memecah penyimpanan transaksi secara fisik per area kantin sehingga PostgreSQL melakukan *partition pruning* otomatis. |
| **Object-Relational & SQL/XML (Bab 12)** | `info_kontak_stand`, `ringkasan_menu_stand`, `v_stand_object_relational`, `v_katalog_ordbms`, `fn_export_katalog_xml()`, `orders.items` (`JSONB`) | Tipe komposit ORDBMS, struktur JSONB catatan/varian per item, serta penerbitan katalog XML berakar tunggal (`XMLELEMENT`, `XMLATTRIBUTES`, `XMLFOREST`, `XMLAGG`). |
| **Query Optimization & Planner (Bab 6–7)** | `ANALYZE`, `EXPLAIN (ANALYZE, BUFFERS)`, 3 indeks B-Tree Fase 4, *Partition Pruning*, Star Schema Join | Pembuktian pemanfaatan indeks B-Tree, *partition pruning* pada `transaksi_kantin`, dan algoritma join pada `08_bukti_demo_bdl.sql`. |
| **OLAP Materialized View & Cuboid (Bab 13)** | `mv_olap_omzet_stand_bulanan`, `v_olap_rollup_area_stand`, `v_olap_cube_area_kategori`, `v_olap_grouping_sets_ringkas`, `v_olap_pivot_kategori_stand`, `v_olap_tren_harian_window` | Cuboid bulanan dengan indeks unik (`REFRESH CONCURRENTLY`), `ROLLUP` + `GROUPING()`, `CUBE`, `GROUPING SETS`, Pivot `FILTER (WHERE ...)`, serta Window Functions (`SUM() OVER`, `LAG()`, `RANK()`). |
| **Keamanan Berlapis (Bab 14)** | `pgcrypto` (bcrypt `crypt`), RLS 16 tabel, `REVOKE UPDATE/DELETE` (*append-only* `stock_logs` & `product_price_history`), `v_pesanan_publik_ringkas` | Enkripsi PIN Admin server-side, isolasi tabel audit *append-only*, serta proyeksi kolom publik tanpa mengekspos No. WA penuh/NPM/bukti transfer. |

### Indeks Performa Utama
- **OLTP Operasional & Fase 4 (B-Tree)**: `idx_orders_merchant_created` (antrean pesanan terbaru per stand), `idx_orders_wa_code` (pelacakan pesanan via No. WA & kode `ORD-`), `idx_products_merchant_id` (filter katalog per stand), serta `idx_produk_stand`, `idx_pesanan_stand_status`, dan `idx_pesanan_npm`.
- **Data Warehouse OLAP**: `idx_dim_produk_bk_current` (lookup cepat versi harga aktif SCD Tipe 2), `idx_fakta_waktu`, `idx_fakta_stand`, `idx_fakta_produk`.
- **Partisi Lokal**: `idx_fkom_stand`, `idx_fkom_waktu`, `idx_feb_stand`, `idx_feb_waktu`, `idx_pusat_stand`, `idx_pusat_waktu`.

### Status Keamanan Row Level Security (RLS)
- **RLS Aktif di Seluruh 16 Tabel `public`**: Seluruh **16 tabel pada skema `public`** — meliputi tabel operasional (`merchants`, `products`, `orders`), tabel audit & keamanan (`product_price_history`, `stock_logs`, `admin_sessions`, dll.), tabel Star Schema OLAP (`dim_waktu`, `dim_stand`, `dim_produk`, `fakta_penjualan`), tabel induk berpartisi (`transaksi_kantin`), beserta **3 tabel partisi anaknya** (`transaksi_kantin_fasilkom`, `transaksi_kantin_feb`, `transaksi_kantin_pusat`) — **telah mengaktifkan RLS (`ENABLE ROW LEVEL SECURITY`)**.
- **Agenda Pengerasan Lanjutan (*Post-Phase 4 Hardening*)**: Saat ini seluruh jalur kritis (PIN Admin, Checkout ACID, Pelacakan Pesanan Pembeli, Update Status + Auto-Restock, Kontrol Stok Cepat, dan Analitik OLAP) sudah berjalan di atas RPC `SECURITY DEFINER`. Pengetatan policy `ALL {public}` pada tabel operasional (`merchants`, `products`, `orders`) menjadi `SELECT` publik terbatas (katalog etalase) dan penutupan mutasi langsung dari client dijadwalkan setelah sisa operasi autentikasi/CRUD profil & menu pedagang di `app.js` dipindahkan sepenuhnya ke RPC `SECURITY DEFINER`.

---

## Pemetaan Akses Tabel Frontend (`app.js`) vs RPC

| Tabel / View / Bucket | Operasi Saat Ini di `app.js` | Status & Rencana Pengerasan RLS |
|---|---|---|
| `public.orders` | **RPC** (`fn_checkout_acid_lock`, `fn_track_buyer_orders`, `fn_merchant_update_order_status`), `SELECT` khusus stand aktif & Panel Admin, serta **Realtime** `postgres_changes` | Mutasi (`INSERT`/`UPDATE`) **100% sudah via RPC**. Policy tulis langsung pada `orders` sudah siap ditutup; `SELECT` Admin/Pedagang dapat dipindah ke RPC bertoken sesi pada tahap pengerasan berikutnya. |
| `public.products` | `SELECT` katalog publik, **Realtime** `postgres_changes`, **RPC** (`fn_merchant_quick_stock`), serta `INSERT`/`UPDATE`/`DELETE` di form Kelola Menu & At The Stock | Pertahankan `SELECT` publik & Realtime agar pembeli bisa melihat menu secara *live*; migrasikan `INSERT`/`UPDATE`/`DELETE` form menu ke RPC `fn_merchant_upsert_product` / `fn_merchant_delete_product` sebelum mencabut policy tulis publik. |
| `public.merchants` | `SELECT` daftar stand publik, **Realtime** `postgres_changes`, serta `SELECT`/`INSERT`/`UPDATE` untuk registrasi, login, lupa password, profil, buka/tutup stand, & aksi Admin | Pertahankan `SELECT` kolom profil publik stand (tanpa mengekspos kolom `password`) via View/RPC; migrasikan login, registrasi, reset password, dan update profil ke RPC `SECURITY DEFINER` dengan hash password server-side. |
| `public.v_menu_terlaris` | `SELECT` *read-only* untuk daftar Top 5 Menu Terlaris di Dashboard | Aman dipertahankan sebagai akses baca analitik (*read-only*). |
| `transaksi_kantin*`, `fakta_penjualan`, `dim_*`, `product_price_history`, `stock_logs` | Tidak pernah diakses langsung lewat `supabase.from()` di `app.js`; seluruhnya dikelola oleh trigger server & dibaca via RPC `fn_merchant_olap_analytics` | **100% terisolasi dari mutasi client langsung.** |
| Storage `yupienclick-media` | `.upload()` Blob JPEG terkompresi & `.getPublicUrl()` pada folder `proofs/`, `merchants/`, `products/` | Pertahankan dengan batas ukuran & MIME gambar pada policy bucket Storage. |

---

## Checklist QA End-to-End (Pra-Merge ke `main`)

Gunakan daftar periksa singkat berikut untuk memverifikasi seluruh alur sebelum *merge*:

- [ ] **1. Checkout Pembeli — Kategori Dinamis & RPC ACID**:
  - Buka katalog stand berstatus **Buka**, tambahkan 2 menu berbeda + isi catatan varian per item di keranjang.
  - Uji dropdown kategori: pilih `Dosen/Tendik` atau `Umum` (pastikan input NPM otomatis hilang), lalu pilih `Mahasiswa` (pastikan input NPM wajib 10–11 digit muncul kembali).
  - Pilih slot **Jam Ambil** di modal blur (pastikan terbuka dalam 1 klik dan slot jam lampau nonaktif), unggah foto bukti QRIS, lalu submit checkout dan pastikan kode `ORD-...` (tanpa `#`) berhasil dibuat serta stok produk berkurang.
- [ ] **2. Pelacakan Pesanan Saya & Salin Cepat**:
  - Buka tab **Pesanan Saya**, lacak menggunakan **No. WhatsApp** (dan uji tempel kode `#ORD-...` di filter kode untuk memastikan `#` otomatis dibersihkan).
  - Uji tombol **Salin ID** dan **Salin Nominal**; pastikan nilai tersalin bersih ke clipboard disertai notifikasi toast.
- [ ] **3. Portal Pedagang — Realtime, Filter Katalog Dinamis, & Accordion**:
  - Login ke Portal Pedagang, pastikan toggle `🔔 Suara: Aktif` menyala dan halaman tidak kedip ke login saat di-refresh.
  - Buka tab **Pesanan Masuk**: pastikan kartu tertutup secara default (hanya nama pemesan), klik nama pemesan untuk membuka detail vertikal, dan pastikan gelembung item hijau tidak meleber di layar HP.
  - Uji kombinasi filter Status (`Menunggu`) + chip Kategori (`Makanan`/`Minuman`/`Snack`) + dropdown Menu Spesifik.
- [ ] **4. Tolak Pesanan 1-Klik (Auto-Restock) & Kontrol Stok Cepat**:
  - Klik **Tolak Pesanan** pada satu pesanan uji, pilih salah satu tombol alasan 1-klik, dan pastikan muncul toast jumlah stok yang otomatis dikembalikan serta kotak **Alasan Penolakan** tampil di sisi Pedagang & Pembeli.
  - Buka tab **Kelola Menu & Stok**, klik tombol `-5`, `+5`, dan `Habis` / `+10 Stok`, serta uji tambah/edit menu dengan 4 pilihan kategori (`Makanan`, `Minuman`, `Snack`, `Paket / Lainnya`).
- [ ] **5. Analitik OLAP, Audit SCD2/Stok, Ekspor, & Tema Gelap Mobile**:
  - Buka tab **Riwayat & Analitik**, ganti rentang `7 Hari` / `30 Hari` / `90 Hari`, buka panel lipat **Audit Harga (SCD2) & Log Stok**, dan uji tombol **Unduh Laporan PDF** serta **Unduh Excel (`.xlsx`)**.
  - Aktifkan tema **Gelap** dan kecilkan layar ke ukuran HP (`<= 768px`): pastikan header `☰` sejajar rapi, background gedung tidak zoom/terpotong, kartu **Riwayat Transaksi** tersusun vertikal rapi, panel **Pengaturan Lanjutan & Lokasi** berkontras terang jelas tanpa blok biru saat diklik, dan tidak ada horizontal scroll.
- [ ] **6. Panel Admin Pengelola Kantin (RPC PIN)**:
  - Buka Panel Admin, masukkan PIN (diverifikasi via `fn_verify_admin_pin`), cek sub-tab **Daftar Pedagang & QRIS**, **Omzet & Top Menu** (Harian/Mingguan/Bulanan + ekspor PDF/Excel), **Historis Pelanggan**, lalu klik **Kunci Panel** (`fn_logout_admin_session`) dan pastikan sesi langsung terkunci.

---

## Cara Menjalankan Skrip SQL

Jalankan skrip secara berurutan pada SQL Editor Supabase atau via `psql`:

```bash
psql "$DATABASE_URL" -f schema_oltp.sql
psql "$DATABASE_URL" -f acid_transactions.sql
psql "$DATABASE_URL" -f olap_star_schema.sql
psql "$DATABASE_URL" -f fragmentasi_horizontal.sql
psql "$DATABASE_URL" -f 04_view_menu_terlaris.sql
psql "$DATABASE_URL" -f 06_etl_trigger_oltp_to_olap.sql
psql "$DATABASE_URL" -f 07_final_bdl_compliance.sql
psql "$DATABASE_URL" -f 09_admin_export_rpc.sql
psql "$DATABASE_URL" -f 10_fase4_security_rls_indexes.sql
psql "$DATABASE_URL" -f 11_penguatan_materi_bdl.sql
psql "$DATABASE_URL" -f olap_queries.sql
psql "$DATABASE_URL" -f 08_bukti_demo_bdl.sql
```
