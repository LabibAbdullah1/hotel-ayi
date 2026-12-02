<?php

namespace App\Http\Controllers;

use App\Models\LayananTambahan;
use App\Models\Reservasi;
use App\Services\ReservasiService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;

class ReservasiController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $status = $request->string('status')->toString();
        $search = $request->string('search')->toString();

        $query = Reservasi::query()
            ->with(['tamu', 'reservasiKamar.kamar.tipeKamar'])
            ->orderByDesc('id');

        if ($user->isTamu()) {
            $tamuId = $user->tamu?->id;
            $query->where('tamu_id', $tamuId ?? 0);
        }

        if ($status !== '' && $status !== 'semua') {
            $query->where('status', $status);
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search): void {
                $q->where('kode_booking', 'like', "%{$search}%")
                    ->orWhereHas('tamu', function ($tq) use ($search): void {
                        $tq->where('nama_lengkap', 'like', "%{$search}%");
                    });
            });
        }

        $reservasiList = $query->paginate(15)->withQueryString();

        return Inertia::render('Reservasi/Index', [
            'reservasiList' => $reservasiList,
            'filters' => [
                'status' => $status ?: 'semua',
                'search' => $search,
            ],
        ]);
    }

    public function store(Request $request, ReservasiService $service): RedirectResponse
    {
        $user = $request->user();

        $rules = [
            'tipe_kamar_id' => ['required_without:kamar_id', 'nullable', 'integer', 'exists:tipe_kamar,id'],
            'kamar_id' => ['required_without:tipe_kamar_id', 'nullable', 'integer', 'exists:kamar,id'],
            'tanggal_check_in' => ['required', 'date', 'after_or_equal:today'],
            'tanggal_check_out' => ['required', 'date', 'after:tanggal_check_in'],
            'catatan_khusus' => ['nullable', 'string', 'max:1000'],
        ];

        if (! $user->isTamu()) {
            $rules['tamu_id'] = ['required', 'integer', 'exists:tamu,id'];
        }

        $validated = $request->validate($rules);

        $tamuId = $user->isTamu()
            ? (int) $user->tamu->id
            : (int) $validated['tamu_id'];

        try {
            if (! empty($validated['tipe_kamar_id'])) {
                $result = $service->buatReservasiUntukTipe(
                    actorUserId: (int) $user->id,
                    tamuId: $tamuId,
                    tipeKamarId: (int) $validated['tipe_kamar_id'],
                    checkIn: $validated['tanggal_check_in'],
                    checkOut: $validated['tanggal_check_out'],
                    catatan: $validated['catatan_khusus'] ?? null,
                );
                $infoKamar = " (Kamar {$result['nomor_kamar']})";
            } else {
                $result = $service->buatReservasi(
                    actorUserId: (int) $user->id,
                    tamuId: $tamuId,
                    kamarId: (int) $validated['kamar_id'],
                    checkIn: $validated['tanggal_check_in'],
                    checkOut: $validated['tanggal_check_out'],
                    catatan: $validated['catatan_khusus'] ?? null,
                );
                $infoKamar = '';
            }
        } catch (RuntimeException $e) {
            return back()->with('error', $e->getMessage());
        }

        return redirect()
            ->route('reservasi.show', $result['reservasi_id'])
            ->with('success', "Reservasi {$result['kode_booking']}{$infoKamar} berhasil dibuat. Selesaikan pembayaran sebelum batas waktu 2 jam.");
    }

    public function show(Request $request, int $id): Response
    {
        $reservasi = $this->loadReservasiForUser($request, $id);

        $totalDibayar = (float) $reservasi->pembayaran
            ->where('status_bayar', 'berhasil')
            ->sum('jumlah_bayar');

        $totalRefund = (float) $reservasi->pembayaran
            ->where('status_bayar', 'refund')
            ->sum('jumlah_bayar');

        $layananAktif = LayananTambahan::query()
            ->with('kategori')
            ->where('is_aktif', true)
            ->orderBy('nama_layanan')
            ->get();

        return Inertia::render('Reservasi/Show', [
            'reservasi' => $reservasi,
            'totalDibayar' => $totalDibayar,
            'totalRefund' => $totalRefund,
            'sisaTagihan' => max(0, (float) $reservasi->total_tagihan - $totalDibayar),
            'kelebihanBayar' => max(0, $totalDibayar - (float) $reservasi->total_tagihan),
            'layananAktif' => $layananAktif,
        ]);
    }

    public function tambahLayanan(Request $request, int $id, ReservasiService $service): RedirectResponse
    {
        $this->loadReservasiForUser($request, $id);

        $validated = $request->validate([
            'layanan_id' => ['required', 'integer', 'exists:layanan_tambahan,id'],
            'jumlah' => ['required', 'integer', 'min:1', 'max:100'],
        ]);

        try {
            $service->tambahLayanan(
                reservasiId: $id,
                layananId: (int) $validated['layanan_id'],
                jumlah: (int) $validated['jumlah'],
            );
        } catch (RuntimeException $e) {
            return back()->with('error', $e->getMessage());
        }

        return back()->with('success', 'Layanan tambahan berhasil ditambahkan ke reservasi.');
    }

    public function prosesPembayaran(Request $request, int $id, ReservasiService $service): RedirectResponse
    {
        $this->loadReservasiForUser($request, $id);

        $allowedMethods = $request->user()->isTamu()
            ? 'in:transfer_bank,qris,kartu_kredit'
            : 'in:tunai,transfer_bank,qris,kartu_kredit';

        $validated = $request->validate([
            'metode_bayar' => ['required', $allowedMethods],
            'jumlah_bayar' => ['required', 'numeric', 'min:1'],
        ]);

        try {
            $service->prosesPembayaran(
                actorUserId: (int) $request->user()->id,
                reservasiId: $id,
                metodeBayar: $validated['metode_bayar'],
                jumlahBayar: (float) $validated['jumlah_bayar'],
            );
        } catch (RuntimeException $e) {
            return back()->with('error', $e->getMessage());
        }

        return back()->with('success', 'Pembayaran berhasil dicatat.');
    }

    public function ubahStatus(Request $request, int $id, ReservasiService $service): RedirectResponse
    {
        $reservasi = $this->loadReservasiForUser($request, $id);
        $user = $request->user();

        $validated = $request->validate([
            'status_baru' => ['required', 'in:check_in,check_out,batal'],
        ]);

        if ($user->isTamu()) {
            if ($validated['status_baru'] !== 'batal' || $reservasi->status !== 'menunggu_bayar') {
                abort(403, 'Tamu hanya dapat membatalkan reservasi yang masih menunggu pembayaran.');
            }

            if ($reservasi->batas_bayar && now()->greaterThan($reservasi->batas_bayar)) {
                return back()->with('error', 'Batas waktu pembayaran 2 jam telah habis. Reservasi akan ditandai kedaluwarsa oleh sistem.');
            }
        }

        try {
            $service->ubahStatus(
                actorUserId: (int) $user->id,
                reservasiId: $id,
                statusBaru: $validated['status_baru'],
            );
        } catch (RuntimeException $e) {
            return back()->with('error', $e->getMessage());
        }

        $pesanStatus = match ($validated['status_baru']) {
            'check_in' => 'Proses check-in selesai. Tamu telah tercatat masuk.',
            'check_out' => 'Proses check-out selesai. Reservasi telah diselesaikan.',
            'batal' => 'Reservasi berhasil dibatalkan.',
            default => 'Status reservasi berhasil diperbarui.',
        };

        return back()->with('success', $pesanStatus);
    }

    public function kwitansi(Request $request, int $id): Response
    {
        $reservasi = $this->loadReservasiForUser($request, $id);

        $totalDibayar = (float) $reservasi->pembayaran
            ->where('status_bayar', 'berhasil')
            ->sum('jumlah_bayar');

        $totalRefund = (float) $reservasi->pembayaran
            ->where('status_bayar', 'refund')
            ->sum('jumlah_bayar');

        return Inertia::render('Reservasi/Kwitansi', [
            'reservasi' => $reservasi,
            'totalDibayar' => $totalDibayar,
            'totalRefund' => $totalRefund,
            'sisaTagihan' => max(0, (float) $reservasi->total_tagihan - $totalDibayar),
        ]);
    }

    private function loadReservasiForUser(Request $request, int $id): Reservasi
    {
        $reservasi = Reservasi::query()
            ->with([
                'tamu',
                'creator',
                'reservasiKamar.kamar.tipeKamar',
                'reservasiKamar.tarifMalam.musim',
                'reservasiLayanan.layanan.kategori',
                'pembayaran.processor',
            ])
            ->findOrFail($id);

        $user = $request->user();
        if ($user->isTamu() && $reservasi->tamu?->user_id !== $user->id) {
            abort(403, 'Anda tidak berhak mengakses reservasi tamu lain.');
        }

        return $reservasi;
    }
}
