# Sistem Pre-order Kantin UPN — YupienClick

Repositori ini berisi implementasi basis data untuk **Sistem Pemesanan Kantin UPN Pembangunan Nasional** oleh tim Database 1 - Rasya Putra Ramudya & tim Database 2 - M. Ghoniy Arkaan Amanullah.

---

## Struktur File

```
Sistem Pre order kantin/
├── App Backend/                # Aplikasi Frontend/Backend (HTML, CSS, JS)
│   ├── index.html
│   ├── style.css
│   └── app.js
├── schema_oltp.sql             # Skema OLTP PostgreSQL + Object-Relational + 3 Indeks Optimasi (DB 1)
├── acid_transactions.sql       # Skenario Checkout ACID, Auto-Rollback Stok, & EXPLAIN ANALYZE (DB 1)
├── olap_star_schema.sql        # Skema Bintang OLAP + SCD Type 2 + 10 data dummy (DB 2)
├── fragmentasi_horizontal.sql  # Partisi horizontal 3 area kantin (DB 2)
├── olap_queries.sql            # Kueri analitik ROLLUP, CUBE, RANK() (DB 2)
└── nosql_setup.md              # Spesifikasi Redis & MongoDB (lokal)
```

---

## 1. OLAP Star Schema (`olap_star_schema.sql`)

Skema bintang untuk analitik data penjualan kantin:

| Tabel | Jenis | Keterangan |
|---|---|---|
| `dim_waktu` | Dimensi | Hierarki waktu: tanggal → bulan → kuartal → tahun |
| `dim_stand` | Dimensi | Profil stand/lapak pedagang |
| `dim_produk` | Dimensi (SCD Type 2) | Riwayat perubahan harga produk |
| `fakta_penjualan` | Fakta | Transaksi penjualan harian |

**SCD Type 2** pada `dim_produk`: setiap perubahan harga menghasilkan baris baru dengan kolom `tanggal_mulai`, `tanggal_selesai`, `is_current`, dan `versi`.

---

## 2. Fragmentasi Horizontal (`fragmentasi_horizontal.sql`)

Implementasi **PostgreSQL Declarative Partitioning** (LIST partition) berdasarkan `area_kantin`:

- `transaksi_kantin_fasilkom` → area `'Fasilkom'`
- `transaksi_kantin_feb` → area `'FEB'`
- `transaksi_kantin_pusat` → area `'Pusat'`

Manfaat: query per area mendapat **partition pruning** otomatis dari PostgreSQL.

---

## 3. OLAP Queries (`olap_queries.sql`)

| Query | Teknik | Tujuan |
|---|---|---|
| Q1 | `ROLLUP` | Omzet hierarki: Area → Stand → Tanggal |
| Q2 | `CUBE` | Omzet multi-dimensi: Area × Kategori × Bulan |
| Q3 | `RANK()` / `DENSE_RANK()` | Peringkat menu terlaris per area |
| Q4 | `ROLLUP` + Window | Omzet harian + kumulatif |
| Q5 | `RANK()` global | Top-10 menu + % kontribusi omzet |

---

## 4. NoSQL Setup (`nosql_setup.md`)

### Redis
- `cart:{session_id}` — Hash, TTL 15 menit (keranjang belanja)
- `leaderboard:menu:terlaris` — Sorted Set (ranking real-time)

### MongoDB
- Collection `katalog_dinamis` — embedded array opsi kepedasan, topping, catatan per produk
- 4 aggregation pipelines: rating per kategori, topping count, filter pedas ekstra, lookup penjualan

---

## Teknologi

| Layer | Teknologi |
|---|---|
| OLAP / Relasional | Supabase (PostgreSQL 15+) |
| Cache / Session | Redis (Hash + Sorted Set) |
| Katalog Dinamis | MongoDB (Document Store) |
| Version Control | Git + GitHub |

---

## Cara Menjalankan SQL

```bash
# Via Supabase CLI (jika CLI terpasang)
supabase db push

# Via psql langsung
psql $DATABASE_URL -f olap_star_schema.sql
psql $DATABASE_URL -f fragmentasi_horizontal.sql
psql $DATABASE_URL -f olap_queries.sql
```

---

> **Database Engineer 2** — Proyek Sistem Pre-order Kantin UPN  
> Tanggal: 2026-11-30
