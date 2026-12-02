# Product Requirements Document (PRD)
## Sistem Informasi Reservasi Hotel (Database-Centric Architecture)

| Metadata | Detail |
| :--- | :--- |
| **Nama Proyek** | Sistem Reservasi Hotel Bintang 3 (`db_reservasi_hotel`) |
| **Mata Kuliah** | Applied Database (Proyek Individu - Nomor Proyek 2) |
| **Stack Teknologi** | MariaDB 10.6+ / MySQL 8+, Laravel 11/12, Tailwind CSS, aaPanel |
| **Koneksi Database** | Single Database User (`hotel_user`) |

---

## 1. Latar Belakang & Tujuan Sistem
Sistem ini dirancang untuk mengelola operasional reservasi kamar hotel bintang 3, penetapan tarif dinamis berbasis musim (*low*, *high*, *peak season*), pemesanan layanan tambahan bertingkat, pembayaran, hingga pelaporan KPI perhotelan.

**Prinsip Arsitektur Utama (Database-First):**
Seluruh validasi aturan bisnis kritikal, pencegahan *race condition* (konkurensi kamar), kalkulasi tarif lintas musim, sinkronisasi total tagihan, pembatalan otomatis pesanan kedaluwarsa, serta pencatatan log audit **wajib dijaga oleh RDBMS MariaDB** (melalui Constraints, Triggers, Stored Procedures, Functions, dan Event Scheduler), bukan dihitung manual di *controller* Laravel.

---

## 2. Aktor & Matriks Hak Akses (4 Peran Aplikasi)

Aplikasi Laravel menerapkan autentikasi berbasis peran (`users.role`) dengan pembagian kewenangan berikut:

| Modul / Fitur | Admin | Resepsionis | Manager | Tamu |
| :--- | :---: | :---: | :---: | :---: |
| **Manajemen User & Role** | CRUD | - | - | - |
| **Master Tipe Kamar & Fasilitas** | CRUD | Read | Read | Read (Katalog) |
| **Master Kamar Fisik & Status Perbaikan** | CRUD | Read | Read | - |
| **Master Musim & Tarif Musim** | CRUD | Read | Read | - |
| **Master Kategori & Layanan Tambahan** | CRUD | Read | Read | Read |
| **Manajemen Profil Tamu** | CRUD | CRUD | Read (Masked) | CRUD (Profil Sendiri) |
| **Buat Reservasi (`sp_buat_reservasi`)** | Ya (Semua Tamu) | Ya (Walk-in/Telp) | - | Ya (Diri Sendiri) |
| **Tambah Layanan (`sp_tambah_layanan_reservasi`)** | Ya | Ya | - | Ya (Milik Sendiri) |
| **Proses Pembayaran (`sp_proses_pembayaran`)** | Ya | Ya | - | Ya (Milik Sendiri) |
| **Check-In / Check-Out / Batal (`sp_ubah_status_reservasi`)** | Ya | Ya | - | Batal (Jika belum bayar) |
| **Laporan KPI (Occupancy, ADR, RevPAR, Ranking)** | Read | - | Read | - |
| **Log Audit Aktivitas (`v_audit_log_lengkap`)** | Read | - | Read | - |

---

## 3. Aturan Bisnis Inti (Enforced by MariaDB)

1. **Anti-Bentrok Kamar & Konkurensi (`AB-01`):**
   * Satu kamar fisik tidak boleh memiliki dua reservasi aktif pada malam yang sama.
   * Tanggal *check-out* tidak dihitung sebagai malam menginap sehingga tamu lain dapat *check-in* di tanggal yang sama.
   * Dijaga melalui `SELECT ... FOR UPDATE` pada tabel `kamar` di dalam `sp_buat_reservasi` serta indeks unik komposit `UNIQUE (kamar_id, tanggal_menginap, is_aktif)` pada tabel `reservasi_tarif_malam`.
2. **Tarif Dinamis Lintas Musim (`AB-02`):**
   * Tarif kamar dihitung per malam menggunakan `fn_hitung_tarif_malam()`. Jika tamu menginap melewati pergantian musim, setiap malam dikalkulasi sesuai tarif musim yang berlaku pada malam tersebut dan dikunci secara historis.
3. **Anti-Tumpang Tindih Periode Musim (`AB-03`):**
   * Tanggal mulai dan selesai antar periode musim tidak boleh saling beririsan. Dijaga oleh trigger `trg_musim_anti_overlap_bi` dan `trg_musim_anti_overlap_bu`.
4. **Blokir Kamar Dalam Perbaikan (`AB-04`):**
   * Kamar dengan `status_operasional = 'perbaikan'` ditolak otomatis oleh trigger `trg_cek_status_kamar_bi`.
