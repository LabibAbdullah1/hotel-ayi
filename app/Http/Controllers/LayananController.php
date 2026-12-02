<?php

namespace App\Http\Controllers;

use App\Models\KategoriLayanan;
use App\Models\LayananTambahan;
use App\Services\ReservasiService;
use Illuminate\Database\QueryException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class LayananController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Master/Layanan', [
            'kategoriList' => KategoriLayanan::query()->with('parent')->orderBy('kode_kategori')->get(),
            'layananList' => LayananTambahan::query()->with('kategori')->orderBy('kategori_id')->orderBy('nama_layanan')->get(),
        ]);
    }

    public function storeKategori(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'parent_id' => ['nullable', 'integer', 'exists:kategori_layanan,id'],
            'kode_kategori' => ['required', 'string', 'max:20', 'unique:kategori_layanan,kode_kategori'],
            'nama_kategori' => ['required', 'string', 'max:100'],
        ]);

        try {
            KategoriLayanan::create([
                'parent_id' => $validated['parent_id'] ?: null,
                'kode_kategori' => strtoupper($validated['kode_kategori']),
                'nama_kategori' => $validated['nama_kategori'],
            ]);
        } catch (QueryException $e) {
            return back()->with('error', ReservasiService::parseQueryException($e));
        }

        return back()->with('success', 'Kategori layanan berhasil ditambahkan.');
    }

    public function destroyKategori(int $id): RedirectResponse
    {
        $kategori = KategoriLayanan::findOrFail($id);

        try {
            $kategori->delete();
        } catch (QueryException $e) {
            return back()->with('error', ReservasiService::parseQueryException($e));
        }

        return back()->with('success', 'Kategori layanan berhasil dihapus.');
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'kategori_id' => ['required', 'integer', 'exists:kategori_layanan,id'],
            'nama_layanan' => ['required', 'string', 'max:120'],
            'satuan' => ['required', 'string', 'max:30'],
            'harga_satuan' => ['required', 'numeric', 'min:0'],
            'is_aktif' => ['boolean'],
        ]);

        try {
            LayananTambahan::create([
                'kategori_id' => $validated['kategori_id'],
                'nama_layanan' => $validated['nama_layanan'],
                'satuan' => $validated['satuan'],
                'harga_satuan' => $validated['harga_satuan'],
                'is_aktif' => $validated['is_aktif'] ?? true,
            ]);
        } catch (QueryException $e) {
            return back()->with('error', ReservasiService::parseQueryException($e));
        }

        return back()->with('success', 'Layanan tambahan berhasil ditambahkan.');
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $layanan = LayananTambahan::findOrFail($id);

        $validated = $request->validate([
            'kategori_id' => ['required', 'integer', 'exists:kategori_layanan,id'],
            'nama_layanan' => ['required', 'string', 'max:120'],
            'satuan' => ['required', 'string', 'max:30'],
            'harga_satuan' => ['required', 'numeric', 'min:0'],
            'is_aktif' => ['required', 'boolean'],
        ]);

        try {
            $layanan->update($validated);
        } catch (QueryException $e) {
            return back()->with('error', ReservasiService::parseQueryException($e));
        }

        return back()->with('success', 'Layanan tambahan berhasil diperbarui.');
    }

    public function destroy(int $id): RedirectResponse
    {
        $layanan = LayananTambahan::findOrFail($id);

        try {
            $layanan->delete();
        } catch (QueryException $e) {
            return back()->with('error', ReservasiService::parseQueryException($e));
        }

        return back()->with('success', 'Layanan tambahan berhasil dihapus.');
    }
}
