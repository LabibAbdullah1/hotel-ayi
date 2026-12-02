<?php

namespace App\Http\Controllers;

use App\Models\Tamu;
use App\Services\ReservasiService;
use Illuminate\Database\QueryException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProfileTamuController extends Controller
{
    public function edit(Request $request): Response
    {
        $user = $request->user();
        $tamu = $user->tamu;

        return Inertia::render('Tamu/Profil', [
            'tamu' => $tamu,
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $user = $request->user();
        $existing = $user->tamu;

        $validated = $request->validate([
            'nik' => ['required', 'digits:16', 'unique:tamu,nik'.($existing ? ','.$existing->id : '')],
            'nama_lengkap' => ['required', 'string', 'max:120'],
            'no_hp' => ['required', 'string', 'max:20'],
            'alamat' => ['nullable', 'string', 'max:500'],
        ]);

        try {
            if ($existing) {
                $existing->update([
                    'nik' => $validated['nik'],
                    'nama_lengkap' => $validated['nama_lengkap'],
                    'no_hp' => $validated['no_hp'],
                    'alamat' => $validated['alamat'] ?? null,
                ]);
            } else {
                Tamu::create([
                    'user_id' => $user->id,
                    'nik' => $validated['nik'],
                    'nama_lengkap' => $validated['nama_lengkap'],
                    'email' => $user->email,
                    'no_hp' => $validated['no_hp'],
                    'alamat' => $validated['alamat'] ?? null,
                ]);
            }
        } catch (QueryException $e) {
            return back()->with('error', ReservasiService::parseQueryException($e));
        }

        return redirect()
            ->route('kamar.cari')
            ->with('success', 'Profil tamu berhasil disimpan.');
    }
}
