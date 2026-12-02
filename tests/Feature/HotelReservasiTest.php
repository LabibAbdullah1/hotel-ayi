<?php

namespace Tests\Feature;

use App\Models\Pembayaran;
use App\Models\Reservasi;
use App\Models\User;
use App\Services\ReservasiService;
use Illuminate\Support\Facades\DB;
use RuntimeException;
use Tests\TestCase;

class HotelReservasiTest extends TestCase
{
    public function test_public_room_search_returns_ok(): void
    {
        $this->get('/')->assertStatus(200);
        $this->get('/ketersediaan')->assertStatus(200);
    }

    public function test_role_middleware_enforces_access_matrix(): void
    {
        $tamu = User::where('role', 'tamu')->firstOrFail();
        $manager = User::where('role', 'manager')->firstOrFail();
        $admin = User::where('role', 'admin')->firstOrFail();

        $this->actingAs($tamu)->get('/laporan/kpi')->assertStatus(403);
        $this->actingAs($tamu)->get('/master/kamar')->assertStatus(403);

        $this->actingAs($manager)->get('/laporan/kpi')->assertStatus(200);
        $this->actingAs($manager)->get('/laporan/audit-log')->assertStatus(200);
        $this->actingAs($manager)->get('/tamu')->assertStatus(200);
        $this->actingAs($manager)->get('/master/kamar')->assertStatus(200);
        $this->actingAs($manager)->post('/master/kamar', [])->assertStatus(403);
        $this->actingAs($manager)->post('/tamu', [])->assertStatus(403);

        $this->actingAs($admin)->get('/laporan/kpi')->assertStatus(200);
        $this->actingAs($admin)->get('/master/users')->assertStatus(200);
    }

    public function test_stored_procedure_rejects_room_in_perbaikan_or_kotor(): void
    {
        $service = app(ReservasiService::class);
        $tamuUser = User::where('email', 'labib.tamu@hotel.test')->firstOrFail();
        $tamu = $tamuUser->tamu()->firstOrFail();
        $originalStatus = (string) DB::table('kamar')->where('id', 5)->value('status_operasional');

        try {
            DB::table('kamar')->where('id', 5)->update(['status_operasional' => 'perbaikan']);

            try {
                $service->buatReservasi(
                    actorUserId: (int) $tamuUser->id,
                    tamuId: (int) $tamu->id,
                    kamarId: 5,
                    checkIn: '2027-06-10',
                    checkOut: '2027-06-12',
                );
                $this->fail('Kamar perbaikan seharusnya ditolak.');
            } catch (RuntimeException $e) {
                $this->assertStringContainsString('perbaikan', $e->getMessage());
            }

            DB::table('kamar')->where('id', 5)->update(['status_operasional' => 'kotor']);

            try {
                $service->buatReservasi(
                    actorUserId: (int) $tamuUser->id,
                    tamuId: (int) $tamu->id,
                    kamarId: 5,
                    checkIn: '2027-06-10',
                    checkOut: '2027-06-12',
                );
                $this->fail('Kamar kotor seharusnya ditolak.');
            } catch (RuntimeException $e) {
                $this->assertStringContainsString('belum siap huni', $e->getMessage());
            }
        } finally {
            DB::table('kamar')->where('id', 5)->update(['status_operasional' => $originalStatus]);
        }
    }

    public function test_stored_procedure_rejects_past_check_in_date(): void
    {
        $service = app(ReservasiService::class);
        $tamuUser = User::where('email', 'labib.tamu@hotel.test')->firstOrFail();
        $tamu = $tamuUser->tamu()->firstOrFail();

        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage('masa lalu');

        $service->buatReservasi(
            actorUserId: (int) $tamuUser->id,
            tamuId: (int) $tamu->id,
            kamarId: 1,
            checkIn: '2025-01-01',
            checkOut: '2025-01-03',
        );
    }

