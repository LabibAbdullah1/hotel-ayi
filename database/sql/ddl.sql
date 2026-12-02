-- ============================================================================
-- PROJECT 2: SISTEM RESERVASI HOTEL (MariaDB / MySQL 8+)
-- FILE: 02_ddl.sql (Database, 15 Tabel 3NF + Users 4 Role, Constraints, Indexes, Partisi)
-- ============================================================================

DROP DATABASE IF EXISTS db_reservasi_hotel;
CREATE DATABASE db_reservasi_hotel CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE db_reservasi_hotel;

-- 1. Tabel Users (Autentikasi & Otorisasi 4 Peran: admin, manager, resepsionis, tamu)
CREATE TABLE users (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(120) NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin', 'manager', 'resepsionis', 'tamu') NOT NULL DEFAULT 'tamu',
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    remember_token VARCHAR(100) NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_users_email UNIQUE (email)
) ENGINE=InnoDB;

-- 2. Tabel Master Tipe Kamar
CREATE TABLE tipe_kamar (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    kode_tipe VARCHAR(20) NOT NULL,
    nama_tipe VARCHAR(100) NOT NULL,
    kapasitas_dewasa TINYINT UNSIGNED NOT NULL DEFAULT 2,
    kapasitas_anak TINYINT UNSIGNED NOT NULL DEFAULT 1,
    luas_m2 DECIMAL(5,2) NOT NULL,
    deskripsi TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_tipe_kamar_kode UNIQUE (kode_tipe),
    CONSTRAINT ck_tipe_kamar_kapasitas CHECK (kapasitas_dewasa >= 1 AND kapasitas_anak >= 0),
    CONSTRAINT ck_tipe_kamar_luas CHECK (luas_m2 > 0)
) ENGINE=InnoDB;

-- 3. Tabel Master Fasilitas
CREATE TABLE fasilitas (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nama_fasilitas VARCHAR(100) NOT NULL,
    ikon VARCHAR(50) NULL,
    CONSTRAINT uq_fasilitas_nama UNIQUE (nama_fasilitas)
) ENGINE=InnoDB;

