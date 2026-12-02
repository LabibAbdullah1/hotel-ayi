-- ============================================================================
-- PROJECT 2: SISTEM RESERVASI HOTEL (MariaDB / MySQL 8+)
-- FILE: 03_objek.sql (Functions, Triggers, SP, Views, Event, Single User)
-- ============================================================================

USE db_reservasi_hotel;

SET GLOBAL event_scheduler = ON;

DELIMITER $$

-- ============================================================================
-- 1. STORED FUNCTIONS
-- ============================================================================

DROP FUNCTION IF EXISTS fn_get_musim_id$$
CREATE FUNCTION fn_get_musim_id(p_tanggal DATE)
RETURNS INT UNSIGNED
DETERMINISTIC
READS SQL DATA
BEGIN
    DECLARE v_musim_id INT UNSIGNED;
    SELECT id INTO v_musim_id
    FROM musim
    WHERE p_tanggal BETWEEN tanggal_mulai AND tanggal_selesai
    LIMIT 1;
    
    RETURN v_musim_id;
END$$

DROP FUNCTION IF EXISTS fn_hitung_tarif_malam$$
CREATE FUNCTION fn_hitung_tarif_malam(p_tipe_kamar_id INT UNSIGNED, p_tanggal DATE)
RETURNS DECIMAL(12,2)
DETERMINISTIC
READS SQL DATA
BEGIN
    DECLARE v_musim_id INT UNSIGNED;
    DECLARE v_harga DECIMAL(12,2);

    SET v_musim_id = fn_get_musim_id(p_tanggal);

    IF v_musim_id IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Tarif musim belum dikonfigurasi untuk tanggal menginap yang dipilih.';
    END IF;

    SELECT harga_per_malam INTO v_harga
    FROM tarif_musim
    WHERE tipe_kamar_id = p_tipe_kamar_id
      AND musim_id = v_musim_id
    LIMIT 1;

    IF v_harga IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Harga kamar untuk tipe dan musim tersebut belum tersedia.';
    END IF;

    RETURN v_harga;
END$$

-- ============================================================================
-- 2. TRIGGERS
-- ============================================================================