    public function test_payment_guards_checkout_validation_and_auto_refund(): void
    {
        $service = app(ReservasiService::class);
        $tamuUser = User::where('email', 'labib.tamu@hotel.test')->firstOrFail();
        $tamu = $tamuUser->tamu()->firstOrFail();

        $created = $service->buatReservasi(
            actorUserId: (int) $tamuUser->id,
            tamuId: (int) $tamu->id,
            kamarId: 1,
            checkIn: '2027-08-10',
            checkOut: '2027-08-12',
            catatan: 'Uji otomatis PHPUnit'
        );

        $rsvId = $created['reservasi_id'];

        try {
            $rsv = Reservasi::findOrFail($rsvId);
            $initialTotal = (float) $rsv->total_tagihan;

            // 1. Tolak overpayment
            try {
                $service->prosesPembayaran((int) $tamuUser->id, $rsvId, 'qris', $initialTotal + 50000);
                $this->fail('Overpayment seharusnya ditolak oleh sp_proses_pembayaran.');
            } catch (RuntimeException $e) {
                $this->assertStringContainsString('melebihi sisa tagihan', $e->getMessage());
            }

            // 2. Bayar parsial lalu lunasi
            $service->prosesPembayaran((int) $tamuUser->id, $rsvId, 'transfer_bank', 100000);
            $rsv->refresh();
            $this->assertSame('menunggu_bayar', $rsv->status);

            $service->prosesPembayaran((int) $tamuUser->id, $rsvId, 'qris', $initialTotal - 100000);
            $rsv->refresh();
            $this->assertSame('dikonfirmasi', $rsv->status);

            // 3. Tolak pembayaran ganda saat sudah lunas
            try {
                $service->prosesPembayaran((int) $tamuUser->id, $rsvId, 'tunai', 1000);
                $this->fail('Pembayaran setelah lunas seharusnya ditolak.');
            } catch (RuntimeException $e) {
                $this->assertStringContainsString('sudah lunas', $e->getMessage());
            }

            // 4. Check-in, lalu tambah layanan (belum dibayar) -> check-out harus ditolak
            $service->ubahStatus((int) $tamuUser->id, $rsvId, 'check_in');
            $service->tambahLayanan($rsvId, 1, 1);

            try {
                $service->ubahStatus((int) $tamuUser->id, $rsvId, 'check_out');
                $this->fail('Check-out dengan sisa tagihan layanan seharusnya ditolak.');
            } catch (RuntimeException $e) {
                $this->assertStringContainsString('belum dilunasi', $e->getMessage());
            }

            // Lunasi layanan lalu check-out berhasil
            $rsv->refresh();
            $sudahBayar = (float) Pembayaran::where('reservasi_id', $rsvId)->where('status_bayar', 'berhasil')->sum('jumlah_bayar');
            $service->prosesPembayaran((int) $tamuUser->id, $rsvId, 'tunai', (float) $rsv->total_tagihan - $sudahBayar);
            $service->ubahStatus((int) $tamuUser->id, $rsvId, 'check_out');
            $rsv->refresh();
            $this->assertSame('check_out', $rsv->status);
        } finally {
            DB::table('log_aktivitas_reservasi')->where('reservasi_id', $rsvId)->delete();
            DB::table('pembayaran')->where('reservasi_id', $rsvId)->delete();
            DB::table('reservasi_layanan')->where('reservasi_id', $rsvId)->delete();
            DB::table('reservasi')->where('id', $rsvId)->delete();
        }
    }

    public function test_cancellation_automatically_marks_payments_as_refund(): void
    {
        $service = app(ReservasiService::class);
        $tamuUser = User::where('email', 'labib.tamu@hotel.test')->firstOrFail();
        $tamu = $tamuUser->tamu()->firstOrFail();

        $created = $service->buatReservasi(
            actorUserId: (int) $tamuUser->id,
            tamuId: (int) $tamu->id,
            kamarId: 2,
            checkIn: '2027-09-10',
            checkOut: '2027-09-11',
        );

        $rsvId = $created['reservasi_id'];

        try {
            $rsv = Reservasi::findOrFail($rsvId);
            $service->prosesPembayaran((int) $tamuUser->id, $rsvId, 'qris', (float) $rsv->total_tagihan);
            $service->ubahStatus((int) $tamuUser->id, $rsvId, 'batal');

            $refundCount = Pembayaran::where('reservasi_id', $rsvId)->where('status_bayar', 'refund')->count();
            $this->assertSame(1, $refundCount);
        } finally {
            DB::table('log_aktivitas_reservasi')->where('reservasi_id', $rsvId)->delete();
            DB::table('pembayaran')->where('reservasi_id', $rsvId)->delete();
            DB::table('reservasi')->where('id', $rsvId)->delete();
        }
    }

