<?php

namespace App\Http\Controllers;

use App\Models\Kamar;
use App\Models\TipeKamar;
use App\Services\ReservasiService;
use Illuminate\Database\QueryException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class KamarController extends Controller
{
    public function index(): Response
    {
        $activeBookingsToday = DB::table('reservasi_tarif_malam as rtm')
            ->join('reservasi_kamar as rk', 'rk.id', '=', 'rtm.reservasi_kamar_id')
            ->join('reservasi as r', 'r.id', '=', 'rk.reservasi_id')
            ->where('rtm.is_aktif', 1)
            ->whereRaw('rtm.tanggal_menginap = CURDATE()')
            ->select('rtm.kamar_id', 'r.id as reservasi_id', 'r.kode_booking', 'r.status')
            ->get()
            ->keyBy('kamar_id');

        $kamarList = Kamar::query()
            ->with('tipeKamar')
            ->orderBy('lantai')
            ->orderBy('nomor_kamar')
            ->get()
            ->map(function (Kamar $kamar) use ($activeBookingsToday): array {
                $booking = $activeBookingsToday->get($kamar->id);

                return [
                    'id' => $kamar->id,
                    'tipe_kamar_id' => $kamar->tipe_kamar_id,
                    'nomor_kamar' => $kamar->nomor_kamar,
                    'lantai' => $kamar->lantai,
                    'status_operasional' => $kamar->status_operasional,
                    'catatan' => $kamar->catatan,
                    'tipe_kamar' => $kamar->tipeKamar,
                    'reservasi_hari_ini' => $booking ? [
                        'reservasi_id' => $booking->reservasi_id,
                        'kode_booking' => $booking->kode_booking,
                        'status' => $booking->status,
                    ] : null,
                ];
            });

        return Inertia::render('Master/Kamar', [
            'kamarList' => $kamarList,
            'tipeKamarList' => TipeKamar::query()->orderBy('nama_tipe')->get(['id', 'kode_tipe', 'nama_tipe']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'tipe_kamar_id' => ['required', 'integer', 'exists:tipe_kamar,id'],
            'nomor_kamar' => ['required', 'string', 'max:10', 'unique:kamar,nomor_kamar'],
            'lantai' => ['required', 'integer', 'min:1', 'max:50'],
            'status_operasional' => ['required', 'in:tersedia,perbaikan,kotor'],
            'catatan' => ['nullable', 'string', 'max:500'],
        ]);

        try {
            Kamar::create($validated);
        } catch (QueryException $e) {
            return back()->with('error', ReservasiService::parseQueryException($e));
        }

        return back()->with('success', 'Kamar fisik berhasil ditambahkan.');
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $kamar = Kamar::findOrFail($id);

        $validated = $request->validate([
            'tipe_kamar_id' => ['required', 'integer', 'exists:tipe_kamar,id'],
            'nomor_kamar' => ['required', 'string', 'max:10', 'unique:kamar,nomor_kamar,'.$kamar->id],
            'lantai' => ['required', 'integer', 'min:1', 'max:50'],
            'status_operasional' => ['required', 'in:tersedia,perbaikan,kotor'],
            'catatan' => ['nullable', 'string', 'max:500'],
        ]);

        try {
            $kamar->update($validated);
        } catch (QueryException $e) {
            return back()->with('error', ReservasiService::parseQueryException($e));
        }

        return back()->with('success', "Status dan data kamar {$kamar->nomor_kamar} berhasil diperbarui.");
    }

    public function destroy(int $id): RedirectResponse
    {
        $kamar = Kamar::findOrFail($id);

        try {
            $kamar->delete();
        } catch (QueryException $e) {
            return back()->with('error', ReservasiService::parseQueryException($e));
        }

        return back()->with('success', 'Kamar berhasil dihapus.');
    }
}
