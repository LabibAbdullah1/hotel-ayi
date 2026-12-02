<?php

namespace App\Services;

use App\Models\Kamar;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class ReservasiService
{
    /**
     * Memilih kamar tersedia berikutnya secara berurutan (round-robin) per tipe kamar
     * agar pembagian kamar tidak selalu mereset ke nomor kamar pertama.
     *
     * @return array{reservasi_id: int, kode_booking: string, kamar_id: int, nomor_kamar: string}
     */
    public function buatReservasiUntukTipe(
        int $actorUserId,
        int $tamuId,
        int $tipeKamarId,
        string $checkIn,
        string $checkOut,
        ?string $catatan = null
    ): array {
        $excludedIds = [];
        $maxAttempts = 5;

        for ($attempt = 0; $attempt < $maxAttempts; $attempt++) {
            $kamar = $this->pilihKamarBerikutnya($tipeKamarId, $checkIn, $checkOut, $excludedIds);

            if (! $kamar) {
                throw new RuntimeException('Tidak ada kamar tersedia untuk tipe kamar dan tanggal yang dipilih.');
            }

            try {
                $res = $this->buatReservasi(
                    actorUserId: $actorUserId,
                    tamuId: $tamuId,
                    kamarId: (int) $kamar->id,
                    checkIn: $checkIn,
                    checkOut: $checkOut,
                    catatan: $catatan,
                );

                return [
                    ...$res,
                    'kamar_id' => (int) $kamar->id,
                    'nomor_kamar' => $kamar->nomor_kamar,
                ];
            } catch (RuntimeException $e) {
                $previous = $e->getPrevious();
                if ($previous instanceof QueryException && str_contains($previous->getMessage(), 'uq_anti_bentrok_malam')) {
                    $excludedIds[] = (int) $kamar->id;

                    continue;
                }

                throw $e;
            }
        }

        throw new RuntimeException('Kamar untuk tipe yang dipilih baru saja dipesan tamu lain. Silakan coba lagi.');
    }

    /**
     * @param  array<int, int>  $excludeKamarIds
     */
    public function pilihKamarBerikutnya(
        int $tipeKamarId,
        string $checkIn,
        string $checkOut,
        array $excludeKamarIds = []
    ): ?Kamar {
        $lastKamarId = (int) (DB::table('reservasi_kamar as rk')
            ->join('kamar as k', 'k.id', '=', 'rk.kamar_id')
            ->where('k.tipe_kamar_id', $tipeKamarId)
            ->orderByDesc('rk.id')
            ->value('rk.kamar_id') ?? 0);

        $availableQuery = Kamar::query()
            ->where('tipe_kamar_id', $tipeKamarId)
            ->where('status_operasional', 'tersedia')
            ->whereNotExists(function ($query) use ($checkIn, $checkOut): void {
                $query->select(DB::raw(1))
                    ->from('reservasi_tarif_malam as rtm')
                    ->whereColumn('rtm.kamar_id', 'kamar.id')
                    ->where('rtm.is_aktif', 1)
                    ->where('rtm.tanggal_menginap', '>=', $checkIn)
                    ->where('rtm.tanggal_menginap', '<', $checkOut);
            })
            ->orderBy('id');

        if ($excludeKamarIds !== []) {
            $availableQuery->whereNotIn('id', $excludeKamarIds);
        }

        $availableRooms = $availableQuery->get();

        if ($availableRooms->isEmpty()) {
            return null;
        }

        $nextRoom = $availableRooms->first(fn (Kamar $room): bool => (int) $room->id > $lastKamarId);

        return $nextRoom ?? $availableRooms->first();
    }

    /**
     * @return array{reservasi_id: int, kode_booking: string}
     */
    public function buatReservasi(
        int $actorUserId,
        int $tamuId,
        int $kamarId,
        string $checkIn,
        string $checkOut,
        ?string $catatan = null
    ): array {
        try {
            DB::statement(
                'CALL sp_buat_reservasi(?, ?, ?, ?, ?, ?, @rsv_id, @kode)',
                [$actorUserId, $tamuId, $kamarId, $checkIn, $checkOut, $catatan]
            );

            $result = DB::selectOne('SELECT @rsv_id AS reservasi_id, @kode AS kode_booking');

            if (! $result || ! $result->reservasi_id) {
                throw new RuntimeException('Reservasi gagal dibuat oleh basis data.');
            }

            return [
                'reservasi_id' => (int) $result->reservasi_id,
                'kode_booking' => (string) $result->kode_booking,
            ];
        } catch (QueryException $e) {
            throw new RuntimeException(self::parseQueryException($e), 0, $e);
        }
    }

    public function tambahLayanan(int $reservasiId, int $layananId, int $jumlah): void
    {
        try {
            DB::statement(
                'CALL sp_tambah_layanan_reservasi(?, ?, ?)',
                [$reservasiId, $layananId, $jumlah]
            );
        } catch (QueryException $e) {
            throw new RuntimeException(self::parseQueryException($e), 0, $e);
        }
    }

    public function prosesPembayaran(
        int $actorUserId,
        int $reservasiId,
        string $metodeBayar,
        float $jumlahBayar
    ): void {
        try {
            DB::statement(
                'CALL sp_proses_pembayaran(?, ?, ?, ?)',
                [$actorUserId, $reservasiId, $metodeBayar, $jumlahBayar]
            );
        } catch (QueryException $e) {
            throw new RuntimeException(self::parseQueryException($e), 0, $e);
        }
    }

    public function ubahStatus(int $actorUserId, int $reservasiId, string $statusBaru): void
    {
        try {
            DB::statement(
                'CALL sp_ubah_status_reservasi(?, ?, ?)',
                [$actorUserId, $reservasiId, $statusBaru]
            );
        } catch (QueryException $e) {
            throw new RuntimeException(self::parseQueryException($e), 0, $e);
        }
    }

    public static function parseQueryException(QueryException $e): string
    {
        $raw = $e->getMessage();
        $errorCode = $e->errorInfo[1] ?? null;

        // MariaDB/MySQL SIGNAL SQLSTATE '45000' uses error code 1644.
        if ($errorCode === 1644 || str_contains($raw, 'SQLSTATE[45000]')) {
            if (preg_match('/1644\s+(.+?)(?:\s+\(Connection:|$)/s', $raw, $matches)) {
                return trim($matches[1]);
            }
        }

        if ($errorCode === 1062 || str_contains($raw, 'Duplicate entry')) {
            if (str_contains($raw, 'uq_anti_bentrok_malam')) {
                return 'Kamar yang dipilih sudah terisi pada salah satu tanggal menginap tersebut. Silakan pilih kamar atau tanggal lain.';
            }

            if (str_contains($raw, 'uq_tamu_nik')) {
                return 'NIK sudah terdaftar pada data tamu lain.';
            }

            if (str_contains($raw, 'uq_tamu_email') || str_contains($raw, 'uq_users_email')) {
                return 'Email sudah digunakan oleh akun lain.';
            }

            if (str_contains($raw, 'uq_kamar_nomor')) {
                return 'Nomor kamar sudah terdaftar.';
            }

            if (str_contains($raw, 'uq_tarif_tipe_musim')) {
                return 'Tarif untuk tipe kamar dan musim tersebut sudah dikonfigurasi.';
            }

            return 'Data duplikat terdeteksi. Periksa kembali isian Anda.';
        }

        if ($errorCode === 1451 || str_contains($raw, 'Cannot delete or update a parent row')) {
            return 'Data tidak dapat dihapus karena masih terhubung dengan data atau transaksi lain.';
        }

        return 'Permintaan tidak dapat diproses oleh basis data. Periksa kembali data yang dimasukkan.';
    }
}
