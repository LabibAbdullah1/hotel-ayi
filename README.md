# Hotel Ayi - Sistem Informasi Reservasi Hotel

Sistem informasi reservasi dan operasional hotel bintang 3 berbasis **Database-First Architecture** (`db_reservasi_hotel`) menggunakan **Laravel**, **MariaDB / MySQL**, **Inertia.js**, **React**, **TypeScript**, dan **Tailwind CSS**.

Seluruh aturan bisnis kritikal seperti pencegahan bentrok kamar (*race condition*), kalkulasi tarif dinamis lintas musim, sinkronisasi total tagihan, validasi pembayaran, pembatalan otomatis pesanan kedaluwarsa, serta log audit dikelola langsung oleh RDBMS melalui Constraints, Triggers, Stored Procedures, Functions, Views, dan Event Scheduler.

---

## Stack Teknologi

- **Backend:** PHP 8.4, Laravel 13, Inertia Laravel
- **Database:** MariaDB 10.6+ / MySQL 8+ (`db_reservasi_hotel`, user operasional `hotel_user`)
- **Frontend:** React 19, TypeScript, `@inertiajs/react`, Tailwind CSS v4, Lucide React, SweetAlert2
- **Build & Tooling:** Vite 8, Laravel Pint, PHPUnit 12

---

## Arsitektur Database (`database/sql/`)

Skema database dikelola melalui tiga file SQL utama tanpa menggunakan migrasi Schema Builder Laravel:

1. `database/sql/ddl.sql`: 16 tabel relasional 3NF, constraint `CHECK` & `UNIQUE`, indeks strategis, serta partisi rentang tahun pada `log_aktivitas_reservasi`.
2. `database/sql/object.sql`:
   - **Stored Functions:** `fn_get_musim_id()`, `fn_hitung_tarif_malam()`
   - **Triggers:** `trg_musim_anti_overlap_bi`, `trg_musim_anti_overlap_bu`, `trg_cek_status_kamar_bi`, `trg_sync_tagihan_kamar_ai`, `trg_sync_tagihan_kamar_au`, `trg_sync_tagihan_layanan_ai`, `trg_reservasi_status_au`
   - **Stored Procedures:**
     - `sp_buat_reservasi`: Mengunci baris kamar (`FOR UPDATE`), memvalidasi tanggal check-in dan status kamar (`tersedia`), serta menyimpan rincian tarif per malam pada `reservasi_tarif_malam`.
     - `sp_tambah_layanan_reservasi`: Menambahkan layanan tambahan pada reservasi aktif dan memicu sinkronisasi `total_tagihan`.
     - `sp_proses_pembayaran`: Memvalidasi batas waktu 2 jam, menolak pembayaran setelah lunas atau melebihi sisa tagihan (*overpayment*), dan otomatis mengubah status ke `dikonfirmasi` saat lunas.
     - `sp_ubah_status_reservasi`: Mengatur transisi `check_in`, `check_out` (wajib lunas), dan `batal` (termasuk pelepasan slot kamar serta penandaan `refund` oleh trigger).
   - **Event Scheduler:** `ev_batal_reservasi_kedaluwarsa` berjalan setiap 1 menit untuk mengubah reservasi `menunggu_bayar` yang melewati `batas_bayar` menjadi `kedaluwarsa`.
   - **Views:** `v_tamu_masked`, `v_laporan_kpi_bulanan`, `v_pendapatan_layanan_detail`, `v_audit_log_lengkap`.
3. `database/sql/seed.sql`: Data awal tipe kamar, fasilitas, 20 kamar fisik, periode musim, tarif musim, kategori layanan bertingkat, layanan tambahan, tamu, pengguna aplikasi, dan generator 5.000 data transaksi.

---

## Peran Pengguna & Akun Seed

Semua akun seed menggunakan kata sandi default: `password`.

| Peran | Email Seed | Hak Akses Utama |
| :--- | :--- | :--- |
| **Admin** | `admin@hotel.test` | CRUD seluruh Data Master (Tipe Kamar, Fasilitas, Kamar Fisik, Musim & Tarif, Kategori & Layanan, Pengguna), operasional reservasi penuh, laporan KPI, dan audit log |
| **Manager** | `manager@hotel.test` | Akses **Read-Only**: Dashboard KPI & ketersediaan kamar real-time, laporan Recursive CTE & Window Function, Audit Log, serta daftar tamu tersamar (`v_tamu_masked`) |
| **Resepsionis** | `resepsionis@hotel.test` | Manajemen profil tamu (termasuk tamu walk-in), pencarian kamar & pembuatan reservasi, tambah layanan, proses pembayaran, check-in, check-out, dan pembatalan |
| **Tamu** | `labib.tamu@hotel.test` / `ahmad.tamu@hotel.test` | Melengkapi profil tamu (NIK 16 digit, HP, alamat), mencari ketersediaan kamar, booking mandiri, menambah layanan, memantau countdown 2 jam, dan membayar reservasi sendiri |