    public function test_round_robin_room_allocation_advances_without_resetting(): void
    {
        $service = app(ReservasiService::class);
        $tamuUser = User::where('email', 'labib.tamu@hotel.test')->firstOrFail();
        $tamu = $tamuUser->tamu()->firstOrFail();

        $createdIds = [];

        try {
            $first = $service->buatReservasiUntukTipe(
                actorUserId: (int) $tamuUser->id,
                tamuId: (int) $tamu->id,
                tipeKamarId: 1,
                checkIn: '2027-10-10',
                checkOut: '2027-10-11',
            );
            $createdIds[] = $first['reservasi_id'];

            // Batalkan reservasi pertama agar kamarnya sebenarnya kembali tersedia,
            // lalu pastikan reservasi berikutnya tetap maju ke kamar berikutnya (tidak reset).
            $service->ubahStatus((int) $tamuUser->id, $first['reservasi_id'], 'batal');

            $second = $service->buatReservasiUntukTipe(
                actorUserId: (int) $tamuUser->id,
                tamuId: (int) $tamu->id,
                tipeKamarId: 1,
                checkIn: '2027-10-10',
                checkOut: '2027-10-11',
            );
            $createdIds[] = $second['reservasi_id'];

            $this->assertNotSame($first['kamar_id'], $second['kamar_id']);
        } finally {
            foreach ($createdIds as $rsvId) {
                DB::table('log_aktivitas_reservasi')->where('reservasi_id', $rsvId)->delete();
                DB::table('reservasi')->where('id', $rsvId)->delete();
            }
        }
    }

    public function test_http_booking_payment_method_guard_and_guest_search(): void
    {
        $tamuUser = User::where('email', 'labib.tamu@hotel.test')->firstOrFail();
        $resepsionis = User::where('role', 'resepsionis')->firstOrFail();

        $this->actingAs($tamuUser)->get('/tamu/search?q=Labib')->assertStatus(403);
        $this->actingAs($resepsionis)
            ->getJson('/tamu/search?q=Labib')
            ->assertStatus(200)
            ->assertJsonFragment(['nama_lengkap' => 'Labib Abdullah']);

        $response = $this->actingAs($tamuUser)->post('/reservasi', [
            'tipe_kamar_id' => 2,
            'tanggal_check_in' => '2027-11-10',
            'tanggal_check_out' => '2027-11-11',
            'catatan_khusus' => 'Uji HTTP end-to-end',
        ]);

        $response->assertRedirect();
        $location = (string) $response->headers->get('Location');
        preg_match('/\/reservasi\/(\d+)/', $location, $matches);
        $rsvId = (int) ($matches[1] ?? 0);
        $this->assertGreaterThan(0, $rsvId);

        try {
            $rsv = Reservasi::findOrFail($rsvId);

            // Tamu tidak boleh membayar dengan metode tunai
            $this->actingAs($tamuUser)
                ->post("/reservasi/{$rsvId}/bayar", [
                    'metode_bayar' => 'tunai',
                    'jumlah_bayar' => $rsv->total_tagihan,
                ])
                ->assertSessionHasErrors('metode_bayar');

            // Tamu membayar dengan QRIS -> berhasil & dikonfirmasi
            $this->actingAs($tamuUser)
                ->post("/reservasi/{$rsvId}/bayar", [
                    'metode_bayar' => 'qris',
                    'jumlah_bayar' => $rsv->total_tagihan,
                ])
                ->assertSessionHas('success');

            // Resepsionis proses check-in dan check-out
            $this->actingAs($resepsionis)
                ->post("/reservasi/{$rsvId}/status", ['status_baru' => 'check_in'])
                ->assertSessionHas('success', 'Proses check-in selesai. Tamu telah tercatat masuk.');

            $this->actingAs($resepsionis)
                ->post("/reservasi/{$rsvId}/status", ['status_baru' => 'check_out'])
                ->assertSessionHas('success', 'Proses check-out selesai. Reservasi telah diselesaikan.');
        } finally {
            DB::table('log_aktivitas_reservasi')->where('reservasi_id', $rsvId)->delete();
            DB::table('pembayaran')->where('reservasi_id', $rsvId)->delete();
            DB::table('reservasi')->where('id', $rsvId)->delete();
        }
    }
}
