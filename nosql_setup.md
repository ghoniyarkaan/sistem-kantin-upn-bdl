# NoSQL Setup — Sistem Pre-order Kantin UPN

> **Database Engineer 2** | Proyek Sistem Pemesanan Kantin UPN  
> Tanggal: 2026-11-30  
> Dokumen ini bersifat **lokal** (tidak dijalankan di Supabase).

---

## Daftar Isi

1. [Redis — Keranjang Belanja & Leaderboard](#1-redis)
2. [MongoDB — Katalog Dinamis](#2-mongodb)
3. [Arsitektur Integrasi](#3-arsitektur-integrasi)

---

## 1. Redis

Redis digunakan untuk dua kebutuhan utama:

| Kegunaan | Struktur Data | Key Pattern |
|---|---|---|
| Keranjang belanja sementara | **Hash** | `cart:{session_id}` |
| Leaderboard menu terlaris | **Sorted Set** | `leaderboard:menu:terlaris` |

### 1.1 Keranjang Belanja — `cart:{session_id}`

**Struktur:** Redis Hash  
**TTL:** 900 detik (15 menit)  
**Alasan Hash:** Tiap field merepresentasikan satu item di keranjang; operasi `HGET`/`HSET` O(1).

#### Konvensi Field

```
cart:{session_id}
  ├── item:{id_produk}:qty        → jumlah item (integer)
  ├── item:{id_produk}:harga      → harga satuan (float, dalam rupiah)
  ├── item:{id_produk}:nama       → nama produk (string)
  ├── item:{id_produk}:stand      → nama stand (string)
  └── meta:total_item             → total item keseluruhan
```

#### Skrip Redis CLI

```bash
# ─────────────────────────────────────────
# TAMBAH ITEM KE KERANJANG
# Session: sess_abc123, Produk: P001 (Nasi Goreng Spesial, Rp15.000)
# ─────────────────────────────────────────
HSET cart:sess_abc123 \
  item:P001:qty   2 \
  item:P001:harga 15000 \
  item:P001:nama  "Nasi Goreng Spesial" \
  item:P001:stand "Warung Pak Budi"

# Tambah item kedua: P002 (Es Jeruk Peras, Rp7.000)
HSET cart:sess_abc123 \
  item:P002:qty   1 \
  item:P002:harga 7000 \
  item:P002:nama  "Es Jeruk Peras" \
  item:P002:stand "Warung Pak Budi"

# Update total item di metadata
HSET cart:sess_abc123 meta:total_item 3

# Set TTL 15 menit (900 detik) — WAJIB setiap kali ada perubahan
EXPIRE cart:sess_abc123 900

# ─────────────────────────────────────────
# LIHAT SELURUH ISI KERANJANG
# ─────────────────────────────────────────
HGETALL cart:sess_abc123
# Output contoh:
# 1) "item:P001:qty"
# 2) "2"
# 3) "item:P001:harga"
# 4) "15000"
# 5) "item:P001:nama"
# 6) "Nasi Goreng Spesial"
# ... dst.

# Ambil qty item tertentu
HGET cart:sess_abc123 item:P001:qty

# Tambah qty (atomic increment)
HINCRBY cart:sess_abc123 item:P001:qty 1

# ─────────────────────────────────────────
# HAPUS SATU ITEM DARI KERANJANG
# ─────────────────────────────────────────
HDEL cart:sess_abc123 \
  item:P002:qty \
  item:P002:harga \
  item:P002:nama \
  item:P002:stand

# ─────────────────────────────────────────
# CEK SISA TTL
# ─────────────────────────────────────────
TTL cart:sess_abc123
# → 743  (sisa detik)

# Refresh TTL (saat ada aktivitas)
EXPIRE cart:sess_abc123 900

# ─────────────────────────────────────────
# CHECKOUT — hapus keranjang setelah berhasil
# ─────────────────────────────────────────
DEL cart:sess_abc123
```

#### Skrip Python (redis-py)

```python
import redis
import json

r = redis.Redis(host='localhost', port=6379, db=0, decode_responses=True)
SESSION_TTL = 900  # 15 menit

def tambah_ke_keranjang(session_id: str, id_produk: str, nama: str,
                        harga: float, stand: str, qty: int = 1):
    key = f"cart:{session_id}"
    r.hset(key, mapping={
        f"item:{id_produk}:qty":   qty,
        f"item:{id_produk}:harga": harga,
        f"item:{id_produk}:nama":  nama,
        f"item:{id_produk}:stand": stand,
    })
    r.expire(key, SESSION_TTL)
    print(f"✅ Produk {nama} (x{qty}) ditambahkan ke keranjang {session_id}")

def lihat_keranjang(session_id: str) -> dict:
    key = f"cart:{session_id}"
    data = r.hgetall(key)
    sisa_ttl = r.ttl(key)
    print(f"🛒 Keranjang {session_id} | TTL sisa: {sisa_ttl}s")
    return data

def checkout(session_id: str):
    r.delete(f"cart:{session_id}")
    print(f"🎉 Checkout selesai, keranjang {session_id} dihapus")

# Contoh pemakaian
tambah_ke_keranjang("sess_abc123", "P001", "Nasi Goreng Spesial", 15000, "Warung Pak Budi", 2)
tambah_ke_keranjang("sess_abc123", "P002", "Es Jeruk Peras",       7000, "Warung Pak Budi", 1)
print(lihat_keranjang("sess_abc123"))
```

---

### 1.2 Leaderboard Menu Terlaris — Sorted Set

**Struktur:** Redis Sorted Set  
**Key:** `leaderboard:menu:terlaris`  
**Score:** Total unit terjual (increment setiap transaksi)

#### Skrip Redis CLI

```bash
# ─────────────────────────────────────────
# INISIALISASI / UPDATE LEADERBOARD
# (dipanggil setelah setiap transaksi berhasil)
# ─────────────────────────────────────────

# Tambah/update penjualan produk (ZINCRBY menambah score)
ZINCRBY leaderboard:menu:terlaris 2  "P001|Nasi Goreng Spesial"
ZINCRBY leaderboard:menu:terlaris 1  "P002|Es Jeruk Peras"
ZINCRBY leaderboard:menu:terlaris 1  "P003|Mie Ayam Original"
ZINCRBY leaderboard:menu:terlaris 2  "P004|Mie Ayam Bakso"
ZINCRBY leaderboard:menu:terlaris 3  "P005|Nasi Rendang"
ZINCRBY leaderboard:menu:terlaris 2  "P006|Nasi Ayam Pop"
ZINCRBY leaderboard:menu:terlaris 5  "P007|Es Teh Manis"
ZINCRBY leaderboard:menu:terlaris 2  "P008|Es Campur"
ZINCRBY leaderboard:menu:terlaris 6  "P009|Paket Hemat Nasi+Lauk"
ZINCRBY leaderboard:menu:terlaris 11 "P010|Gorengan Mix"

# ─────────────────────────────────────────
# BACA TOP-5 MENU TERLARIS (urutan DESC)
# ─────────────────────────────────────────
ZREVRANGE leaderboard:menu:terlaris 0 4 WITHSCORES
# Output contoh:
# 1) "P010|Gorengan Mix"
# 2) "11"
# 3) "P009|Paket Hemat Nasi+Lauk"
# 4) "6"
# 5) "P007|Es Teh Manis"
# 6) "5"
# ... dst.

# ─────────────────────────────────────────
# LIHAT RANK PRODUK TERTENTU
# ─────────────────────────────────────────
ZREVRANK leaderboard:menu:terlaris "P001|Nasi Goreng Spesial"
# → 6 (0-indexed dari paling atas)

# Score produk tertentu
ZSCORE leaderboard:menu:terlaris "P010|Gorengan Mix"
# → 11

# Total produk di leaderboard
ZCARD leaderboard:menu:terlaris
```

#### Skrip Python (redis-py)

```python
LEADERBOARD_KEY = "leaderboard:menu:terlaris"

def catat_penjualan_leaderboard(id_produk: str, nama_produk: str, jumlah: int):
    """Dipanggil setelah checkout berhasil."""
    member = f"{id_produk}|{nama_produk}"
    r.zincrby(LEADERBOARD_KEY, jumlah, member)

def top_menu_terlaris(n: int = 5) -> list[tuple[str, float]]:
    """Kembalikan top-N menu terlaris dengan skor."""
    return r.zrevrange(LEADERBOARD_KEY, 0, n - 1, withscores=True)

# Contoh
catat_penjualan_leaderboard("P010", "Gorengan Mix", 11)
catat_penjualan_leaderboard("P009", "Paket Hemat Nasi+Lauk", 6)
print("Top 5 Terlaris:", top_menu_terlaris(5))
```

---

## 2. MongoDB

MongoDB digunakan untuk menyimpan **katalog dinamis** produk yang memiliki variasi fleksibel (topping, opsi kepedasan, catatan khusus) — cocok untuk skema dokumen yang berubah-ubah antar produk.

### 2.1 Koleksi: `katalog_dinamis`

**Database:** `kantin_upn`  
**Collection:** `katalog_dinamis`

#### Struktur Dokumen

```json
{
  "_id": ObjectId("..."),
  "id_produk": "P001",
  "nama_produk": "Nasi Goreng Spesial",
  "kategori": "Makanan",
  "harga_dasar": 15000,
  "id_stand": 1,
  "nama_stand": "Warung Pak Budi",
  "area_kantin": "Fasilkom",
  "tersedia": true,
  "rating": 4.5,
  "total_ulasan": 120,
  "opsi_kepedasan": [
    { "level": 0, "label": "Tidak Pedas",    "tambahan_harga": 0    },
    { "level": 1, "label": "Pedas Ringan",   "tambahan_harga": 0    },
    { "level": 2, "label": "Pedas Sedang",   "tambahan_harga": 0    },
    { "level": 3, "label": "Pedas Ekstra",   "tambahan_harga": 1000 }
  ],
  "topping": [
    { "id": "TOP01", "nama": "Telur Mata Sapi", "harga": 3000  },
    { "id": "TOP02", "nama": "Bakso Tambahan",  "harga": 5000  },
    { "id": "TOP03", "nama": "Keju",             "harga": 4000  },
    { "id": "TOP04", "nama": "Sosis",            "harga": 4500  }
  ],
  "catatan_per_produk": {
    "alergen": ["gluten", "telur"],
    "catatan_dapur": "Gunakan minyak kanola",
    "waktu_masak_menit": 10
  },
  "meta": {
    "dibuat_pada": ISODate("2026-01-01T00:00:00Z"),
    "diperbarui_pada": ISODate("2026-11-30T10:00:00Z"),
    "versi": 2
  }
}
```

#### Skrip Insert (mongosh)

```javascript
// mongosh — Jalankan di MongoDB Shell
use kantin_upn

db.katalog_dinamis.insertMany([
  {
    id_produk: "P001",
    nama_produk: "Nasi Goreng Spesial",
    kategori: "Makanan",
    harga_dasar: 15000,
    id_stand: 1,
    nama_stand: "Warung Pak Budi",
    area_kantin: "Fasilkom",
    tersedia: true,
    rating: 4.5,
    total_ulasan: 120,
    opsi_kepedasan: [
      { level: 0, label: "Tidak Pedas",  tambahan_harga: 0    },
      { level: 1, label: "Pedas Ringan", tambahan_harga: 0    },
      { level: 2, label: "Pedas Sedang", tambahan_harga: 0    },
      { level: 3, label: "Pedas Ekstra", tambahan_harga: 1000 }
    ],
    topping: [
      { id: "TOP01", nama: "Telur Mata Sapi", harga: 3000 },
      { id: "TOP02", nama: "Bakso Tambahan",  harga: 5000 },
      { id: "TOP03", nama: "Keju",             harga: 4000 }
    ],
    catatan_per_produk: {
      alergen: ["gluten", "telur"],
      catatan_dapur: "Gunakan minyak kanola",
      waktu_masak_menit: 10
    },
    meta: {
      dibuat_pada: new Date("2026-01-01"),
      diperbarui_pada: new Date("2026-11-30"),
      versi: 2
    }
  },
  {
    id_produk: "P003",
    nama_produk: "Mie Ayam Original",
    kategori: "Makanan",
    harga_dasar: 13000,
    id_stand: 2,
    nama_stand: "Mie Ayam Bu Sari",
    area_kantin: "Fasilkom",
    tersedia: true,
    rating: 4.7,
    total_ulasan: 85,
    opsi_kepedasan: [
      { level: 0, label: "Tidak Pedas",  tambahan_harga: 0 },
      { level: 1, label: "Pedas Ringan", tambahan_harga: 0 },
      { level: 2, label: "Pedas Sedang", tambahan_harga: 0 }
    ],
    topping: [
      { id: "TOP05", nama: "Bakso",         harga: 4000 },
      { id: "TOP06", nama: "Pangsit Rebus", harga: 3000 },
      { id: "TOP07", nama: "Ceker",         harga: 5000 },
      { id: "TOP08", nama: "Jamur",         harga: 3500 }
    ],
    catatan_per_produk: {
      alergen: ["gluten", "kedelai"],
      catatan_dapur: "Kuah disajikan terpisah jika diminta",
      waktu_masak_menit: 7
    },
    meta: {
      dibuat_pada: new Date("2026-01-01"),
      diperbarui_pada: new Date("2026-11-15"),
      versi: 1
    }
  },
  {
    id_produk: "P005",
    nama_produk: "Nasi Rendang",
    kategori: "Makanan",
    harga_dasar: 18000,
    id_stand: 3,
    nama_stand: "Nasi Padang Minang",
    area_kantin: "FEB",
    tersedia: true,
    rating: 4.9,
    total_ulasan: 230,
    opsi_kepedasan: [
      { level: 1, label: "Pedas Standar",  tambahan_harga: 0    },
      { level: 2, label: "Sangat Pedas",   tambahan_harga: 0    }
    ],
    topping: [
      { id: "TOP09", nama: "Tambah Lauk Ayam", harga: 7000 },
      { id: "TOP10", nama: "Telur Balado",      harga: 4000 }
    ],
    catatan_per_produk: {
      alergen: ["santan kelapa"],
      catatan_dapur: "Rendang dimasak min. 4 jam",
      waktu_masak_menit: 3
    },
    meta: {
      dibuat_pada: new Date("2026-01-01"),
      diperbarui_pada: new Date("2026-11-20"),
      versi: 1
    }
  },
  {
    id_produk: "P009",
    nama_produk: "Paket Hemat Nasi+Lauk",
    kategori: "Makanan",
    harga_dasar: 20000,
    id_stand: 5,
    nama_stand: "Kantin Pusat Utama",
    area_kantin: "Pusat",
    tersedia: true,
    rating: 4.3,
    total_ulasan: 310,
    opsi_kepedasan: [
      { level: 0, label: "Tidak Pedas",  tambahan_harga: 0 },
      { level: 1, label: "Pedas Ringan", tambahan_harga: 0 },
      { level: 2, label: "Pedas Sedang", tambahan_harga: 0 }
    ],
    topping: [
      { id: "TOP11", nama: "Tambah Nasi",    harga: 3000 },
      { id: "TOP12", nama: "Lauk Tambahan",  harga: 5000 },
      { id: "TOP13", nama: "Kerupuk",        harga: 1000 }
    ],
    catatan_per_produk: {
      alergen: [],
      catatan_dapur: "Lauk acak sesuai ketersediaan",
      waktu_masak_menit: 5
    },
    meta: {
      dibuat_pada: new Date("2026-01-01"),
      diperbarui_pada: new Date("2026-11-28"),
      versi: 3
    }
  }
])
```

---

### 2.2 Aggregation Pipeline

#### Pipeline 1 — Rata-Rata Rating & Jumlah Produk per Kategori

```javascript
db.katalog_dinamis.aggregate([
  {
    $group: {
      _id: "$kategori",
      jumlah_produk:  { $sum: 1 },
      rata_rating:    { $avg: "$rating" },
      total_ulasan:   { $sum: "$total_ulasan" },
      harga_min:      { $min: "$harga_dasar" },
      harga_max:      { $max: "$harga_dasar" }
    }
  },
  { $sort: { rata_rating: -1 } },
  {
    $project: {
      kategori:      "$_id",
      jumlah_produk: 1,
      rata_rating:   { $round: ["$rata_rating", 2] },
      total_ulasan:  1,
      rentang_harga: {
        $concat: [
          { $toString: "$harga_min" }, " - ", { $toString: "$harga_max" }
        ]
      }
    }
  }
])
// Output contoh:
// { kategori: "Makanan", jumlah_produk: 3, rata_rating: 4.6, total_ulasan: 745, rentang_harga: "13000 - 20000" }
```

#### Pipeline 2 — Produk dengan Topping Paling Banyak per Area

```javascript
db.katalog_dinamis.aggregate([
  {
    $project: {
      id_produk: 1,
      nama_produk: 1,
      area_kantin: 1,
      jumlah_topping: { $size: "$topping" }
    }
  },
  {
    $group: {
      _id: "$area_kantin",
      produk_terbanyak_topping: {
        $max: {
          jumlah: "$jumlah_topping",
          nama:   "$nama_produk"
        }
      },
      rata_topping: { $avg: "$jumlah_topping" }
    }
  },
  { $sort: { _id: 1 } }
])
```

#### Pipeline 3 — Daftar Produk yang Memiliki Opsi "Pedas Ekstra" (level ≥ 3)

```javascript
db.katalog_dinamis.aggregate([
  {
    $match: {
      "opsi_kepedasan": {
        $elemMatch: { level: { $gte: 3 } }
      }
    }
  },
  {
    $project: {
      id_produk: 1,
      nama_produk: 1,
      area_kantin: 1,
      harga_dasar: 1,
      opsi_pedas_ekstra: {
        $filter: {
          input: "$opsi_kepedasan",
          as:    "opsi",
          cond:  { $gte: ["$$opsi.level", 3] }
        }
      }
    }
  }
])
```

#### Pipeline 4 — Lookup: Gabungkan Katalog dengan Data Penjualan (simulasi join)

```javascript
// Asumsi ada koleksi 'riwayat_penjualan' dengan field id_produk
db.katalog_dinamis.aggregate([
  {
    $lookup: {
      from:         "riwayat_penjualan",
      localField:   "id_produk",
      foreignField: "id_produk",
      as:           "data_penjualan"
    }
  },
  {
    $addFields: {
      total_terjual: { $sum: "$data_penjualan.jumlah_item" }
    }
  },
  { $sort: { total_terjual: -1 } },
  {
    $project: {
      id_produk: 1, nama_produk: 1, kategori: 1,
      area_kantin: 1, rating: 1, total_terjual: 1
    }
  }
])
```

---

## 3. Arsitektur Integrasi

```
┌──────────────────────────────────────────────────────────────────────┐
│                   Sistem Pre-order Kantin UPN                        │
│                                                                      │
│  ┌─────────────┐    ┌──────────────────────────────────────────────┐ │
│  │  Mobile App │    │               Backend API (Node/FastAPI)     │ │
│  │  (Mahasiswa)│◄──►│                                              │ │
│  └─────────────┘    │  POST /cart/add    → Redis HSET + EXPIRE     │ │
│                     │  GET  /cart        → Redis HGETALL            │ │
│  ┌─────────────┐    │  POST /checkout    → Redis DEL + Supabase    │ │
│  │  Web Kasir  │    │  GET  /leaderboard → Redis ZREVRANGE          │ │
│  │  (Pedagang) │    │  GET  /katalog     → MongoDB find()          │ │
│  └─────────────┘    └──────────────────────────────────────────────┘ │
│                            │              │              │            │
│                     ┌──────▼──────┐ ┌────▼────┐  ┌─────▼─────┐     │
│                     │    Redis    │ │ MongoDB │  │ Supabase  │     │
│                     │  (Cache &   │ │(Katalog │  │(Transaksi │     │
│                     │  Session)   │ │Dinamis) │  │   OLAP)   │     │
│                     └─────────────┘ └─────────┘  └───────────┘     │
└──────────────────────────────────────────────────────────────────────┘
```

### Alur Data

1. **Tambah ke Keranjang** → Redis `HSET cart:{session}` + `EXPIRE 900`
2. **Lihat Menu** → MongoDB `katalog_dinamis.find()` (filter area, kategori, opsi)
3. **Checkout** → Validasi Redis → Insert ke Supabase `fakta_penjualan` → `DEL cart:{session}` → `ZINCRBY leaderboard`
4. **Dashboard Pedagang** → Supabase OLAP queries (ROLLUP/CUBE/RANK)
5. **Leaderboard Real-time** → Redis `ZREVRANGE leaderboard:menu:terlaris 0 9`

### Konfigurasi Produksi (`.env`)

```env
# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=your_redis_password
REDIS_DB=0
CART_TTL_SECONDS=900

# MongoDB
MONGO_URI=mongodb://localhost:27017/
MONGO_DB=kantin_upn
MONGO_COLLECTION_KATALOG=katalog_dinamis

# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

---

> [!NOTE]
> File ini hanya berisi spesifikasi & skrip referensi. Jalankan skrip Redis di instance Redis yang sudah berjalan, dan skrip MongoDB di `mongosh` yang terhubung ke database `kantin_upn`.
