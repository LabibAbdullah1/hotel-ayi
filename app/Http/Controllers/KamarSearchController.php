<?php

namespace App\Http\Controllers;

use App\Models\Kamar;
use App\Models\Tamu;
use App\Models\TipeKamar;
use Carbon\Carbon;
use Carbon\CarbonPeriod;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class KamarSearchController extends Controller
{
    public function index(Request $request): Response
    {
        $today = Carbon::today()->toDateString();
        $tomorrow = Carbon::tomorrow()->toDateString();

        $checkIn = $request->string('check_in')->toString() ?: $today;
        $checkOut = $request->string('check_out')->toString() ?: $tomorrow;
        $tipeKamarId = $request->integer('tipe_kamar_id') ?: null;
        $dewasa = $request->integer('dewasa') ?: null;

        $dateError = null;
        if ($checkOut <= $checkIn) {
            $dateError = 'Tanggal check-out harus lebih besar dari tanggal check-in.';
            $checkIn = $today;
            $checkOut = $tomorrow;
        }

        $nights = max(1, Carbon::parse($checkIn)->diffInDays(Carbon::parse($checkOut)));

        $availableRoomsQuery = Kamar::query()
            ->with(['tipeKamar.fasilitas'])
            ->where('status_operasional', 'tersedia')
            ->whereNotExists(function ($query) use ($checkIn, $checkOut): void {
                $query->select(DB::raw(1))
                    ->from('reservasi_tarif_malam as rtm')
                    ->whereColumn('rtm.kamar_id', 'kamar.id')
                    ->where('rtm.is_aktif', 1)
                    ->where('rtm.tanggal_menginap', '>=', $checkIn)
                    ->where('rtm.tanggal_menginap', '<', $checkOut);
            })
            ->orderBy('lantai')
            ->orderBy('nomor_kamar');

        if ($tipeKamarId) {
            $availableRoomsQuery->where('tipe_kamar_id', $tipeKamarId);
        }

        if ($dewasa) {
            $availableRoomsQuery->whereHas('tipeKamar', function ($q) use ($dewasa): void {
                $q->where('kapasitas_dewasa', '>=', $dewasa);
            });
        }

        $availableRooms = $availableRoomsQuery->get();

        // Hitung estimasi tarif per tipe kamar menggunakan Stored Function fn_hitung_tarif_malam()
        $tipeIds = $availableRooms->pluck('tipe_kamar_id')->unique()->values();
        $tarifByTipe = [];

        $period = CarbonPeriod::create($checkIn, Carbon::parse($checkOut)->subDay());

        foreach ($tipeIds as $tId) {
            $nightlyRates = [];
            $totalEstimasi = 0.0;
            $tarifLengkap = true;

            foreach ($period as $date) {
                $tglStr = $date->toDateString();
                try {
                    $row = DB::selectOne('SELECT fn_hitung_tarif_malam(?, ?) AS harga', [$tId, $tglStr]);
                    $harga = $row ? (float) $row->harga : 0.0;
                    $nightlyRates[] = [
                        'tanggal' => $tglStr,
                        'harga' => $harga,
                    ];
                    $totalEstimasi += $harga;
                } catch (QueryException) {
                    $tarifLengkap = false;
                    break;
                }
            }

            $tarifByTipe[$tId] = [
                'tarif_lengkap' => $tarifLengkap,
                'total_estimasi' => $totalEstimasi,
                'rata_per_malam' => $tarifLengkap && $nights > 0 ? round($totalEstimasi / $nights, 2) : 0.0,
                'rincian' => $nightlyRates,
            ];
        }

        $roomTypesPayload = $availableRooms
            ->groupBy('tipe_kamar_id')
            ->map(function ($group) use ($tarifByTipe): array {
                /** @var Kamar $first */
                $first = $group->first();
                $tipe = $first->tipeKamar;
                $tarif = $tarifByTipe[$tipe->id] ?? [
                    'tarif_lengkap' => false,
                    'total_estimasi' => 0.0,
                    'rata_per_malam' => 0.0,
                    'rincian' => [],
                ];

                return [
                    'id' => $tipe->id,
                    'kode_tipe' => $tipe->kode_tipe,
                    'nama_tipe' => $tipe->nama_tipe,
                    'kapasitas_dewasa' => $tipe->kapasitas_dewasa,
                    'kapasitas_anak' => $tipe->kapasitas_anak,
                    'luas_m2' => $tipe->luas_m2,
                    'deskripsi' => $tipe->deskripsi,
                    'jumlah_tersedia' => $group->count(),
                    'fasilitas' => $tipe->fasilitas->map(fn ($f): array => [
                        'id' => $f->id,
                        'nama_fasilitas' => $f->nama_fasilitas,
                        'ikon' => $f->ikon,
                    ])->values(),
                    'estimasi_tarif' => $tarif,
                ];
            })
            ->values();

        $user = $request->user();
        $tamuList = [];
        if ($user && in_array($user->role, ['admin', 'resepsionis'], true)) {
            $tamuList = Tamu::query()
                ->select('id', 'nik', 'nama_lengkap', 'no_hp')
                ->orderByDesc('id')
                ->limit(25)
                ->get();
        }

        return Inertia::render('Kamar/Cari', [
            'filters' => [
                'check_in' => $checkIn,
                'check_out' => $checkOut,
                'tipe_kamar_id' => $tipeKamarId,
                'dewasa' => $dewasa,
                'nights' => $nights,
            ],
            'dateError' => $dateError,
            'roomTypes' => $roomTypesPayload,
            'tipeKamarList' => TipeKamar::query()->orderBy('nama_tipe')->get(['id', 'kode_tipe', 'nama_tipe']),
            'tamuList' => $tamuList,
        ]);
    }
}
