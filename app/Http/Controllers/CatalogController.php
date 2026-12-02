<?php

namespace App\Http\Controllers;

use App\Models\Fasilitas;
use App\Models\KategoriLayanan;
use App\Models\LayananTambahan;
use App\Models\Musim;
use App\Models\TipeKamar;
use Carbon\Carbon;
use Inertia\Inertia;
use Inertia\Response;

class CatalogController extends Controller
{
    public function index(): Response
    {
        $today = Carbon::today()->toDateString();
        $tomorrow = Carbon::tomorrow()->toDateString();

        $musimAktif = Musim::query()
            ->where('tanggal_mulai', '<=', $today)
            ->where('tanggal_selesai', '>=', $today)
            ->first();

        $tipeKamarList = TipeKamar::query()
            ->with(['fasilitas', 'tarifMusim.musim'])
            ->withCount([
                'kamar as kamar_tersedia_count' => function ($query): void {
                    $query->where('status_operasional', 'tersedia');
                },
            ])
            ->orderBy('id')
            ->get()
            ->map(function (TipeKamar $tipe) use ($musimAktif): array {
                $tarifAktif = $musimAktif
                    ? $tipe->tarifMusim->firstWhere('musim_id', $musimAktif->id)?->harga_per_malam
                    : null;

                $allPrices = $tipe->tarifMusim->pluck('harga_per_malam');

                return [
                    'id' => $tipe->id,
                    'kode_tipe' => $tipe->kode_tipe,
                    'nama_tipe' => $tipe->nama_tipe,
                    'kapasitas_dewasa' => $tipe->kapasitas_dewasa,
                    'kapasitas_anak' => $tipe->kapasitas_anak,
                    'luas_m2' => $tipe->luas_m2,
                    'deskripsi' => $tipe->deskripsi,
                    'kamar_tersedia_count' => $tipe->kamar_tersedia_count,
                    'harga_aktif' => $tarifAktif ?? ($allPrices->min() ?? 0),
                    'harga_min' => $allPrices->min() ?? 0,
                    'harga_max' => $allPrices->max() ?? 0,
                    'fasilitas' => $tipe->fasilitas->map(fn (Fasilitas $f): array => [
                        'id' => $f->id,
                        'nama_fasilitas' => $f->nama_fasilitas,
                        'ikon' => $f->ikon,
                    ])->values(),
                ];
            })
            ->values();

        $kategoriAll = KategoriLayanan::all()->keyBy('id');
        $findRootName = static function (int $kategoriId) use ($kategoriAll): string {
            $current = $kategoriAll->get($kategoriId);
            $guard = 0;
            while ($current && $current->parent_id !== null && $guard < 10) {
                $parent = $kategoriAll->get($current->parent_id);
                if (! $parent) {
                    break;
                }
                $current = $parent;
                $guard++;
            }

            return $current ? $current->nama_kategori : 'Lainnya';
        };

        $layananGrouped = LayananTambahan::query()
            ->with('kategori')
            ->where('is_aktif', true)
            ->orderBy('nama_layanan')
            ->get()
            ->groupBy(fn (LayananTambahan $l): string => $findRootName((int) $l->kategori_id))
            ->map(fn ($items, string $groupName): array => [
                'kategori_induk' => $groupName,
                'items' => $items->map(fn (LayananTambahan $l): array => [
                    'id' => $l->id,
                    'nama_layanan' => $l->nama_layanan,
                    'sub_kategori' => $l->kategori?->nama_kategori ?? '-',
                    'satuan' => $l->satuan,
                    'harga_satuan' => $l->harga_satuan,
                ])->values(),
            ])
            ->values();

        $musimMendatang = Musim::query()
            ->where('tanggal_selesai', '>=', $today)
            ->orderBy('tanggal_mulai')
            ->limit(6)
            ->get();

        return Inertia::render('Home', [
            'defaultDates' => [
                'check_in' => $today,
                'check_out' => $tomorrow,
            ],
            'musimAktif' => $musimAktif,
            'tipeKamarList' => $tipeKamarList,
            'fasilitasList' => Fasilitas::query()->orderBy('nama_fasilitas')->get(),
            'layananGrouped' => $layananGrouped,
            'musimMendatang' => $musimMendatang,
        ]);
    }
}
