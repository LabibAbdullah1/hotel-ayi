import { Head, Link } from '@inertiajs/react';
import { Printer } from 'lucide-react';
import type { Reservasi } from '@/types';
import { formatRupiah, formatTanggal, formatTanggalWaktu, labelMetodeBayar } from '@/utils/format';

interface KwitansiProps {
    reservasi: Reservasi;
    totalDibayar: number;
    totalRefund: number;
    sisaTagihan: number;
}

export default function Kwitansi({ reservasi, totalDibayar, totalRefund, sisaTagihan }: KwitansiProps) {
    const rk = reservasi.reservasi_kamar?.[0];

    const statusPelunasan =
        totalRefund > 0
            ? `Refund (${formatRupiah(totalRefund)})`
            : sisaTagihan > 0
              ? `Belum lunas (Sisa ${formatRupiah(sisaTagihan)})`
              : 'Lunas';

    return (
        <div className="min-h-screen bg-[#f2f2f2] py-8 px-4">
            <Head title={`Kwitansi ${reservasi.kode_booking} - Hotel Ayi`} />

            <div className="max-w-[720px] mx-auto mb-4 flex items-center justify-between no-print">
                <Link
                    href={`/reservasi/${reservasi.id}`}
                    className="inline-flex items-center min-h-[44px] px-4 text-[14px] font-medium text-[#222222] bg-white border border-[#dddddd] rounded-[8px] hover:bg-[#f2f2f2]"
                >
                    Kembali ke detail
                </Link>
                <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-2 min-h-[44px] px-5 text-[14px] font-semibold text-white bg-[#ff385c] hover:bg-[#e00b41] rounded-[8px]"
                >
                    <Printer size={16} strokeWidth={1.5} aria-hidden="true" />
                    <span>Cetak kwitansi</span>
                </button>
            </div>

            <div className="max-w-[720px] mx-auto bg-white border border-[#dddddd] rounded-[14px] p-8 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-6 border-b border-[#dddddd]">
                    <div>
                        <h1 className="text-[20px] font-semibold text-[#222222]">Hotel Ayi</h1>
                        <p className="text-[12px] text-[#6a6a6a]">Bukti Resmi Reservasi & Pembayaran</p>
                    </div>
                    <div className="sm:text-right tabular-nums">
                        <p className="text-[14px] font-semibold text-[#222222]">{reservasi.kode_booking}</p>
                        <p className="text-[12px] text-[#6a6a6a]">Dicetak {formatTanggalWaktu(new Date().toISOString())}</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[14px]">
                    <div>
                        <p className="text-[12px] text-[#6a6a6a]">Nama tamu</p>
                        <p className="font-semibold text-[#222222]">{reservasi.tamu?.nama_lengkap}</p>
                        <p className="text-[12px] text-[#6a6a6a] tabular-nums">NIK: {reservasi.tamu?.nik}</p>
                    </div>
                    {rk && (
                        <div>
                            <p className="text-[12px] text-[#6a6a6a]">Kamar & jadwal</p>
                            <p className="font-semibold text-[#222222]">
                                Kamar {rk.kamar?.nomor_kamar} ({rk.kamar?.tipe_kamar?.nama_tipe})
                            </p>
                            <p className="text-[12px] text-[#6a6a6a] tabular-nums">
                                {formatTanggal(rk.tanggal_check_in)} - {formatTanggal(rk.tanggal_check_out)}
                            </p>
                        </div>
                    )}
                </div>

                <table className="w-full text-left border-collapse text-[14px]">
                    <thead>
                        <tr className="border-b border-[#dddddd] text-[12px] font-semibold text-[#6a6a6a]">
                            <th className="py-2">Deskripsi</th>
                            <th className="py-2 text-right">Subtotal</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[#dddddd]">
                        {rk && (
                            <tr>
                                <td className="py-2.5 text-[#222222]">
                                    Sewa Kamar {rk.kamar?.nomor_kamar} ({rk.tarif_malam?.length ?? 1} malam)
                                </td>
                                <td className="py-2.5 text-right font-medium tabular-nums">
                                    {formatRupiah(rk.subtotal_kamar)}
                                </td>
                            </tr>
                        )}
                        {reservasi.reservasi_layanan?.map((rl) => (
                            <tr key={rl.id}>
                                <td className="py-2.5 text-[#222222]">
                                    {rl.layanan?.nama_layanan} ({rl.jumlah} {rl.layanan?.satuan})
                                </td>
                                <td className="py-2.5 text-right font-medium tabular-nums">
                                    {formatRupiah(rl.subtotal_layanan)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <div className="pt-4 border-t border-[#dddddd] space-y-2 text-[14px] tabular-nums">
                    <div className="flex justify-between font-semibold text-[16px]">
                        <span>Total tagihan</span>
                        <span>{formatRupiah(reservasi.total_tagihan)}</span>
                    </div>
                    <div className="flex justify-between text-[#6a6a6a]">
                        <span>Total dibayar</span>
                        <span>{formatRupiah(totalDibayar)}</span>
                    </div>
                    <div className="flex justify-between font-medium text-[#222222]">
                        <span>Status pelunasan</span>
                        <span>{statusPelunasan}</span>
                    </div>
                </div>

                {reservasi.pembayaran && reservasi.pembayaran.length > 0 && (
                    <div className="pt-4 border-t border-[#dddddd]">
                        <p className="text-[12px] font-semibold text-[#6a6a6a] mb-2">Rincian pembayaran</p>
                        <div className="space-y-1 text-[12px] text-[#6a6a6a] tabular-nums">
                            {reservasi.pembayaran.map((p) => (
                                <div key={p.id} className="flex justify-between">
                                    <span>
                                        {p.nomor_kwitansi} ({labelMetodeBayar(p.metode_bayar)}
                                        {p.status_bayar === 'refund' ? ' - Refund' : ''})
                                    </span>
                                    <span>{formatRupiah(p.jumlah_bayar)}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
