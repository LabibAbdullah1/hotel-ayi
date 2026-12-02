-- ============================================================================
-- PROJECT 2: SISTEM RESERVASI HOTEL (Kompatibel MySQL 8+ & MariaDB)
-- FILE: 04_seed_universal.sql (Universal Schema Sync + Clean Reset + 5.000 Seed)
-- ============================================================================

USE db_reservasi_hotel;

-- ============================================================================
-- 0. SINKRONISASI KOLOM RELASI USER (KOMPATIBEL MYSQL 8 & MARIADB)
-- ============================================================================
CREATE TABLE IF NOT EXISTS users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(120) NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin', 'manager', 'resepsionis', 'tamu') NOT NULL DEFAULT 'tamu',
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    remember_token VARCHAR(100) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_users_email UNIQUE (email)
) ENGINE=InnoDB;

DELIMITER $$

DROP PROCEDURE IF EXISTS sp_sync_kolom_universal$$
CREATE PROCEDURE sp_sync_kolom_universal()
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tamu' AND COLUMN_NAME = 'user_id'
    ) THEN
        ALTER TABLE tamu ADD COLUMN user_id INT UNSIGNED NULL AFTER id;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'reservasi' AND COLUMN_NAME = 'dibuat_oleh_user_id'
    ) THEN
        ALTER TABLE reservasi ADD COLUMN dibuat_oleh_user_id INT UNSIGNED NULL AFTER tamu_id;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'pembayaran' AND COLUMN_NAME = 'diproses_oleh_user_id'
    ) THEN
        ALTER TABLE pembayaran ADD COLUMN diproses_oleh_user_id INT UNSIGNED NULL AFTER reservasi_id;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'log_aktivitas_reservasi' AND COLUMN_NAME = 'actor_user_id'
    ) THEN
        ALTER TABLE log_aktivitas_reservasi ADD COLUMN actor_user_id INT UNSIGNED NULL AFTER reservasi_id;
    END IF;
END$$

DELIMITER ;

CALL sp_sync_kolom_universal();
DROP PROCEDURE IF EXISTS sp_sync_kolom_universal;

-- ============================================================================
-- 1. BERSIHKAN SELURUH DATA LAMA & RESET AUTO_INCREMENT KE 1
-- ============================================================================
DELETE FROM log_aktivitas_reservasi;
DELETE FROM pembayaran;
DELETE FROM reservasi_layanan;
DELETE FROM reservasi_tarif_malam;
DELETE FROM reservasi_kamar;
DELETE FROM reservasi;
DELETE FROM tamu;
DELETE FROM layanan_tambahan;

UPDATE kategori_layanan SET parent_id = NULL;
DELETE FROM kategori_layanan;

DELETE FROM tarif_musim;
DELETE FROM musim;
DELETE FROM kamar;
DELETE FROM tipe_kamar_fasilitas;
DELETE FROM fasilitas;
DELETE FROM tipe_kamar;
DELETE FROM users;

ALTER TABLE log_aktivitas_reservasi AUTO_INCREMENT = 1;
ALTER TABLE pembayaran AUTO_INCREMENT = 1;
ALTER TABLE reservasi_layanan AUTO_INCREMENT = 1;
ALTER TABLE reservasi_tarif_malam AUTO_INCREMENT = 1;
ALTER TABLE reservasi_kamar AUTO_INCREMENT = 1;
ALTER TABLE reservasi AUTO_INCREMENT = 1;
ALTER TABLE tamu AUTO_INCREMENT = 1;
ALTER TABLE layanan_tambahan AUTO_INCREMENT = 1;
ALTER TABLE kategori_layanan AUTO_INCREMENT = 1;
ALTER TABLE tarif_musim AUTO_INCREMENT = 1;
ALTER TABLE musim AUTO_INCREMENT = 1;
ALTER TABLE kamar AUTO_INCREMENT = 1;
ALTER TABLE fasilitas AUTO_INCREMENT = 1;
ALTER TABLE tipe_kamar AUTO_INCREMENT = 1;
ALTER TABLE users AUTO_INCREMENT = 1;

