<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class AuditLogController extends Controller
{
    public function index(Request $request): Response
    {
        $status = $request->string('status')->toString();
        $tanggal = $request->string('tanggal')->toString();
        $search = $request->string('search')->toString();

        $query = DB::table('v_audit_log_lengkap')
            ->orderByDesc('id');

        if ($status !== '' && $status !== 'semua') {
            $query->where('status_baru', $status);
        }

        if ($tanggal !== '') {
            $query->whereDate('waktu_log', $tanggal);
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search): void {
                $q->where('kode_booking', 'like', "%{$search}%")
                    ->orWhere('aktor_nama', 'like', "%{$search}%");
            });
        }

        $logs = $query->paginate(20)->withQueryString();

        return Inertia::render('Laporan/AuditLog', [
            'logs' => $logs,
            'filters' => [
                'status' => $status ?: 'semua',
                'tanggal' => $tanggal,
                'search' => $search,
            ],
        ]);
    }
}
