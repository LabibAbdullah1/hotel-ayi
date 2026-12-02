<?php

namespace App\Http\Controllers;

use App\Models\Tamu;
use App\Services\ReservasiService;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class TamuController extends Controller
{
    public function search(Request $request): JsonResponse
    {
        $q = $request->string('q')->trim()->toString();

        $query = Tamu::query()
            ->select('id', 'nik', 'nama_lengkap', 'no_hp')
            ->orderBy('nama_lengkap');

        if ($q !== '') {
            $query->where(function ($sub) use ($q): void {
                $sub->where('nama_lengkap', 'like', "%{$q}%")
                    ->orWhere('nik', 'like', "%{$q}%")
                    ->orWhere('no_hp', 'like', "%{$q}%");
            });
        }

        return response()->json($query->limit(25)->get());
    }

    public function index(Request $request): Response
    {
        $user = $request->user();
        $search = $request->string('search')->toString();

        if ($user->isManager()) {
            $query = DB::table('v_tamu_masked')->orderByDesc('id');
            if ($search !== '') {
                $query->where('nama_lengkap', 'like', "%{$search}%");
            }
            $tamuList = $query->paginate(20)->withQueryString();

            return Inertia::render('Tamu/Index', [
                'tamuList' => $tamuList,
                'isMasked' => true,
                'filters' => ['search' => $search],
            ]);
        }

        $query = Tamu::query()->with('user:id,email')->orderByDesc('id');
        if ($search !== '') {
            $query->where(function ($q) use ($search): void {
                $q->where('nama_lengkap', 'like', "%{$search}%")
                    ->orWhere('nik', 'like', "%{$search}%")
                    ->orWhere('no_hp', 'like', "%{$search}%");
            });
        }
        $tamuList = $query->paginate(20)->withQueryString();

        return Inertia::render('Tamu/Index', [
            'tamuList' => $tamuList,
            'isMasked' => false,
            'filters' => ['search' => $search],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'nik' => ['required', 'digits:16', 'unique:tamu,nik'],
            'nama_lengkap' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:120', 'unique:tamu,email'],
            'no_hp' => ['required', 'string', 'max:20'],
            'alamat' => ['nullable', 'string', 'max:500'],
        ]);

        try {
            Tamu::create([
                'user_id' => null,
                'nik' => $validated['nik'],
                'nama_lengkap' => $validated['nama_lengkap'],
                'email' => $validated['email'],
                'no_hp' => $validated['no_hp'],
                'alamat' => $validated['alamat'] ?? null,
            ]);
        } catch (QueryException $e) {
            return back()->with('error', ReservasiService::parseQueryException($e));
        }

        return back()->with('success', 'Data tamu walk-in berhasil ditambahkan.');
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $tamu = Tamu::findOrFail($id);

        $validated = $request->validate([
            'nik' => ['required', 'digits:16', 'unique:tamu,nik,'.$tamu->id],
            'nama_lengkap' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:120', 'unique:tamu,email,'.$tamu->id],
            'no_hp' => ['required', 'string', 'max:20'],
            'alamat' => ['nullable', 'string', 'max:500'],
        ]);

        try {
            $tamu->update($validated);
        } catch (QueryException $e) {
            return back()->with('error', ReservasiService::parseQueryException($e));
        }

        return back()->with('success', 'Data tamu berhasil diperbarui.');
    }

    public function destroy(int $id): RedirectResponse
    {
        $tamu = Tamu::findOrFail($id);

        try {
            $tamu->delete();
        } catch (QueryException $e) {
            return back()->with('error', ReservasiService::parseQueryException($e));
        }

        return back()->with('success', 'Data tamu berhasil dihapus.');
    }
}