---

## Fitur Aplikasi

### Halaman Publik & Tamu
- **Katalog Publik (`/`):** Menampilkan tarif musim berlaku saat ini, katalog tipe kamar, galeri fasilitas hotel (`public/img/`), layanan tambahan per kategori induk, dan kalender musim.
- **Pencarian Ketersediaan Kamar (`/ketersediaan` & `/cari-kamar`):** Mengelompokkan ketersediaan per tipe kamar lengkap dengan jumlah kamar siap huni dan rincian tarif dinamis per malam.
- **Alokasi Nomor Kamar Otomatis (Round-Robin):** `ReservasiService::pilihKamarBerikutnya()` mengalokasikan kamar tersedia berikutnya secara berurutan per tipe kamar tanpa mereset ke nomor kamar pertama, dengan retry otomatis jika terjadi konkurensi.

### Operasional Transaksi (`/reservasi`)
- Rincian tarif musim per malam dan countdown batas pembayaran 2 jam.
- Penambahan layanan tambahan (`sp_tambah_layanan_reservasi`).
- Pembayaran multi-metode (`tunai`, `transfer_bank`, `qris`, `kartu_kredit`) dengan validasi sisa tagihan dan cetak kwitansi (`/reservasi/{id}/kwitansi`).
- Notifikasi popup global berbasis **SweetAlert2** (`FlashAlert.tsx`) untuk setiap aksi sukses, peringatan, maupun error `SQLSTATE 45000`.

### Analitik & Laporan (`/laporan/kpi`, `/laporan/audit-log`)
- **Ketersediaan Kamar Hari Ini:** Ringkasan real-time jumlah kamar `tersedia`, `terisi`, `kotor`, dan `perbaikan` per tipe kamar yang sinkron dengan `reservasi_tarif_malam`.
- **KPI Bulanan:** Occupancy Rate (%), ADR, RevPAR, dan grafik pendapatan kamar bulanan dari `v_laporan_kpi_bulanan`.
- **Pendapatan Layanan per Kategori Induk:** Menggunakan **Recursive CTE** pada `kategori_layanan`.
- **Peringkat Tipe Kamar & Kumulatif Tahunan:** Menggunakan Window Function `RANK() OVER` dan `SUM() OVER`.
- **Audit Log:** Menampilkan riwayat perubahan status beserta aktor (`admin`, `resepsionis`, `tamu`, atau `SYSTEM EVENT`) dengan filter status, tanggal, dan pencarian.

---

## Instalasi & Menjalankan Lokal

### 1. Prasyarat
- PHP >= 8.3 (disertai ekstensi `pdo_mysql`, `mbstring`, `openssl`)
- Composer
- Node.js & npm
- MariaDB >= 10.6 atau MySQL >= 8.0

### 2. Setup Database
Impor ketiga file SQL secara berurutan ke MariaDB / MySQL:

```sh
mysql -u root < database/sql/ddl.sql
mysql -u root < database/sql/object.sql
mysql -u root < database/sql/seed.sql
```

Pastikan Event Scheduler aktif di server database:

```sql
SET GLOBAL event_scheduler = ON;
```

### 3. Setup Aplikasi Laravel & Frontend

```sh
composer install
cp .env.example .env
php artisan key:generate
npm install
npm run build
```

Pastikan konfigurasi database di `.env` sesuai:

```dotenv
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=db_reservasi_hotel
DB_USERNAME=hotel_user
DB_PASSWORD=HotelApp2026!Secure

SESSION_DRIVER=file
CACHE_STORE=file
```

Jalankan server pengembangan:

```sh
php artisan serve
```

Untuk pengembangan frontend dengan hot-reload:

```sh
npm run dev
```

---

## Pengujian & Pemeriksaan Kualitas

```sh
# Jalankan pengujian fitur PHPUnit (termasuk Stored Procedure, Trigger, dan RoleMiddleware)
php artisan test tests/Feature/HotelReservasiTest.php

# Pemeriksaan tipe TypeScript dan build produksi Vite
npx tsc --noEmit
npm run build

# Format kode PHP sesuai standar Laravel Pint
vendor/bin/pint --dirty --format agent
```
