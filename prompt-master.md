# PROMPT MASTER: PEMBANGUNAN APLIKASI LARAVEL SISTEM RESERVASI HOTEL

Gunakan prompt di bawah ini secara bertahap atau sekaligus kepada AI Coding Assistant (seperti Cursor, Windsurf, atau Gemini) untuk membangun aplikasi Laravel yang terintegrasi penuh dengan skema database `db_reservasi_hotel` yang sudah dibuat.

---

```text
Bertindaklah sebagai Senior Full-Stack Laravel Developer. Saya sedang membangun proyek **Sistem Reservasi Hotel** berbasis **Laravel 11/12** dengan arsitektur **Database-First (MariaDB)**.

### 1. ATURAN ARSITEKTUR MUTLAK (WAJIB DIPATUHI)
1. **Struktur Database Sudah Final:** Database bernama `db_reservasi_hotel` sudah dibuat melalui file `02_ddl.sql`, `03_objek.sql`, dan `04_seed.sql`. JANGAN membuat ulang skema tabel dengan Laravel Schema Builder (`Schema::create`), karena seluruh Constraint, Trigger, Stored Procedure, Function, Event, View, dan Partition sudah ada di database.
2. **Koneksi Database:** Gunakan 1 user database di file `.env`:
   - `DB_CONNECTION=mysql`
   - `DB_DATABASE=db_reservasi_hotel`
   - `DB_USERNAME=hotel_user`
   - `DB_PASSWORD=HotelApp2026!Secure`
3. **Dilarang Menghitung Logika Bisnis di Controller:**
   - Pembuatan reservasi WAJIB memanggil `CALL sp_buat_reservasi(?, ?, ?, ?, ?, ?, @rsv_id, @kode)`.
   - Penambahan layanan tambahan WAJIB memanggil `CALL sp_tambah_layanan_reservasi(?, ?, ?)`.
   - Proses pembayaran WAJIB memanggil `CALL sp_proses_pembayaran(?, ?, ?, ?)`.
   - Perubahan status (check_in, check_out, batal) WAJIB memanggil `CALL sp_ubah_status_reservasi(?, ?, ?)`.
   - JANGAN PERNAH menghitung atau meng-update `total_tagihan` maupun tabel `reservasi_tarif_malam` langsung dari Eloquent! Biarkan Trigger dan Stored Procedure MariaDB yang menanganinya.
4. **Penanganan Error Database (`SQLSTATE 45000`):**
   - Bungkus setiap pemanggilan `DB::statement('CALL ...')` dengan `try ... catch (\Illuminate\Database\QueryException $e)`.
   - Ekstrak pesan error bersih dari MariaDB (misal: pesan penolakan kamar perbaikan, periode musim bentrok, batas bayar 2 jam habis, atau duplicate entry saat race condition) dan kembalikan sebagai `back()->with('error', $cleanMessage)` agar tampil rapi sebagai alert di UI.

### 2. STRUKTUR TABEL & OBJECT DATABASE YANG TERSEDIA
- **Tabel:** `users` (role: `admin`, `manager`, `resepsionis`, `tamu`), `tipe_kamar`, `fasilitas`, `tipe_kamar_fasilitas`, `kamar`, `musim`, `tarif_musim`, `kategori_layanan` (self-referencing `parent_id`), `layanan_tambahan`, `tamu` (`user_id` nullable), `reservasi`, `reservasi_kamar`, `reservasi_tarif_malam`, `reservasi_layanan`, `pembayaran`, `log_aktivitas_reservasi` (partitioned).
- **Views:** `v_tamu_masked`, `v_laporan_kpi_bulanan`, `v_pendapatan_layanan_detail`, `v_audit_log_lengkap`.

### 3. SISTEM 4 PERAN PENGGUNA (ROLE-BASED ACCESS CONTROL)
Buatkan sistem autentikasi (Login, Register khusus Tamu, Logout) beserta `RoleMiddleware` untuk 4 peran berikut (akun seed sudah ada di tabel `users` dengan password `password`):
1. **`admin`** (`admin@hotel.test`):
   - Akses penuh CRUD ke seluruh Data Master: Tipe Kamar & Fasilitas, Kamar Fisik (termasuk ubah status `tersedia`/`perbaikan`/`kotor`), Periode Musim, Tarif Musim, Kategori Layanan, Layanan Tambahan, serta Manajemen User.
   - Dapat melakukan seluruh operasional reservasi & melihat laporan.
2. **`resepsionis`** (`resepsionis@hotel.test`):
   - Mengelola data profil tamu (termasuk mendaftarkan tamu walk-in baru dengan `user_id = NULL`).
   - Membuat reservasi untuk tamu, menambahkan layanan tambahan, memproses pembayaran, dan mengeksekusi tombol Check-In, Check-Out, serta Pembatalan.
3. **`manager`** (`manager@hotel.test`):
   - Akses **READ-ONLY** (tidak boleh ada tombol tambah/edit/hapus).
   - Melihat Dashboard Laporan Lengkap:
     a) KPI Bulanan dari `v_laporan_kpi_bulanan` (Occupancy Rate, ADR, RevPAR).
     b) Laporan Pendapatan Layanan per Kategori Induk menggunakan **Recursive CTE** pada `kategori_layanan`.
     c) Laporan Peringkat Tipe Kamar per Pendapatan menggunakan **Window Function `RANK() OVER`**.
     d) Laporan Pendapatan Kumulatif Tahunan menggunakan **Window Function `SUM() OVER`**.
   - Melihat daftar tamu menggunakan `v_tamu_masked` (NIK & No. HP tersamar).
   - Melihat halaman Audit Log dari `v_audit_log_lengkap` dengan pagination dan filter status/tanggal.
4. **`tamu`** (`tamu@hotel.test`):
   - Setelah login/register, jika belum memiliki data di tabel `tamu`, wajib melengkapi profil (NIK 16 digit, No. HP, Alamat).
   - Dapat mencari kamar yang tersedia berdasarkan tanggal check-in dan check-out, melakukan booking mandiri (`sp_buat_reservasi`), memesan layanan tambahan pada reservasinya sendiri, melihat countdown batas bayar 2 jam, dan melakukan pembayaran mandiri (`sp_proses_pembayaran`).

### 4. INSTRUKSI PENGERJAAN BERTAHAP
Mulailah dengan membuatkan:
1. Konfigurasi `.env` dan seluruh **Model Eloquent** lengkap dengan relasi (`belongsTo`, `hasMany`, `belongsToMany`) serta `$timestamps = false` untuk tabel yang tidak memiliki `created_at`/`updated_at`.
2. `RoleMiddleware` dan rute lengkap di `routes/web.php` yang terkelompok rapi berdasarkan peran.
3. `ReservasiService` (Service Class khusus yang membungkus seluruh pemanggilan Stored Procedure dan parsing error `SQLSTATE 45000`).
4. Controller dan tampilan Blade modern menggunakan **Tailwind CSS** (layout sidebar responsif dengan menu dinamis sesuai peran user yang login, alert notifikasi sukses/error yang jelas, dan tabel dengan pagination).
```