-- ============================================================================
-- 2. SEED USERS APLIKASI (Password default bcrypt: 'password')
-- ============================================================================
INSERT INTO users (id, name, email, password, role, is_active) VALUES
(1, 'Administrator Hotel', 'admin@hotel.test', '$2y$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', 1),
(2, 'General Manager', 'manager@hotel.test', '$2y$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'manager', 1),
(3, 'Resepsionis Shift Pagi', 'resepsionis@hotel.test', '$2y$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'resepsionis', 1),
(4, 'Labib Abdullah', 'labib.tamu@hotel.test', '$2y$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'tamu', 1),
(5, 'Ahmad Fauzan', 'ahmad.tamu@hotel.test', '$2y$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'tamu', 1);

-- ============================================================================
-- 3. SEED TIPE KAMAR
-- ============================================================================
INSERT INTO tipe_kamar (id, kode_tipe, nama_tipe, kapasitas_dewasa, kapasitas_anak, luas_m2, deskripsi) VALUES
(1, 'STD', 'Standard Room', 2, 1, 24.00, 'Kamar nyaman dengan ranjang Queen, AC, dan kamar mandi dalam.'),
(2, 'DLX', 'Deluxe Room', 2, 2, 32.00, 'Kamar luas dengan pemandangan kota, sofa santai, dan pembuat kopi.'),
(3, 'EXEC', 'Executive Suite', 3, 2, 48.00, 'Suite mewah dengan ruang tamu terpisah dan akses lounge.'),
(4, 'FAM', 'Family Suite', 4, 2, 60.00, 'Dua kamar tidur terhubung khusus untuk keluarga.');

-- ============================================================================
-- 4. SEED FASILITAS & RELASI TIPE KAMAR
-- ============================================================================
INSERT INTO fasilitas (id, nama_fasilitas, ikon) VALUES
(1, 'Wi-Fi Kecepatan Tinggi', 'wifi'),
(2, 'AC & Pengatur Suhu', 'wind'),
(3, 'Smart TV 43 Inch', 'tv'),
(4, 'Mini Bar & Kulkas', 'coffee'),
(5, 'Bathtub & Air Panas', 'droplet'),
(6, 'Balkon Pribadi', 'sun');

INSERT INTO tipe_kamar_fasilitas (tipe_kamar_id, fasilitas_id) VALUES
(1, 1), (1, 2), (1, 3),
(2, 1), (2, 2), (2, 3), (2, 4),
(3, 1), (3, 2), (3, 3), (3, 4), (3, 5),
(4, 1), (4, 2), (4, 3), (4, 4), (4, 5), (4, 6);

-- ============================================================================
-- 5. SEED KAMAR FISIK (20 Kamar di 4 Lantai)
-- ============================================================================
INSERT INTO kamar (id, tipe_kamar_id, nomor_kamar, lantai, status_operasional, catatan) VALUES
(1, 1, '101', 1, 'tersedia', NULL),
(2, 1, '102', 1, 'tersedia', NULL),
(3, 1, '103', 1, 'tersedia', NULL),
(4, 1, '104', 1, 'tersedia', NULL),
(5, 1, '105', 1, 'perbaikan', 'Perbaikan saluran AC dan pengecatan ulang'),
(6, 2, '201', 2, 'tersedia', NULL),
(7, 2, '202', 2, 'tersedia', NULL),
(8, 2, '203', 2, 'tersedia', NULL),
(9, 2, '204', 2, 'tersedia', NULL),
(10, 2, '205', 2, 'tersedia', NULL),
(11, 3, '301', 3, 'tersedia', NULL),
(12, 3, '302', 3, 'tersedia', NULL),
(13, 3, '303', 3, 'tersedia', NULL),
(14, 3, '304', 3, 'tersedia', NULL),
(15, 3, '305', 3, 'tersedia', NULL),
(16, 4, '401', 4, 'tersedia', NULL),
(17, 4, '402', 4, 'tersedia', NULL),
(18, 4, '403', 4, 'tersedia', NULL),
(19, 4, '404', 4, 'tersedia', NULL),
(20, 4, '405', 4, 'tersedia', NULL);

-- ============================================================================
-- 6. SEED MUSIM (2025 - 2027, tanpa tumpang tindih)
-- ============================================================================
INSERT INTO musim (id, nama_musim, jenis_musim, tanggal_mulai, tanggal_selesai) VALUES
(1, 'Low Season 2025', 'low', '2025-01-01', '2025-12-19'),
(2, 'Peak Season Nataru 2025/2026', 'peak', '2025-12-20', '2026-01-05'),
(3, 'Low Season Awal 2026', 'low', '2026-01-06', '2026-05-31'),
(4, 'High Season Libur Sekolah 2026', 'high', '2026-06-01', '2026-07-31'),
(5, 'Low Season Pertengahan 2026', 'low', '2026-08-01', '2026-12-19'),
(6, 'Peak Season Akhir Tahun 2026', 'peak', '2026-12-20', '2027-01-05'),
(7, 'Reguler 2027', 'low', '2027-01-06', '2027-12-31');

-- ============================================================================
-- 7. SEED TARIF MUSIM
-- ============================================================================
INSERT INTO tarif_musim (tipe_kamar_id, musim_id, harga_per_malam) VALUES
(1, 1, 450000), (1, 2, 700000), (1, 3, 450000), (1, 4, 575000), (1, 5, 450000), (1, 6, 725000), (1, 7, 475000),
(2, 1, 650000), (2, 2, 950000), (2, 3, 650000), (2, 4, 800000), (2, 5, 650000), (2, 6, 980000), (2, 7, 680000),
(3, 1, 1100000), (3, 2, 1550000), (3, 3, 1100000), (3, 4, 1320000), (3, 5, 1100000), (3, 6, 1600000), (3, 7, 1150000),
(4, 1, 1450000), (4, 2, 2000000), (4, 3, 1450000), (4, 4, 1750000), (4, 5, 1450000), (4, 6, 2100000), (4, 7, 1500000);

-- ============================================================================
-- 8. SEED KATEGORI LAYANAN BERTINGKAT (3 Level Hierarki)
-- ============================================================================
INSERT INTO kategori_layanan (id, parent_id, kode_kategori, nama_kategori) VALUES
(1, NULL, 'FNB', 'Restoran & F&B'),
(2, 1, 'FNB-MKN', 'Makanan'),
(3, 2, 'FNB-SRP', 'Sarapan Pagi'),
(4, 2, 'FNB-RMD', 'Room Dining'),
(5, 1, 'FNB-MNM', 'Minuman & Bar'),
(6, NULL, 'SPA', 'Wellness & Spa'),
(7, 6, 'SPA-MSG', 'Pijat Tradisional & Refleksi'),
(8, NULL, 'TRN', 'Transportasi & Laundry'),
(9, 8, 'TRN-APT', 'Antar Jemput Bandara'),
(10, 8, 'TRN-LND', 'Laundry Express');

-- ============================================================================
-- 9. SEED LAYANAN TAMBAHAN
-- ============================================================================
INSERT INTO layanan_tambahan (id, kategori_id, nama_layanan, satuan, harga_satuan, is_aktif) VALUES
(1, 3, 'Breakfast Buffet Dewasa', 'pax', 85000, 1),
(2, 3, 'Breakfast Set Anak', 'pax', 45000, 1),
(3, 4, 'Nasi Goreng Spesial Hotel', 'porsi', 65000, 1),
(4, 5, 'Fresh Tropical Juice', 'gelas', 35000, 1),
(5, 7, 'Full Body Aromatherapy Massage 60 Menit', 'sesi', 250000, 1),
(6, 9, 'Airport Pick-up Sultan Syarif Kasim II', 'perjalanan', 150000, 1),
(7, 10, 'Laundry Kilat 4 Jam (Per Kg)', 'kg', 40000, 1);

-- ============================================================================
-- 10. SEED DATA TAMU
-- ============================================================================
INSERT INTO tamu (id, user_id, nik, nama_lengkap, email, no_hp, alamat) VALUES
(1, 4, '1471011402050001', 'Labib Abdullah', 'labib.tamu@hotel.test', '081275001101', 'Jl. Sudirman No. 12, Pekanbaru'),
(2, 5, '1471022005980002', 'Ahmad Fauzan', 'ahmad.tamu@hotel.test', '081275001102', 'Jl. Harapan Raya No. 45, Pekanbaru'),
(3, NULL, '1471031508950003', 'Siti Nurhaliza', 'siti.nurhaliza@example.com', '081275001103', 'Jl. Soekarno Hatta No. 88, Pekanbaru'),
(4, NULL, '1471040911920004', 'Budi Santoso', 'budi.santoso@example.com', '081275001104', 'Jl. Riau No. 10, Pekanbaru'),
(5, NULL, '1471052503000005', 'Rina Marlina', 'rina.marlina@example.com', '081275001105', 'Jl. Tuanku Tambusai No. 77, Pekanbaru');

-- ============================================================================
-- 11. STORED PROCEDURE GENERATOR 5.000 DATA TRANSAKSI BERSIH
-- ============================================================================
DELIMITER $$

DROP PROCEDURE IF EXISTS sp_generate_dummy_5000$$
CREATE PROCEDURE sp_generate_dummy_5000(IN p_target_baris INT)
BEGIN
    DECLARE v_i INT DEFAULT 1;
    DECLARE v_tamu_id INT UNSIGNED;
    DECLARE v_kamar_id INT UNSIGNED;
    DECLARE v_tipe_id INT UNSIGNED;
    DECLARE v_musim_id INT UNSIGNED;
    DECLARE v_tgl_in DATE;
    DECLARE v_tgl_out DATE;
    DECLARE v_harga DECIMAL(12,2);
    DECLARE v_rsv_id BIGINT UNSIGNED;
    DECLARE v_rk_id BIGINT UNSIGNED;
    DECLARE v_layanan_id INT UNSIGNED;
    DECLARE v_harga_layanan DECIMAL(12,2);
    DECLARE v_qty INT UNSIGNED;
    DECLARE v_kode VARCHAR(25);
    DECLARE v_actor INT UNSIGNED;

    SET autocommit = 0;

    WHILE v_i <= p_target_baris DO
        SET v_kode = CONCAT('SEED-', LPAD(v_i, 6, '0'));
        SET v_tamu_id = (v_i MOD 5) + 1;
        SET v_actor = IF(v_tamu_id = 1, 4, IF(v_tamu_id = 2, 5, 3));

        SET v_kamar_id = ((v_i - 1) MOD 19) + 1;
        IF v_kamar_id >= 5 THEN
            SET v_kamar_id = v_kamar_id + 1;
        END IF;

        SELECT tipe_kamar_id INTO v_tipe_id FROM kamar WHERE id = v_kamar_id;

        SET v_tgl_in = DATE_SUB('2026-11-30', INTERVAL FLOOR((v_i - 1) / 19) DAY);
        SET v_tgl_out = DATE_ADD(v_tgl_in, INTERVAL 1 DAY);

        SET v_musim_id = COALESCE(fn_get_musim_id(v_tgl_in), 3);
        SELECT harga_per_malam INTO v_harga
        FROM tarif_musim WHERE tipe_kamar_id = v_tipe_id AND musim_id = v_musim_id LIMIT 1;

        INSERT INTO reservasi (kode_booking, tamu_id, dibuat_oleh_user_id, status, batas_bayar, total_tagihan, created_at)
        VALUES (v_kode, v_tamu_id, v_actor, 'check_out', DATE_ADD(v_tgl_in, INTERVAL 2 HOUR), v_harga, v_tgl_in);
        SET v_rsv_id = LAST_INSERT_ID();

        INSERT INTO reservasi_kamar (reservasi_id, kamar_id, tanggal_check_in, tanggal_check_out, subtotal_kamar)
        VALUES (v_rsv_id, v_kamar_id, v_tgl_in, v_tgl_out, v_harga);
        SET v_rk_id = LAST_INSERT_ID();

        INSERT INTO reservasi_tarif_malam (reservasi_kamar_id, kamar_id, musim_id, tanggal_menginap, harga_malam, is_aktif)
        VALUES (v_rk_id, v_kamar_id, v_musim_id, v_tgl_in, v_harga, 1);

        SET v_layanan_id = (v_i MOD 7) + 1;
        SET v_qty = (v_i MOD 3) + 1;
        SELECT harga_satuan INTO v_harga_layanan FROM layanan_tambahan WHERE id = v_layanan_id;

        INSERT INTO reservasi_layanan (reservasi_id, layanan_id, jumlah, harga_saat_pesan, subtotal_layanan, waktu_pesan)
        VALUES (v_rsv_id, v_layanan_id, v_qty, v_harga_layanan, v_harga_layanan * v_qty, v_tgl_in);

        INSERT INTO pembayaran (reservasi_id, diproses_oleh_user_id, nomor_kwitansi, metode_bayar, jumlah_bayar, waktu_bayar, status_bayar)
        VALUES (v_rsv_id, 3, CONCAT('KW-SEED-', LPAD(v_i, 6, '0')), 'transfer_bank', v_harga + (v_harga_layanan * v_qty), v_tgl_in, 'berhasil');

        IF (v_i MOD 500) = 0 THEN
            COMMIT;
        END IF;

        SET v_i = v_i + 1;
    END WHILE;

    COMMIT;
    SET autocommit = 1;
END$$

DELIMITER ;

CALL sp_generate_dummy_5000(5000);