-- 4. Tabel Pivot Tipe Kamar & Fasilitas (3NF Many-to-Many)
CREATE TABLE tipe_kamar_fasilitas (
    tipe_kamar_id INT UNSIGNED NOT NULL,
    fasilitas_id INT UNSIGNED NOT NULL,
    PRIMARY KEY (tipe_kamar_id, fasilitas_id),
    CONSTRAINT fk_tkf_tipe_kamar FOREIGN KEY (tipe_kamar_id)
        REFERENCES tipe_kamar(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_tkf_fasilitas FOREIGN KEY (fasilitas_id)
        REFERENCES fasilitas(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 5. Tabel Master Kamar Fisik
CREATE TABLE kamar (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    tipe_kamar_id INT UNSIGNED NOT NULL,
    nomor_kamar VARCHAR(10) NOT NULL,
    lantai TINYINT UNSIGNED NOT NULL,
    status_operasional ENUM('tersedia', 'perbaikan', 'kotor') NOT NULL DEFAULT 'tersedia',
    catatan TEXT NULL,
    CONSTRAINT uq_kamar_nomor UNIQUE (nomor_kamar),
    CONSTRAINT ck_kamar_lantai CHECK (lantai >= 1),
    CONSTRAINT fk_kamar_tipe FOREIGN KEY (tipe_kamar_id)
        REFERENCES tipe_kamar(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 6. Tabel Master Musim (Low / High / Peak Season)
CREATE TABLE musim (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nama_musim VARCHAR(100) NOT NULL,
    jenis_musim ENUM('low', 'high', 'peak') NOT NULL DEFAULT 'low',
    tanggal_mulai DATE NOT NULL,
    tanggal_selesai DATE NOT NULL,
    CONSTRAINT ck_musim_tanggal CHECK (tanggal_selesai >= tanggal_mulai)
) ENGINE=InnoDB;

-- 7. Tabel Tarif Kamar per Musim
CREATE TABLE tarif_musim (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    tipe_kamar_id INT UNSIGNED NOT NULL,
    musim_id INT UNSIGNED NOT NULL,
    harga_per_malam DECIMAL(12,2) NOT NULL,
    CONSTRAINT uq_tarif_tipe_musim UNIQUE (tipe_kamar_id, musim_id),
    CONSTRAINT ck_tarif_harga CHECK (harga_per_malam > 0),
    CONSTRAINT fk_tarif_tipe FOREIGN KEY (tipe_kamar_id)
        REFERENCES tipe_kamar(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_tarif_musim FOREIGN KEY (musim_id)
        REFERENCES musim(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 8. Tabel Kategori Layanan Tambahan (Data Bertingkat / Self-Referencing)
CREATE TABLE kategori_layanan (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    parent_id INT UNSIGNED NULL,
    kode_kategori VARCHAR(20) NOT NULL,
    nama_kategori VARCHAR(100) NOT NULL,
    CONSTRAINT uq_kategori_kode UNIQUE (kode_kategori),
    CONSTRAINT fk_kategori_parent FOREIGN KEY (parent_id)
        REFERENCES kategori_layanan(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 9. Tabel Master Layanan Tambahan
CREATE TABLE layanan_tambahan (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    kategori_id INT UNSIGNED NOT NULL,
    nama_layanan VARCHAR(120) NOT NULL,
    satuan VARCHAR(30) NOT NULL DEFAULT 'porsi',
    harga_satuan DECIMAL(12,2) NOT NULL,
    is_aktif TINYINT(1) NOT NULL DEFAULT 1,
    CONSTRAINT ck_layanan_harga CHECK (harga_satuan >= 0),
    CONSTRAINT fk_layanan_kategori FOREIGN KEY (kategori_id)
        REFERENCES kategori_layanan(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 10. Tabel Master Tamu (user_id NULLABLE agar mendukung tamu walk-in maupun akun mandiri)
CREATE TABLE tamu (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NULL,
    nik VARCHAR(16) NOT NULL,
    nama_lengkap VARCHAR(120) NOT NULL,
    email VARCHAR(120) NOT NULL,
    no_hp VARCHAR(20) NOT NULL,
    alamat TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_tamu_user UNIQUE (user_id),
    CONSTRAINT uq_tamu_nik UNIQUE (nik),
    CONSTRAINT uq_tamu_email UNIQUE (email),
    CONSTRAINT ck_tamu_nik_len CHECK (CHAR_LENGTH(nik) = 16),
    CONSTRAINT fk_tamu_user FOREIGN KEY (user_id)
        REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 11. Tabel Transaksi Reservasi (Header)
CREATE TABLE reservasi (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    kode_booking VARCHAR(25) NOT NULL,
    tamu_id INT UNSIGNED NOT NULL,
    created_by_user_id BIGINT UNSIGNED NULL,
    status ENUM('menunggu_bayar', 'dikonfirmasi', 'check_in', 'check_out', 'batal', 'kedaluwarsa')
        NOT NULL DEFAULT 'menunggu_bayar',
    batas_bayar DATETIME NOT NULL,
    total_tagihan DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    catatan_khusus TEXT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_reservasi_kode UNIQUE (kode_booking),
    CONSTRAINT ck_reservasi_total CHECK (total_tagihan >= 0),
    CONSTRAINT fk_reservasi_tamu FOREIGN KEY (tamu_id)
        REFERENCES tamu(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_reservasi_creator FOREIGN KEY (created_by_user_id)
        REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 12. Tabel Detail Reservasi Kamar
CREATE TABLE reservasi_kamar (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    reservasi_id BIGINT UNSIGNED NOT NULL,
    kamar_id INT UNSIGNED NOT NULL,
    tanggal_check_in DATE NOT NULL,
    tanggal_check_out DATE NOT NULL,
    subtotal_kamar DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    CONSTRAINT ck_rk_tanggal CHECK (tanggal_check_out > tanggal_check_in),
    CONSTRAINT ck_rk_subtotal CHECK (subtotal_kamar >= 0),
    CONSTRAINT fk_rk_reservasi FOREIGN KEY (reservasi_id)
        REFERENCES reservasi(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_rk_kamar FOREIGN KEY (kamar_id)
        REFERENCES kamar(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 13. Tabel Rincian Tarif Per Malam (Kunci Anti-Bentrok & Harga Historis)
CREATE TABLE reservasi_tarif_malam (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    reservasi_kamar_id BIGINT UNSIGNED NOT NULL,
    kamar_id INT UNSIGNED NOT NULL,
    musim_id INT UNSIGNED NOT NULL,
    tanggal_menginap DATE NOT NULL,
    harga_malam DECIMAL(12,2) NOT NULL,
    is_aktif TINYINT(1) NULL DEFAULT 1,
    CONSTRAINT uq_anti_bentrok_malam UNIQUE (kamar_id, tanggal_menginap, is_aktif),
    CONSTRAINT ck_rtm_harga CHECK (harga_malam > 0),
    CONSTRAINT fk_rtm_rk FOREIGN KEY (reservasi_kamar_id)
        REFERENCES reservasi_kamar(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_rtm_kamar FOREIGN KEY (kamar_id)
        REFERENCES kamar(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_rtm_musim FOREIGN KEY (musim_id)
        REFERENCES musim(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 14. Tabel Detail Layanan Tambahan per Reservasi
CREATE TABLE reservasi_layanan (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    reservasi_id BIGINT UNSIGNED NOT NULL,
    layanan_id INT UNSIGNED NOT NULL,
    jumlah INT UNSIGNED NOT NULL DEFAULT 1,
    harga_saat_pesan DECIMAL(12,2) NOT NULL,
    subtotal_layanan DECIMAL(14,2) NOT NULL,
    waktu_pesan DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_rl_jumlah CHECK (jumlah >= 1),
    CONSTRAINT ck_rl_subtotal CHECK (subtotal_layanan >= 0),
    CONSTRAINT fk_rl_reservasi FOREIGN KEY (reservasi_id)
        REFERENCES reservasi(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_rl_layanan FOREIGN KEY (layanan_id)
        REFERENCES layanan_tambahan(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 15. Tabel Pembayaran Reservasi
CREATE TABLE pembayaran (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    reservasi_id BIGINT UNSIGNED NOT NULL,
    processed_by_user_id BIGINT UNSIGNED NULL,
    nomor_kwitansi VARCHAR(30) NOT NULL,
    metode_bayar ENUM('tunai', 'transfer_bank', 'qris', 'kartu_kredit') NOT NULL,
    jumlah_bayar DECIMAL(14,2) NOT NULL,
    waktu_bayar DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status_bayar ENUM('berhasil', 'gagal', 'refund') NOT NULL DEFAULT 'berhasil',
    CONSTRAINT uq_pembayaran_kwitansi UNIQUE (nomor_kwitansi),
    CONSTRAINT ck_pembayaran_jumlah CHECK (jumlah_bayar > 0),
    CONSTRAINT fk_pembayaran_reservasi FOREIGN KEY (reservasi_id)
        REFERENCES reservasi(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_pembayaran_actor FOREIGN KEY (processed_by_user_id)
        REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 16. Tabel Log Audit Aktivitas Reservasi (Desain Fisik: PARTITION BY RANGE)
CREATE TABLE log_aktivitas_reservasi (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    reservasi_id BIGINT UNSIGNED NOT NULL,
    actor_user_id BIGINT UNSIGNED NULL,
    kode_booking VARCHAR(25) NOT NULL,
    status_lama VARCHAR(30) NULL,
    status_baru VARCHAR(30) NOT NULL,
    keterangan VARCHAR(255) NOT NULL,
    waktu_log DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id, waktu_log)
) ENGINE=InnoDB
PARTITION BY RANGE (YEAR(waktu_log)) (
    PARTITION p_2025 VALUES LESS THAN (2026),
    PARTITION p_2026 VALUES LESS THAN (2027),
    PARTITION p_2027 VALUES LESS THAN (2028),
    PARTITION p_future VALUES LESS THAN MAXVALUE
);

-- ============================================================================
-- INDEXING STRATEGIS (Untuk Optimasi Laporan & Query)
-- ============================================================================
CREATE INDEX idx_tarif_malam_tanggal ON reservasi_tarif_malam (tanggal_menginap, is_aktif);
CREATE INDEX idx_reservasi_status_batas ON reservasi (status, batas_bayar);
CREATE INDEX idx_layanan_waktu_kategori ON reservasi_layanan (waktu_pesan, layanan_id);
CREATE INDEX idx_musim_rentang ON musim (tanggal_mulai, tanggal_selesai);