5. **Batas Waktu Pembayaran 2 Jam (`AB-05`):**
   * Reservasi berstatus `'menunggu_bayar'` yang melewati `batas_bayar` (2 jam sejak dibuat) otomatis diubah menjadi `'kedaluwarsa'` oleh Event Scheduler `ev_batal_reservasi_kedaluwarsa` setiap 1 menit. Trigger `trg_reservasi_status_au` otomatis mengubah `is_aktif = NULL` pada `reservasi_tarif_malam` sehingga kamar langsung tersedia kembali.
6. **Kategori Layanan Bertingkat (`AB-06`):**
   * Layanan tambahan disusun dalam struktur hierarki *self-referencing* pada `kategori_layanan` (contoh: *Restoran & F&B $\rightarrow$ Makanan $\rightarrow$ Sarapan Pagi*).
7. **Konsistensi Total Tagihan (`AB-07`):**
   * `reservasi.total_tagihan` selalu sinkron dengan $\sum \text{subtotal\_kamar} + \sum \text{subtotal\_layanan}$ melalui trigger `AFTER INSERT/UPDATE` pada `reservasi_kamar` dan `reservasi_layanan`.
8. **Privasi Data Tamu (`AB-08`):**
   * Tampilan laporan/pemantauan untuk Manager wajib menggunakan `VIEW v_tamu_masked` yang menyamarkan NIK, email, dan nomor HP.

---

## 4. Kebutuhan Fungsional Halaman Aplikasi (Laravel)

### A. Modul Autentikasi & Profil
* Halaman Login & Registrasi (Registrasi publik otomatis menetapkan `role = 'tamu'` dan mengarahkan tamu melengkapi profil NIK/No. HP sebelum melakukan booking).
* Middleware `RoleMiddleware` untuk membatasi akses URL sesuai 4 peran.

### B. Modul Dashboard & Laporan (Admin & Manager)
1. **Laporan KPI Bulanan (`v_laporan_kpi_bulanan`):** Menampilkan *Occupancy Rate* (%), *ADR (Average Daily Rate)*, *RevPAR (Revenue Per Available Room)*, dan pendapatan kamar per bulan.
2. **Laporan Pendapatan Layanan per Kategori Induk (Recursive CTE):** Menggulung total pendapatan dari sub-kategori terbawah hingga kategori induk tertinggi.
3. **Laporan Peringkat Tipe Kamar (Window Function `RANK()`):** Mengurutkan tipe kamar berdasarkan total kontribusi pendapatan.
4. **Laporan Pendapatan Kumulatif Tahunan (Window Function `SUM() OVER`):** Menampilkan *running total* pendapatan dari Januari hingga Desember.
5. **Halaman Audit Log (`v_audit_log_lengkap`):** Menampilkan riwayat perubahan status reservasi beserta aktor yang mengeksekusinya (`admin`, `resepsionis`, `tamu`, atau `SYSTEM EVENT`).

### C. Modul Operasional Transaksi (Admin, Resepsionis, Tamu)
1. **Pencarian Ketersediaan & Pemesanan Kamar:** Memilih tanggal *check-in/out*, menampilkan kamar yang tidak berstatus `'perbaikan'` dan tidak terisi pada rentang tanggal tersebut, lalu mengeksekusi `CALL sp_buat_reservasi(...)`.
2. **Detail Reservasi & Layanan Tambahan:** Menampilkan rincian tarif per malam (termasuk informasi musim tiap malam), daftar layanan yang dipesan, dan form pemesanan layanan (`CALL sp_tambah_layanan_reservasi(...)`).
3. **Pembayaran & Kwitansi:** Form pembayaran yang memanggil `CALL sp_proses_pembayaran(...)` dan mencetak bukti pembayaran.
4. **Manajemen Check-In / Check-Out (Admin & Resepsionis):** Tombol aksi yang memanggil `CALL sp_ubah_status_reservasi(...)`.

### D. Modul Master Data (CRUD Khusus Admin, Read-Only untuk Manager)
1. CRUD Tipe Kamar & Fasilitas.
2. CRUD Kamar Fisik & Ubah Status Operasional (`tersedia`, `perbaikan`, `kotor`).
3. CRUD Musim & Tarif Musim (menampilkan pesan error ramah apabila trigger menolak jadwal musim yang bentrok).
4. CRUD Kategori Layanan & Layanan Tambahan.

---

## 5. Kebutuhan Non-Fungsional & Penanganan Error
* **Database Exception Handling:** Setiap pemanggilan `DB::statement('CALL sp_...')` di Laravel wajib dibungkus blok `try { ... } catch (\Illuminate\Database\QueryException $e)` untuk menangkap pesan error `SQLSTATE '45000'` atau *Duplicate Entry* dari MariaDB dan menampilkannya sebagai notifikasi flash error yang rapi kepada pengguna (dilarang menampilkan layar *debug/stack trace* mentah).
* **Larangan Kalkulasi Manual:** Controller Laravel **dilarang keras** menghitung `total_tagihan` atau mengubah status reservasi menggunakan `Model::update()` langsung tanpa melalui Stored Procedure yang telah ditetapkan.