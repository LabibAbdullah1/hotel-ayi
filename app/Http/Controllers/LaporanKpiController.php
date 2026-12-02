<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class LaporanKpiController extends Controller
{
    public function index(Request $request): Response
    {
        $tahun = $request->integer('tahun') ?: (int) date('Y');

        // 1. Laporan KPI Bulanan dari VIEW v_laporan_kpi_bulanan
        $kpiBulanan = DB::table('v_laporan_kpi_bulanan')
            ->where('periode_bulan', 'like', "{$tahun}-%")
            ->orderBy('periode_bulan')
            ->get();

        // 2. Laporan Pendapatan Layanan per Kategori Induk menggunakan Recursive CTE
        $pendapatanLayanan = DB::select('
            WITH RECURSIVE kategori_tree AS (
                SELECT id, parent_id, nama_kategori, id AS root_id, nama_kategori AS root_nama
                FROM kategori_layanan
                WHERE parent_id IS NULL
                UNION ALL
                SELECT kl.id, kl.parent_id, kl.nama_kategori, kt.root_id, kt.root_nama
                FROM kategori_layanan kl
                INNER JOIN kategori_tree kt ON kl.parent_id = kt.id
            )
            SELECT
                kt.root_id AS kategori_induk_id,
                kt.root_nama AS kategori_induk,
                COALESCE(SUM(v.total_qty), 0) AS total_qty,
                COALESCE(SUM(v.total_pendapatan), 0) AS total_pendapatan
            FROM kategori_tree kt
            LEFT JOIN v_pendapatan_layanan_detail v ON v.kategori_id = kt.id
            GROUP BY kt.root_id, kt.root_nama
            ORDER BY total_pendapatan DESC
        ');

        // 3. Laporan Peringkat Tipe Kamar per Pendapatan menggunakan Window Function RANK() OVER
        $peringkatTipeKamar = DB::select('
            SELECT
                tk.id,
                tk.kode_tipe,
                tk.nama_tipe,
                COUNT(rtm.id) AS malam_terjual,
                COALESCE(SUM(rtm.harga_malam), 0) AS total_pendapatan,
                RANK() OVER (ORDER BY COALESCE(SUM(rtm.harga_malam), 0) DESC) AS peringkat
            FROM tipe_kamar tk
            LEFT JOIN kamar k ON k.tipe_kamar_id = tk.id
            LEFT JOIN reservasi_tarif_malam rtm ON rtm.kamar_id = k.id
                AND rtm.is_aktif = 1
                AND YEAR(rtm.tanggal_menginap) = ?
            GROUP BY tk.id, tk.kode_tipe, tk.nama_tipe
            ORDER BY peringkat ASC
        ', [$tahun]);

        // 4. Laporan Pendapatan Kumulatif Tahunan menggunakan Window Function SUM() OVER
        $kumulatifTahunan = DB::select('
            SELECT
                periode_bulan,
                total_pendapatan_kamar,
                SUM(total_pendapatan_kamar) OVER (ORDER BY periode_bulan ASC) AS pendapatan_kumulatif
            FROM v_laporan_kpi_bulanan
            WHERE periode_bulan LIKE ?
            ORDER BY periode_bulan ASC
        ', ["{$tahun}-%"]);

        $availableYears = DB::table('v_laporan_kpi_bulanan')
            ->selectRaw('DISTINCT LEFT(periode_bulan, 4) AS tahun')
            ->orderByDesc('tahun')
            ->pluck('tahun')
            ->map(fn ($y): int => (int) $y)
            ->values();

        // 5. Ketersediaan Kamar Real-Time Hari Ini (sinkron dengan reservasi_tarif_malam)
        $ketersediaanPerTipe = DB::select("
            SELECT
                tk.id,
                tk.kode_tipe,
                tk.nama_tipe,
                COUNT(k.id) AS total_unit,
                SUM(CASE WHEN k.status_operasional = 'perbaikan' THEN 1 ELSE 0 END) AS perbaikan,
                SUM(CASE WHEN k.status_operasional = 'kotor' THEN 1 ELSE 0 END) AS kotor,
                SUM(CASE WHEN k.status_operasional = 'tersedia' AND rtm_today.kamar_id IS NOT NULL THEN 1 ELSE 0 END) AS terisi,
                SUM(CASE WHEN k.status_operasional = 'tersedia' AND rtm_today.kamar_id IS NULL THEN 1 ELSE 0 END) AS tersedia
            FROM tipe_kamar tk
            LEFT JOIN kamar k ON k.tipe_kamar_id = tk.id
            LEFT JOIN (
                SELECT DISTINCT kamar_id
                FROM reservasi_tarif_malam
                WHERE is_aktif = 1
                  AND tanggal_menginap = CURDATE()
            ) rtm_today ON rtm_today.kamar_id = k.id
            GROUP BY tk.id, tk.kode_tipe, tk.nama_tipe
            ORDER BY tk.id ASC
        ");

        $ringkasanKamarHariIni = [
            'total_unit' => collect($ketersediaanPerTipe)->sum('total_unit'),
            'tersedia' => collect($ketersediaanPerTipe)->sum('tersedia'),
            'terisi' => collect($ketersediaanPerTipe)->sum('terisi'),
            'kotor' => collect($ketersediaanPerTipe)->sum('kotor'),
            'perbaikan' => collect($ketersediaanPerTipe)->sum('perbaikan'),
        ];

        return Inertia::render('Laporan/Kpi', [
            'tahun' => $tahun,
            'availableYears' => $availableYears,
            'kpiBulanan' => $kpiBulanan,
            'pendapatanLayanan' => $pendapatanLayanan,
            'peringkatTipeKamar' => $peringkatTipeKamar,
            'kumulatifTahunan' => $kumulatifTahunan,
            'ketersediaanPerTipe' => $ketersediaanPerTipe,
            'ringkasanKamarHariIni' => $ringkasanKamarHariIni,
        ]);
    }
}
