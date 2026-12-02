<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureTamuProfileComplete
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user && $user->isTamu() && ! $user->tamu()->exists()) {
            return redirect()
                ->route('profil-tamu.edit')
                ->with('warning', 'Lengkapi data NIK dan nomor HP Anda terlebih dahulu sebelum melakukan reservasi.');
        }

        return $next($request);
    }
}
