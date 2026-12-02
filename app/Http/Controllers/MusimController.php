<?php

namespace App\Http\Controllers;

use App\Models\Musim;
use App\Models\TarifMusim;
use App\Models\TipeKamar;
use App\Services\ReservasiService;
use Illuminate\Database\QueryException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MusimController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Master/Musim', [
            'musimList' => Musim::query()->with('tarifMusim.tipeKamar')->orderBy('tanggal_mulai')->get(),
            'tipeKamarList' => TipeKamar::query()->orderBy('id')->get(['id', 'kode_tipe', 'nama_tipe']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'nama_musim' => ['required', 'string', 'max:100'],
            'jenis_musim' => ['required', 'in:low,high,peak'],
            'tanggal_mulai' => ['required', 'date'],
            'tanggal_selesai' => ['required', 'date', 'after_or_equal:tanggal_mulai'],
        ]);

        try {
            Musim::create($validated);
        } catch (QueryException $e) {
            // Menangkap pesan error trigger trg_musim_anti_overlap_bi
            return back()->with('error', ReservasiService::parseQueryException($e));
        }

        return back()->with('success', 'Periode musim berhasil ditambahkan.');
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $musim = Musim::findOrFail($id);

        $validated = $request->validate([
            'nama_musim' => ['required', 'string', 'max:100'],
            'jenis_musim' => ['required', 'in:low,high,peak'],
            'tanggal_mulai' => ['required', 'date'],
            'tanggal_selesai' => ['required', 'date', 'after_or_equal:tanggal_mulai'],
        ]);

        try {
            $musim->update($validated);
        } catch (QueryException $e) {
            // Menangkap pesan error trigger trg_musim_anti_overlap_bu
            return back()->with('error', ReservasiService::parseQueryException($e));
        }

        return back()->with('success', 'Periode musim berhasil diperbarui.');
    }

    public function destroy(int $id): RedirectResponse
    {
        $musim = Musim::findOrFail($id);

        try {
            $musim->delete();
        } catch (QueryException $e) {
            return back()->with('error', ReservasiService::parseQueryException($e));
        }

        return back()->with('success', 'Periode musim berhasil dihapus.');
    }

    public function storeTarif(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'tipe_kamar_id' => ['required', 'integer', 'exists:tipe_kamar,id'],
            'musim_id' => ['required', 'integer', 'exists:musim,id'],
            'harga_per_malam' => ['required', 'numeric', 'min:1000'],
        ]);

        try {
            TarifMusim::updateOrCreate(
                [
                    'tipe_kamar_id' => $validated['tipe_kamar_id'],
                    'musim_id' => $validated['musim_id'],
                ],
                [
                    'harga_per_malam' => $validated['harga_per_malam'],
                ]
            );
        } catch (QueryException $e) {
            return back()->with('error', ReservasiService::parseQueryException($e));
        }

        return back()->with('success', 'Tarif musim berhasil disimpan.');
    }
}
