<?php

namespace App\Http\Controllers;

use App\Models\Fasilitas;
use App\Models\TipeKamar;
use App\Services\ReservasiService;
use Illuminate\Database\QueryException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TipeKamarController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Master/TipeKamar', [
            'tipeKamarList' => TipeKamar::query()->with('fasilitas')->withCount('kamar')->orderBy('id')->get(),
            'fasilitasList' => Fasilitas::query()->orderBy('nama_fasilitas')->get(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'kode_tipe' => ['required', 'string', 'max:20', 'unique:tipe_kamar,kode_tipe'],
            'nama_tipe' => ['required', 'string', 'max:100'],
            'kapasitas_dewasa' => ['required', 'integer', 'min:1', 'max:10'],
            'kapasitas_anak' => ['required', 'integer', 'min:0', 'max:10'],
            'luas_m2' => ['required', 'numeric', 'min:1'],
            'deskripsi' => ['nullable', 'string', 'max:1000'],
            'fasilitas_ids' => ['array'],
            'fasilitas_ids.*' => ['integer', 'exists:fasilitas,id'],
        ]);

        try {
            $tipe = TipeKamar::create([
                'kode_tipe' => strtoupper($validated['kode_tipe']),
                'nama_tipe' => $validated['nama_tipe'],
                'kapasitas_dewasa' => $validated['kapasitas_dewasa'],
                'kapasitas_anak' => $validated['kapasitas_anak'],
                'luas_m2' => $validated['luas_m2'],
                'deskripsi' => $validated['deskripsi'] ?? null,
            ]);

            $tipe->fasilitas()->sync($validated['fasilitas_ids'] ?? []);
        } catch (QueryException $e) {
            return back()->with('error', ReservasiService::parseQueryException($e));
        }

        return back()->with('success', 'Tipe kamar berhasil ditambahkan.');
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $tipe = TipeKamar::findOrFail($id);

        $validated = $request->validate([
            'kode_tipe' => ['required', 'string', 'max:20', 'unique:tipe_kamar,kode_tipe,'.$tipe->id],
            'nama_tipe' => ['required', 'string', 'max:100'],
            'kapasitas_dewasa' => ['required', 'integer', 'min:1', 'max:10'],
            'kapasitas_anak' => ['required', 'integer', 'min:0', 'max:10'],
            'luas_m2' => ['required', 'numeric', 'min:1'],
            'deskripsi' => ['nullable', 'string', 'max:1000'],
            'fasilitas_ids' => ['array'],
            'fasilitas_ids.*' => ['integer', 'exists:fasilitas,id'],
        ]);

        try {
            $tipe->update([
                'kode_tipe' => strtoupper($validated['kode_tipe']),
                'nama_tipe' => $validated['nama_tipe'],
                'kapasitas_dewasa' => $validated['kapasitas_dewasa'],
                'kapasitas_anak' => $validated['kapasitas_anak'],
                'luas_m2' => $validated['luas_m2'],
                'deskripsi' => $validated['deskripsi'] ?? null,
            ]);

            $tipe->fasilitas()->sync($validated['fasilitas_ids'] ?? []);
        } catch (QueryException $e) {
            return back()->with('error', ReservasiService::parseQueryException($e));
        }

        return back()->with('success', 'Tipe kamar berhasil diperbarui.');
    }

    public function destroy(int $id): RedirectResponse
    {
        $tipe = TipeKamar::findOrFail($id);

        try {
            $tipe->delete();
        } catch (QueryException $e) {
            return back()->with('error', ReservasiService::parseQueryException($e));
        }

        return back()->with('success', 'Tipe kamar berhasil dihapus.');
    }

    public function storeFasilitas(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'nama_fasilitas' => ['required', 'string', 'max:100', 'unique:fasilitas,nama_fasilitas'],
            'ikon' => ['nullable', 'string', 'max:50'],
        ]);

        try {
            Fasilitas::create($validated);
        } catch (QueryException $e) {
            return back()->with('error', ReservasiService::parseQueryException($e));
        }

        return back()->with('success', 'Fasilitas baru berhasil ditambahkan.');
    }
}
