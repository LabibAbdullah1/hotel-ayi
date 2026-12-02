import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { Clock, Printer } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import AppLayout from '@/Components/AppLayout';
import StatusBadge from '@/Components/StatusBadge';
import type { LayananTambahan, Reservasi, SharedProps } from '@/types';
import { confirmAction } from '@/utils/confirm';
import { formatRupiah, formatTanggal, formatTanggalWaktu, labelMetodeBayar } from '@/utils/format';

interface ShowProps {
    reservasi: Reservasi;
    totalDibayar: number;
    totalRefund?: number;
    sisaTagihan: number;
    kelebihanBayar?: number;
    layananAktif: LayananTambahan[];
}

export default function Show({
    reservasi,
    totalDibayar,
    totalRefund = 0,
    sisaTagihan,
    kelebihanBayar = 0,
    layananAktif,
}: ShowProps) {
    const { props } = usePage<SharedProps>();
    const user = props.auth.user;

    const [countdown, setCountdown] = useState<string>('');

    useEffect(() => {
        if (reservasi.status !== 'menunggu_bayar') {
            return;
        }

        const updateTimer = () => {
            const diff = new Date(reservasi.batas_bayar).getTime() - Date.now();
            if (diff <= 0) {
                setCountdown('Batas waktu habis');
                return;
            }
            const hrs = Math.floor(diff / 3_600_000);
            const mins = Math.floor((diff % 3_600_000) / 60_000);
            const secs = Math.floor((diff % 60_000) / 1000);
            setCountdown(
                `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
            );
        };

        updateTimer();
        const interval = setInterval(updateTimer, 1000);
        return () => clearInterval(interval);
    }, [reservasi.status, reservasi.batas_bayar]);

    const layananForm = useForm({
        layanan_id: layananAktif[0]?.id ? String(layananAktif[0].id) : '',
        jumlah: 1,
    });

    const bayarForm = useForm({
        metode_bayar: 'transfer_bank',
        jumlah_bayar: sisaTagihan > 0 ? String(sisaTagihan) : String(reservasi.total_tagihan),
    });

    useEffect(() => {
        if (sisaTagihan > 0) {
            bayarForm.setData('jumlah_bayar', String(sisaTagihan));
        }
    }, [sisaTagihan]);

    const submitLayanan = (e: FormEvent) => {
        e.preventDefault();
        layananForm.post(`/reservasi/${reservasi.id}/layanan`, { preserveScroll: true });
    };

    const submitBayar = (e: FormEvent) => {
        e.preventDefault();
        bayarForm.post(`/reservasi/${reservasi.id}/bayar`, { preserveScroll: true });
    };

    const ubahStatus = async (statusBaru: 'check_in' | 'check_out' | 'batal') => {
        const config =
            statusBaru === 'check_in'
                ? {
                      title: 'Proses check-in tamu?',
                      text: `Konfirmasi tamu untuk reservasi ${reservasi.kode_booking} mulai menempati kamar.`,
                      btn: 'Ya, check-in',
                      danger: false,
                  }
                : statusBaru === 'check_out'
                  ? {
                        title: 'Proses check-out tamu?',
                        text: `Pastikan seluruh tagihan dan kunci kamar untuk ${reservasi.kode_booking} telah selesai.`,
                        btn: 'Ya, check-out',
                        danger: false,
                    }
                  : {
                        title: 'Batalkan reservasi ini?',
                        text: `Reservasi ${reservasi.kode_booking} akan dibatalkan dan slot kamar dilepas.`,
                        btn: 'Ya, batalkan',
                        danger: true,
                    };

        if (await confirmAction(config.title, config.text, config.btn, config.danger)) {
            router.post(`/reservasi/${reservasi.id}/status`, { status_baru: statusBaru }, { preserveScroll: true });
        }
    };

    const canModifyActive = ['menunggu_bayar', 'dikonfirmasi', 'check_in'].includes(reservasi.status);
    const canPay = !['batal', 'kedaluwarsa', 'check_out'].includes(reservasi.status) && sisaTagihan > 0;
    const isStaff = user && (user.role === 'admin' || user.role === 'resepsionis');

    return (
        <AppLayout
            title={`Reservasi ${reservasi.kode_booking}`}
            subtitle={`Dibuat pada ${formatTanggalWaktu(reservasi.created_at)}`}
            actions={
                <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={reservasi.status} />
                    {reservasi.pembayaran && reservasi.pembayaran.length > 0 && (
                        <Link
                            href={`/reservasi/${reservasi.id}/kwitansi`}
                            className="inline-flex items-center gap-2 min-h-[44px] px-4 text-[14px] font-medium text-[#222222] bg-white border border-[#dddddd] hover:bg-[#f2f2f2] rounded-[8px]"
                        >
                            <Printer size={16} strokeWidth={1.5} aria-hidden="true" />
                            <span>Cetak kwitansi</span>
                        </Link>
                    )}
                </div>
            }
        >
            <Head title={`Reservasi ${reservasi.kode_booking} - Hotel Ayi`} />

            {reservasi.status === 'menunggu_bayar' && (
                <div className="mb-6 p-4 bg-[#fff8eb] border border-[#f2d6a2] rounded-[14px] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <Clock size={18} strokeWidth={1.5} className="text-[#8a5300] shrink-0" aria-hidden="true" />
                        <div>
                            <p className="text-[14px] font-semibold text-[#8a5300]">
                                Batas pembayaran 2 jam
                            </p>
                            <p className="text-[12px] text-[#8a5300]">
                                Reservasi otomatis kedaluwarsa pada {formatTanggalWaktu(reservasi.batas_bayar)} jika belum lunas.
                            </p>
                        </div>
                    </div>
                    <span className="text-[18px] font-semibold text-[#8a5300] tabular-nums">
                        {countdown}
                    </span>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left 2 Columns: Detail Kamar, Tarif Malam, Layanan */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Info Tamu & Aksi Status */}
                    <section className="p-5 bg-white border border-[#dddddd] rounded-[14px]">
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                            <div>
                                <h2 className="text-[16px] font-semibold text-[#222222]">Data tamu</h2>
                                <p className="mt-1 text-[14px] text-[#222222] font-medium">
                                    {reservasi.tamu?.nama_lengkap}
                                </p>
                                <p className="text-[12px] text-[#6a6a6a] tabular-nums">
                                    NIK: {reservasi.tamu?.nik} · HP: {reservasi.tamu?.no_hp}
                                </p>
                                {reservasi.catatan_khusus && (
                                    <p className="mt-2 text-[14px] text-[#6a6a6a]">
                                        Catatan: {reservasi.catatan_khusus}
                                    </p>
                                )}
                            </div>

                            <div className="flex flex-wrap gap-2">
                                {isStaff && reservasi.status === 'dikonfirmasi' && (
                                    <button
                                        type="button"
                                        onClick={() => ubahStatus('check_in')}
                                        className="min-h-[44px] px-4 text-[14px] font-semibold text-white bg-[#ff385c] hover:bg-[#e00b41] rounded-[8px]"
                                    >
                                        Proses check-in
                                    </button>
                                )}
                                {isStaff && reservasi.status === 'check_in' && (
                                    <button
                                        type="button"
                                        onClick={() => ubahStatus('check_out')}
                                        className="min-h-[44px] px-4 text-[14px] font-semibold text-white bg-[#222222] hover:bg-[#333333] rounded-[8px]"
                                    >
                                        Proses check-out
                                    </button>
                                )}
                                {((isStaff && ['menunggu_bayar', 'dikonfirmasi'].includes(reservasi.status)) ||
                                    (user?.role === 'tamu' && reservasi.status === 'menunggu_bayar')) && (
                                    <button
                                        type="button"
                                        onClick={() => ubahStatus('batal')}
                                        className="min-h-[44px] px-4 text-[14px] font-medium text-[#b00020] bg-white border border-[#f5c2c7] hover:bg-[#fff0f2] rounded-[8px]"
                                    >
                                        Batalkan reservasi
                                    </button>
                                )}
                            </div>
                        </div>
                    </section>

                    {/* Rincian Kamar & Tarif Musim Per Malam */}
                    <section className="p-5 bg-white border border-[#dddddd] rounded-[14px]">
                        <h2 className="text-[16px] font-semibold text-[#222222] mb-4">
                            Rincian kamar dan tarif per malam
                        </h2>
                        {reservasi.reservasi_kamar?.map((rk) => (
                            <div key={rk.id} className="space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#dddddd]">
                                    <div>
                                        <p className="text-[14px] font-semibold text-[#222222]">
                                            Kamar {rk.kamar?.nomor_kamar} ({rk.kamar?.tipe_kamar?.nama_tipe})
                                        </p>
                                        <p className="text-[12px] text-[#6a6a6a] tabular-nums">
                                            {formatTanggal(rk.tanggal_check_in)} hingga {formatTanggal(rk.tanggal_check_out)}
                                        </p>
                                    </div>
                                    <p className="text-[14px] font-semibold text-[#222222] tabular-nums">
                                        {formatRupiah(rk.subtotal_kamar)}
                                    </p>
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse text-[14px]">
                                        <thead>
                                            <tr className="border-b border-[#dddddd] text-[12px] font-semibold text-[#6a6a6a]">
                                                <th className="py-2 pr-4">Tanggal menginap</th>
                                                <th className="py-2 pr-4">Musim berlaku</th>
                                                <th className="py-2 text-right">Tarif malam</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-[#dddddd]">
                                            {rk.tarif_malam?.map((tm) => (
                                                <tr key={tm.id}>
                                                    <td className="py-2 pr-4 tabular-nums text-[#222222]">
                                                        {formatTanggal(tm.tanggal_menginap)}
                                                    </td>
                                                    <td className="py-2 pr-4 text-[#6a6a6a]">
                                                        {tm.musim?.nama_musim ?? '-'}
                                                    </td>
                                                    <td className="py-2 text-right font-medium tabular-nums text-[#222222]">
                                                        {formatRupiah(tm.harga_malam)}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        ))}
                    </section>

                    {/* Layanan Tambahan */}
                    <section className="p-5 bg-white border border-[#dddddd] rounded-[14px]">
                        <h2 className="text-[16px] font-semibold text-[#222222] mb-4">
                            Layanan tambahan
                        </h2>

                        {reservasi.reservasi_layanan && reservasi.reservasi_layanan.length > 0 ? (
                            <div className="overflow-x-auto mb-5">
                                <table className="w-full text-left border-collapse text-[14px]">
                                    <thead>
                                        <tr className="border-b border-[#dddddd] text-[12px] font-semibold text-[#6a6a6a]">
                                            <th className="py-2 pr-4">Layanan</th>
                                            <th className="py-2 pr-4 text-right">Qty</th>
                                            <th className="py-2 pr-4 text-right">Harga satuan</th>
                                            <th className="py-2 text-right">Subtotal</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#dddddd]">
                                        {reservasi.reservasi_layanan.map((rl) => (
                                            <tr key={rl.id}>
                                                <td className="py-2.5 pr-4 text-[#222222]">
                                                    {rl.layanan?.nama_layanan ?? '-'}
                                                </td>
                                                <td className="py-2.5 pr-4 text-right tabular-nums text-[#6a6a6a]">
                                                    {rl.jumlah} {rl.layanan?.satuan ?? ''}
                                                </td>
                                                <td className="py-2.5 pr-4 text-right tabular-nums text-[#6a6a6a]">
                                                    {formatRupiah(rl.harga_saat_pesan)}
                                                </td>
                                                <td className="py-2.5 text-right font-medium tabular-nums text-[#222222]">
                                                    {formatRupiah(rl.subtotal_layanan)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <p className="mb-5 text-[14px] text-[#6a6a6a]">
                                Belum ada layanan tambahan yang dipesan.
                            </p>
                        )}

                        {canModifyActive && layananAktif.length > 0 && (
                            <form onSubmit={submitLayanan} className="pt-4 border-t border-[#dddddd] flex flex-col sm:flex-row gap-3 items-end">
                                <div className="flex-1 w-full">
                                    <label htmlFor="layanan_id" className="block text-[12px] font-medium text-[#6a6a6a] mb-1">
                                        Tambah layanan
                                    </label>
                                    <select
                                        id="layanan_id"
                                        value={layananForm.data.layanan_id}
                                        onChange={(e) => layananForm.setData('layanan_id', e.target.value)}
                                        className="w-full min-h-[44px] px-3 text-[14px] text-[#222222] bg-white border border-[#dddddd] rounded-[8px]"
                                    >
                                        {layananAktif.map((l) => (
                                            <option key={l.id} value={l.id}>
                                                {l.nama_layanan} ({formatRupiah(l.harga_satuan)} / {l.satuan})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="w-full sm:w-[100px]">
                                    <label htmlFor="jumlah" className="block text-[12px] font-medium text-[#6a6a6a] mb-1">
                                        Jumlah
                                    </label>
                                    <input
                                        id="jumlah"
                                        type="number"
                                        min={1}
                                        max={100}
                                        value={layananForm.data.jumlah}
                                        onChange={(e) => layananForm.setData('jumlah', Number(e.target.value))}
                                        className="w-full min-h-[44px] px-3 text-[14px] tabular-nums text-[#222222] bg-white border border-[#dddddd] rounded-[8px]"
                                    />
                                </div>
                                <button
                                    type="submit"
                                    disabled={layananForm.processing}
                                    className="w-full sm:w-auto min-h-[44px] px-5 text-[14px] font-medium text-[#222222] bg-white border border-[#dddddd] hover:bg-[#f2f2f2] rounded-[8px]"
                                >
                                    {layananForm.processing ? 'Menambah...' : 'Tambah layanan'}
                                </button>
                            </form>
                        )}
                    </section>
                </div>

                {/* Right Column: Ringkasan Tagihan & Pembayaran */}
                <div className="space-y-6">
                    <section className="p-5 bg-white border border-[#dddddd] rounded-[14px] shadow-card space-y-4">
                        <h2 className="text-[16px] font-semibold text-[#222222]">Ringkasan tagihan</h2>

                        <div className="space-y-2 text-[14px] tabular-nums">
                            <div className="flex items-center justify-between">
                                <span className="text-[#6a6a6a]">Total tagihan</span>
                                <span className="font-semibold text-[#222222]">{formatRupiah(reservasi.total_tagihan)}</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-[#6a6a6a]">Sudah dibayar</span>
                                <span className="text-[#1b5e20] font-medium">{formatRupiah(totalDibayar)}</span>
                            </div>
                            {totalRefund > 0 && (
                                <div className="flex items-center justify-between">
                                    <span className="text-[#6a6a6a]">Dana di-refund</span>
                                    <span className="text-[#8a5300] font-medium">{formatRupiah(totalRefund)}</span>
                                </div>
                            )}
                            {kelebihanBayar > 0 && (
                                <div className="flex items-center justify-between">
                                    <span className="text-[#6a6a6a]">Kelebihan bayar</span>
                                    <span className="text-[#8a5300] font-medium">{formatRupiah(kelebihanBayar)}</span>
                                </div>
                            )}
                            <div className="pt-2 border-t border-[#dddddd] flex items-center justify-between text-[16px] font-semibold">
                                <span>Sisa tagihan</span>
                                <span>{formatRupiah(sisaTagihan)}</span>
                            </div>
                        </div>

                        {canPay && (
                            <form onSubmit={submitBayar} className="pt-4 border-t border-[#dddddd] space-y-3">
                                <div>
                                    <label htmlFor="metode_bayar" className="block text-[14px] font-medium text-[#222222] mb-1">
                                        Metode pembayaran
                                    </label>
                                    <select
                                        id="metode_bayar"
                                        value={bayarForm.data.metode_bayar}
                                        onChange={(e) => bayarForm.setData('metode_bayar', e.target.value)}
                                        className="w-full min-h-[44px] px-3 text-[14px] text-[#222222] bg-white border border-[#dddddd] rounded-[8px]"
                                    >
                                        <option value="transfer_bank">Transfer bank</option>
                                        <option value="qris">QRIS</option>
                                        <option value="kartu_kredit">Kartu kredit</option>
                                        {isStaff && <option value="tunai">Tunai</option>}
                                    </select>
                                </div>

                                <div>
                                    <label htmlFor="jumlah_bayar" className="block text-[14px] font-medium text-[#222222] mb-1">
                                        Nominal bayar
                                    </label>
                                    <input
                                        id="jumlah_bayar"
                                        type="number"
                                        min={1}
                                        max={sisaTagihan}
                                        value={bayarForm.data.jumlah_bayar}
                                        onChange={(e) => bayarForm.setData('jumlah_bayar', e.target.value)}
                                        required
                                        className="w-full min-h-[44px] px-3 text-[14px] tabular-nums text-[#222222] bg-white border border-[#dddddd] rounded-[8px]"
                                    />
                                    <p className="mt-1 text-[12px] text-[#6a6a6a] tabular-nums">
                                        Maksimal sesuai sisa tagihan: {formatRupiah(sisaTagihan)}
                                    </p>
                                </div>

                                <button
                                    type="submit"
                                    disabled={bayarForm.processing}
                                    className="w-full min-h-[48px] px-5 text-[14px] font-semibold text-white bg-[#ff385c] hover:bg-[#e00b41] disabled:bg-[#dddddd] rounded-[8px]"
                                >
                                    {bayarForm.processing ? 'Memproses...' : 'Bayar sekarang'}
                                </button>
                            </form>
                        )}
                    </section>

                    {reservasi.pembayaran && reservasi.pembayaran.length > 0 && (
                        <section className="p-5 bg-white border border-[#dddddd] rounded-[14px] space-y-3">
                            <h2 className="text-[16px] font-semibold text-[#222222]">Riwayat pembayaran</h2>
                            <div className="divide-y divide-[#dddddd]">
                                {reservasi.pembayaran.map((p) => (
                                    <div key={p.id} className="py-2.5 text-[14px] space-y-0.5">
                                        <div className="flex items-center justify-between">
                                            <span className="font-medium text-[#222222] tabular-nums">
                                                {p.nomor_kwitansi}
                                            </span>
                                            <span className="font-semibold text-[#222222] tabular-nums">
                                                {formatRupiah(p.jumlah_bayar)}
                                            </span>
                                        </div>
                                        <p className="text-[12px] text-[#6a6a6a]">
                                            {labelMetodeBayar(p.metode_bayar)} · {formatTanggalWaktu(p.waktu_bayar)}
                                            {p.status_bayar === 'refund' && (
                                                <span className="ml-2 inline-flex px-2 py-0.5 text-[11px] font-semibold bg-[#fff8eb] text-[#8a5300] border border-[#f2d6a2] rounded-[20px]">
                                                    Refund
                                                </span>
                                            )}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