-- Trigger 1: Anti-overlap periode musim (Aturan 3)
DROP TRIGGER IF EXISTS trg_musim_anti_overlap_bi$$
CREATE TRIGGER trg_musim_anti_overlap_bi
BEFORE INSERT ON musim
FOR EACH ROW
BEGIN
    IF EXISTS (
        SELECT 1 FROM musim
        WHERE NEW.tanggal_mulai <= tanggal_selesai
          AND NEW.tanggal_selesai >= tanggal_mulai
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Periode musim tidak boleh tumpang tindih dengan musim yang sudah ada.';
    END IF;
END$$

DROP TRIGGER IF EXISTS trg_musim_anti_overlap_bu$$
CREATE TRIGGER trg_musim_anti_overlap_bu
BEFORE UPDATE ON musim
FOR EACH ROW
BEGIN
    IF EXISTS (
        SELECT 1 FROM musim
        WHERE id <> NEW.id
          AND NEW.tanggal_mulai <= tanggal_selesai
          AND NEW.tanggal_selesai >= tanggal_mulai
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Perubahan periode musim menyebabkan tumpang tindih jadwal musim.';
    END IF;
END$$

-- Trigger 2: Tolak pemesanan kamar berstatus perbaikan (Aturan 4)
DROP TRIGGER IF EXISTS trg_cek_status_kamar_bi$$
CREATE TRIGGER trg_cek_status_kamar_bi
BEFORE INSERT ON reservasi_kamar
FOR EACH ROW
BEGIN
    DECLARE v_status_kamar VARCHAR(20);
    SELECT status_operasional INTO v_status_kamar
    FROM kamar
    WHERE id = NEW.kamar_id;

    IF v_status_kamar = 'perbaikan' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Kamar sedang dalam status perbaikan dan tidak dapat dipesan.';
    END IF;
END$$

-- Trigger 3: Sinkronisasi total_tagihan pada tabel reservasi (Aturan 7)
DROP TRIGGER IF EXISTS trg_sync_tagihan_kamar_ai$$
CREATE TRIGGER trg_sync_tagihan_kamar_ai
AFTER INSERT ON reservasi_kamar
FOR EACH ROW
BEGIN
    UPDATE reservasi
    SET total_tagihan = (
        COALESCE((SELECT SUM(subtotal_kamar) FROM reservasi_kamar WHERE reservasi_id = NEW.reservasi_id), 0) +
        COALESCE((SELECT SUM(subtotal_layanan) FROM reservasi_layanan WHERE reservasi_id = NEW.reservasi_id), 0)
    )
    WHERE id = NEW.reservasi_id;
END$$

DROP TRIGGER IF EXISTS trg_sync_tagihan_kamar_au$$
CREATE TRIGGER trg_sync_tagihan_kamar_au
AFTER UPDATE ON reservasi_kamar
FOR EACH ROW
BEGIN
    UPDATE reservasi
    SET total_tagihan = (
        COALESCE((SELECT SUM(subtotal_kamar) FROM reservasi_kamar WHERE reservasi_id = NEW.reservasi_id), 0) +
        COALESCE((SELECT SUM(subtotal_layanan) FROM reservasi_layanan WHERE reservasi_id = NEW.reservasi_id), 0)
    )
    WHERE id = NEW.reservasi_id;
END$$

DROP TRIGGER IF EXISTS trg_sync_tagihan_layanan_ai$$
CREATE TRIGGER trg_sync_tagihan_layanan_ai
AFTER INSERT ON reservasi_layanan
FOR EACH ROW
BEGIN
    UPDATE reservasi
    SET total_tagihan = (
        COALESCE((SELECT SUM(subtotal_kamar) FROM reservasi_kamar WHERE reservasi_id = NEW.reservasi_id), 0) +
        COALESCE((SELECT SUM(subtotal_layanan) FROM reservasi_layanan WHERE reservasi_id = NEW.reservasi_id), 0)
    )
    WHERE id = NEW.reservasi_id;
END$$

-- Trigger 4: Log aktivitas & pelepasan slot kamar saat status batal/kedaluwarsa
DROP TRIGGER IF EXISTS trg_reservasi_status_au$$
CREATE TRIGGER trg_reservasi_status_au
AFTER UPDATE ON reservasi
FOR EACH ROW
BEGIN
    IF OLD.status <> NEW.status THEN
        INSERT INTO log_aktivitas_reservasi (reservasi_id, actor_user_id, kode_booking, status_lama, status_baru, keterangan, waktu_log)
        VALUES (
            NEW.id,
            @current_actor_id,
            NEW.kode_booking,
            OLD.status,
            NEW.status,
            CONCAT('Status berubah dari ', OLD.status, ' menjadi ', NEW.status,
                   IF(@current_actor_id IS NULL, ' (Otomatis Sistem)', '')),
            NOW()
        );

        IF NEW.status IN ('batal', 'kedaluwarsa') THEN
            UPDATE reservasi_tarif_malam rtm
            JOIN reservasi_kamar rk ON rtm.reservasi_kamar_id = rk.id
            SET rtm.is_aktif = NULL
            WHERE rk.reservasi_id = NEW.id;

            UPDATE pembayaran
            SET status_bayar = 'refund'
            WHERE reservasi_id = NEW.id
              AND status_bayar = 'berhasil';
        END IF;
    END IF;
END$$

-- ============================================================================
-- 3. STORED PROCEDURES (Dengan Pelacakan Actor User ID)
-- ============================================================================

-- SP 1: Buat Reservasi Kamar (Bisa dipanggil Admin, Resepsionis, maupun Tamu)
DROP PROCEDURE IF EXISTS sp_buat_reservasi$$
CREATE PROCEDURE sp_buat_reservasi(
    IN p_actor_user_id BIGINT UNSIGNED,
    IN p_tamu_id INT UNSIGNED,
    IN p_kamar_id INT UNSIGNED,
    IN p_check_in DATE,
    IN p_check_out DATE,
    IN p_catatan TEXT,
    OUT p_reservasi_id BIGINT UNSIGNED,
    OUT p_kode_booking VARCHAR(25)
)
BEGIN
    DECLARE v_tipe_kamar_id INT UNSIGNED;
    DECLARE v_status_kamar VARCHAR(20);
    DECLARE v_rk_id BIGINT UNSIGNED;
    DECLARE v_tgl_iter DATE;
    DECLARE v_musim_id INT UNSIGNED;
    DECLARE v_harga_malam DECIMAL(12,2);
    DECLARE v_subtotal DECIMAL(14,2) DEFAULT 0.00;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        SET @current_actor_id = NULL;
        ROLLBACK;
        RESIGNAL;
    END;

    IF p_check_in < CURDATE() THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Tanggal check-in tidak boleh di masa lalu.';
    END IF;

    IF p_check_out <= p_check_in THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Tanggal check-out harus lebih besar dari tanggal check-in.';
    END IF;

    SET @current_actor_id = p_actor_user_id;

    START TRANSACTION;

    SELECT tipe_kamar_id, status_operasional
    INTO v_tipe_kamar_id, v_status_kamar
    FROM kamar
    WHERE id = p_kamar_id
    FOR UPDATE;

    IF v_tipe_kamar_id IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Kamar tidak ditemukan.';
    END IF;

    IF v_status_kamar IN ('perbaikan', 'kotor') THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Kamar sedang dalam perbaikan atau belum siap huni.';
    END IF;

    REPEAT
        SET p_kode_booking = CONCAT('RSV-', DATE_FORMAT(NOW(), '%Y%m%d'), '-', LPAD(FLOOR(RAND() * 999999), 6, '0'));
    UNTIL NOT EXISTS (SELECT 1 FROM reservasi WHERE kode_booking = p_kode_booking)
    END REPEAT;

    INSERT INTO reservasi (kode_booking, tamu_id, created_by_user_id, status, batas_bayar, total_tagihan, catatan_khusus, created_at)
    VALUES (p_kode_booking, p_tamu_id, p_actor_user_id, 'menunggu_bayar', DATE_ADD(NOW(), INTERVAL 2 HOUR), 0, p_catatan, NOW());

    SET p_reservasi_id = LAST_INSERT_ID();

    INSERT INTO log_aktivitas_reservasi (reservasi_id, actor_user_id, kode_booking, status_lama, status_baru, keterangan, waktu_log)
    VALUES (p_reservasi_id, p_actor_user_id, p_kode_booking, NULL, 'menunggu_bayar', 'Reservasi baru dibuat', NOW());

    INSERT INTO reservasi_kamar (reservasi_id, kamar_id, tanggal_check_in, tanggal_check_out, subtotal_kamar)
    VALUES (p_reservasi_id, p_kamar_id, p_check_in, p_check_out, 0);

    SET v_rk_id = LAST_INSERT_ID();

    SET v_tgl_iter = p_check_in;
    WHILE v_tgl_iter < p_check_out DO
        SET v_musim_id = fn_get_musim_id(v_tgl_iter);
        SET v_harga_malam = fn_hitung_tarif_malam(v_tipe_kamar_id, v_tgl_iter);

        INSERT INTO reservasi_tarif_malam (reservasi_kamar_id, kamar_id, musim_id, tanggal_menginap, harga_malam, is_aktif)
        VALUES (v_rk_id, p_kamar_id, v_musim_id, v_tgl_iter, v_harga_malam, 1);

        SET v_subtotal = v_subtotal + v_harga_malam;
        SET v_tgl_iter = DATE_ADD(v_tgl_iter, INTERVAL 1 DAY);
    END WHILE;

    UPDATE reservasi_kamar
    SET subtotal_kamar = v_subtotal
    WHERE id = v_rk_id;

    COMMIT;
    SET @current_actor_id = NULL;
END$$

-- SP 2: Tambah Layanan Tambahan ke Reservasi
DROP PROCEDURE IF EXISTS sp_tambah_layanan_reservasi$$
CREATE PROCEDURE sp_tambah_layanan_reservasi(
    IN p_reservasi_id BIGINT UNSIGNED,
    IN p_layanan_id INT UNSIGNED,
    IN p_jumlah INT UNSIGNED
)
BEGIN
    DECLARE v_status_rsv VARCHAR(20);
    DECLARE v_harga DECIMAL(12,2);
    DECLARE v_aktif TINYINT(1);

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    SELECT status INTO v_status_rsv FROM reservasi WHERE id = p_reservasi_id FOR UPDATE;
    IF v_status_rsv NOT IN ('menunggu_bayar', 'dikonfirmasi', 'check_in') THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Layanan hanya dapat ditambahkan pada reservasi yang masih aktif.';
    END IF;

    SELECT harga_satuan, is_aktif INTO v_harga, v_aktif
    FROM layanan_tambahan WHERE id = p_layanan_id;

    IF v_harga IS NULL OR v_aktif = 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Layanan tidak ditemukan atau sedang nonaktif.';
    END IF;

    INSERT INTO reservasi_layanan (reservasi_id, layanan_id, jumlah, harga_saat_pesan, subtotal_layanan, waktu_pesan)
    VALUES (p_reservasi_id, p_layanan_id, p_jumlah, v_harga, (v_harga * p_jumlah), NOW());

    COMMIT;
END$$

-- SP 3: Proses Pembayaran Reservasi
DROP PROCEDURE IF EXISTS sp_proses_pembayaran$$
CREATE PROCEDURE sp_proses_pembayaran(
    IN p_actor_user_id BIGINT UNSIGNED,
    IN p_reservasi_id BIGINT UNSIGNED,
    IN p_metode_bayar VARCHAR(20),
    IN p_jumlah_bayar DECIMAL(14,2)
)
BEGIN
    DECLARE v_status VARCHAR(20);
    DECLARE v_batas DATETIME;
    DECLARE v_tagihan DECIMAL(14,2);
    DECLARE v_sudah_bayar DECIMAL(14,2);
    DECLARE v_sisa_tagihan DECIMAL(14,2);
    DECLARE v_kwitansi VARCHAR(30);

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        SET @current_actor_id = NULL;
        ROLLBACK;
        RESIGNAL;
    END;

    SET @current_actor_id = p_actor_user_id;

    START TRANSACTION;

    SELECT status, batas_bayar, total_tagihan
    INTO v_status, v_batas, v_tagihan
    FROM reservasi
    WHERE id = p_reservasi_id
    FOR UPDATE;

    IF v_status IN ('batal', 'kedaluwarsa', 'check_out') THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Reservasi sudah tidak valid untuk menerima pembayaran.';
    END IF;

    IF v_status = 'menunggu_bayar' AND NOW() > v_batas THEN
        UPDATE reservasi SET status = 'kedaluwarsa' WHERE id = p_reservasi_id;
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Batas waktu pembayaran 2 jam telah habis. Reservasi kedaluwarsa.';
    END IF;

    SELECT COALESCE(SUM(jumlah_bayar), 0) INTO v_sudah_bayar
    FROM pembayaran
    WHERE reservasi_id = p_reservasi_id AND status_bayar = 'berhasil';

    SET v_sisa_tagihan = GREATEST(0, v_tagihan - v_sudah_bayar);

    IF v_sisa_tagihan <= 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Tagihan reservasi ini sudah lunas.';
    END IF;

    IF p_jumlah_bayar > v_sisa_tagihan THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Nominal pembayaran melebihi sisa tagihan yang harus dibayar.';
    END IF;

    SET v_kwitansi = CONCAT('KW-', DATE_FORMAT(NOW(), '%Y%m%d%H%i%s'), '-', p_reservasi_id, '-', LPAD(FLOOR(RAND() * 999), 3, '0'));

    INSERT INTO pembayaran (reservasi_id, processed_by_user_id, nomor_kwitansi, metode_bayar, jumlah_bayar, waktu_bayar, status_bayar)
    VALUES (p_reservasi_id, p_actor_user_id, v_kwitansi, p_metode_bayar, p_jumlah_bayar, NOW(), 'berhasil');

    SET v_sudah_bayar = v_sudah_bayar + p_jumlah_bayar;

    IF v_sudah_bayar >= v_tagihan AND v_status = 'menunggu_bayar' THEN
        UPDATE reservasi SET status = 'dikonfirmasi' WHERE id = p_reservasi_id;
    END IF;

    COMMIT;
    SET @current_actor_id = NULL;
END$$

-- SP 4: Ubah Status Operasional Reservasi (Check-in, Check-out, Batal Manual)
DROP PROCEDURE IF EXISTS sp_ubah_status_reservasi$$
CREATE PROCEDURE sp_ubah_status_reservasi(
    IN p_actor_user_id BIGINT UNSIGNED,
    IN p_reservasi_id BIGINT UNSIGNED,
    IN p_status_baru VARCHAR(20)
)
BEGIN
    DECLARE v_status_lama VARCHAR(20);
    DECLARE v_batas DATETIME;
    DECLARE v_tagihan DECIMAL(14,2);
    DECLARE v_sudah_bayar DECIMAL(14,2);

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        SET @current_actor_id = NULL;
        ROLLBACK;
        RESIGNAL;
    END;

    SET @current_actor_id = p_actor_user_id;

    START TRANSACTION;

    SELECT status, batas_bayar, total_tagihan
    INTO v_status_lama, v_batas, v_tagihan
    FROM reservasi
    WHERE id = p_reservasi_id
    FOR UPDATE;

    IF v_status_lama IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Reservasi tidak ditemukan.';
    END IF;

    IF p_status_baru = 'check_in' AND v_status_lama <> 'dikonfirmasi' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Check-in hanya diizinkan untuk reservasi berstatus dikonfirmasi.';
    END IF;

    IF p_status_baru = 'check_out' THEN
        IF v_status_lama <> 'check_in' THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Check-out hanya diizinkan untuk tamu yang sedang check-in.';
        END IF;

        SELECT COALESCE(SUM(jumlah_bayar), 0) INTO v_sudah_bayar
        FROM pembayaran
        WHERE reservasi_id = p_reservasi_id AND status_bayar = 'berhasil';

        IF v_sudah_bayar < v_tagihan THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Check-out ditolak karena masih terdapat sisa tagihan yang belum dilunasi.';
        END IF;
    END IF;

    IF p_status_baru = 'batal' THEN
        IF v_status_lama IN ('check_in', 'check_out', 'kedaluwarsa') THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Reservasi yang sudah check-in/out tidak dapat dibatalkan.';
        END IF;

        IF v_status_lama = 'menunggu_bayar' AND NOW() > v_batas THEN
            UPDATE reservasi SET status = 'kedaluwarsa' WHERE id = p_reservasi_id;
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Batas waktu pembayaran 2 jam telah habis. Status diubah menjadi kedaluwarsa.';
        END IF;
    END IF;

    UPDATE reservasi SET status = p_status_baru WHERE id = p_reservasi_id;

    COMMIT;
    SET @current_actor_id = NULL;
END$$

-- ============================================================================
-- 4. EVENT TERJADWAL
-- ============================================================================
DROP EVENT IF EXISTS ev_batal_reservasi_kedaluwarsa$$
CREATE EVENT ev_batal_reservasi_kedaluwarsa
ON SCHEDULE EVERY 1 MINUTE
STARTS CURRENT_TIMESTAMP
DO
BEGIN
    SET @current_actor_id = NULL;
    UPDATE reservasi
    SET status = 'kedaluwarsa'
    WHERE status = 'menunggu_bayar'
      AND batas_bayar < NOW();
END$$

DELIMITER ;

-- ============================================================================
-- 5. VIEWS (Termasuk Penyamaran Data Sensitif NIK/HP untuk Manager)
-- ============================================================================

CREATE OR REPLACE VIEW v_tamu_masked AS
SELECT
    id,
    user_id,
    CONCAT(LEFT(nik, 4), '********', RIGHT(nik, 4)) AS nik_samaran,
    nama_lengkap,
    CONCAT(LEFT(email, 3), '***@', SUBSTRING_INDEX(email, '@', -1)) AS email_samaran,
    CASE
        WHEN CHAR_LENGTH(no_hp) >= 8 THEN CONCAT(LEFT(no_hp, 4), '****', RIGHT(no_hp, 3))
        ELSE '********'
    END AS no_hp_samaran,
    created_at
FROM tamu;

CREATE OR REPLACE VIEW v_laporan_kpi_bulanan AS
SELECT
    DATE_FORMAT(rtm.tanggal_menginap, '%Y-%m') AS periode_bulan,
    COUNT(rtm.id) AS total_malam_terjual,
    (SELECT COUNT(*) FROM kamar WHERE status_operasional <> 'perbaikan') AS jumlah_kamar_aktif,
    DAY(LAST_DAY(MIN(rtm.tanggal_menginap))) AS jumlah_hari_bulan,
    ROUND(
        (COUNT(rtm.id) / ((SELECT COUNT(*) FROM kamar WHERE status_operasional <> 'perbaikan') * DAY(LAST_DAY(MIN(rtm.tanggal_menginap))))) * 100,
        2
    ) AS occupancy_rate_persen,
    ROUND(SUM(rtm.harga_malam) / COUNT(rtm.id), 2) AS adr,
    ROUND(
        SUM(rtm.harga_malam) / ((SELECT COUNT(*) FROM kamar WHERE status_operasional <> 'perbaikan') * DAY(LAST_DAY(MIN(rtm.tanggal_menginap)))),
        2
    ) AS revpar,
    SUM(rtm.harga_malam) AS total_pendapatan_kamar
FROM reservasi_tarif_malam rtm
WHERE rtm.is_aktif = 1
GROUP BY DATE_FORMAT(rtm.tanggal_menginap, '%Y-%m');

CREATE OR REPLACE VIEW v_pendapatan_layanan_detail AS
SELECT
    kl.id AS kategori_id,
    kl.parent_id,
    kl.nama_kategori,
    lt.id AS layanan_id,
    lt.nama_layanan,
    COALESCE(SUM(rl.jumlah), 0) AS total_qty,
    COALESCE(SUM(rl.subtotal_layanan), 0) AS total_pendapatan
FROM kategori_layanan kl
LEFT JOIN layanan_tambahan lt ON lt.kategori_id = kl.id
LEFT JOIN reservasi_layanan rl ON rl.layanan_id = lt.id
LEFT JOIN reservasi r ON r.id = rl.reservasi_id AND r.status IN ('dikonfirmasi', 'check_in', 'check_out')
GROUP BY kl.id, kl.parent_id, kl.nama_kategori, lt.id, lt.nama_layanan;

CREATE OR REPLACE VIEW v_audit_log_lengkap AS
SELECT
    l.id,
    l.kode_booking,
    l.status_lama,
    l.status_baru,
    l.keterangan,
    COALESCE(u.name, 'SYSTEM EVENT') AS aktor_nama,
    COALESCE(u.role, 'system') AS aktor_role,
    l.waktu_log
FROM log_aktivitas_reservasi l
LEFT JOIN users u ON l.actor_user_id = u.id;

-- ============================================================================
-- 6. MANAJEMEN USER DATABASE (Satu User Aplikasi/Operasional)
-- ============================================================================
DROP USER IF EXISTS 'hotel_user'@'localhost';
DROP USER IF EXISTS 'hotel_user'@'%';

CREATE USER 'hotel_user'@'localhost' IDENTIFIED BY 'HotelApp2026!Secure';
CREATE USER 'hotel_user'@'%' IDENTIFIED BY 'HotelApp2026!Secure';

GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE, SHOW VIEW ON db_reservasi_hotel.* TO 'hotel_user'@'localhost';
GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE, SHOW VIEW ON db_reservasi_hotel.* TO 'hotel_user'@'%';

FLUSH PRIVILEGES;