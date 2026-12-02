import { Head, Link, router } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';
import AppLayout from '@/Components/AppLayout';
import Pagination from '@/Components/Pagination';
import StatusBadge from '@/Components/StatusBadge';
import type { Paginated, Reservasi } from '@/types';
import { formatRupiah, formatTanggal } from '@/utils/format';

interface IndexProps {
    reservasiList: Paginated<Reservasi>;
    filters: {
        status: string;
        search: string;
    };
}

const STATUS_OPTIONS = [
    { value: 'semua', label: 'Semua status' },
    { value: 'menunggu_bayar', label: 'Menunggu bayar' },
    { value: 'dikonfirmasi', label: 'Dikonfirmasi' },
    { value: 'check_in', label: 'Check-in' },
    { value: 'check_out', label: 'Check-out' },
    { value: 'batal', label: 'Dibatalkan' },
    { value: 'kedaluwarsa', label: 'Kedaluwarsa' },
];

export default function Index({ reservasiList, filters }: IndexProps) {
    const [status, setStatus] = useState(filters.status);
    const [search, setSearch] = useState(filters.search);

    const applyFilter = (e: FormEvent) => {
        e.preventDefault();
        router.get(
            '/reservasi',
            {
                status: status !== 'semua' ? status : undefined,
                search: search || undefined,
            },
            { preserveState: true }
        );
    };

    return (
        <AppLayout
            title="Daftar reservasi"
            subtitle="Pantau status pemesanan, batas pembayaran 2 jam, dan operasional check-in/out"
            actions={
                <Link
                    href="/cari-kamar"
                    className="inline-flex items-center justify-center min-h-[44px] px-5 text-[14px] font-semibold text-white bg-[#ff385c] hover:bg-[#e00b41] rounded-[8px] transition-colors"
                >
                    Buat reservasi baru
                </Link>
            }
        >
            <Head title="Daftar Reservasi - Hotel Ayi" />

            <form onSubmit={applyFilter} className="mb-6 flex flex-col sm:flex-row gap-3">
                <div className="flex-1">
                    <label htmlFor="search" className="sr-only">Cari kode booking atau nama tamu</label>
                    <input
                        id="search"
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Cari kode booking atau nama tamu"
                        className="w-full min-h-[44px] px-4 text-[14px] text-[#222222] bg-white border border-[#dddddd] rounded-[8px]"
                    />
                </div>
                <div className="sm:w-[200px]">
                    <label htmlFor="status" className="sr-only">Filter status</label>
                    <select
                        id="status"
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        className="w-full min-h-[44px] px-3 text-[14px] text-[#222222] bg-white border border-[#dddddd] rounded-[8px]"
                    >
                        {STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </div>
                <button
                    type="submit"
                    className="min-h-[44px] px-5 text-[14px] font-medium text-[#222222] bg-white border border-[#dddddd] hover:bg-[#f2f2f2] rounded-[8px]"
                >
                    Terapkan
                </button>
            </form>

            {reservasiList.data.length === 0 ? (
                <div className="p-10 text-center bg-white border border-[#dddddd] rounded-[14px]">
                    <h2 className="text-[16px] font-semibold text-[#222222]">Belum ada reservasi</h2>
                    <p className="mt-1 text-[14px] text-[#6a6a6a]">
                        Data reservasi yang sesuai dengan pencarian Anda belum ditemukan.
                    </p>
                </div>
            ) : (
                <div className="bg-white border border-[#dddddd] rounded-[14px] overflow-hidden">
                    {/* Mobile Cards */}
                    <div className="md:hidden divide-y divide-[#dddddd]">
                        {reservasiList.data.map((r) => {
                            const rk = r.reservasi_kamar?.[0];
                            return (
                                <div key={r.id} className="p-4 space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-[14px] font-semibold text-[#222222] tabular-nums">
                                            {r.kode_booking}
                                        </span>
                                        <StatusBadge status={r.status} />
                                    </div>
                                    <p className="text-[14px] text-[#222222]">{r.tamu?.nama_lengkap ?? '-'}</p>
                                    <p className="text-[12px] text-[#6a6a6a] tabular-nums">
                                        {rk ? `Kamar ${rk.kamar?.nomor_kamar ?? '-'} · ${formatTanggal(rk.tanggal_check_in)} - ${formatTanggal(rk.tanggal_check_out)}` : '-'}
                                    </p>
                                    <div className="flex items-center justify-between pt-2">
                                        <span className="text-[14px] font-semibold text-[#222222] tabular-nums">
                                            {formatRupiah(r.total_tagihan)}
                                        </span>
                                        <Link
                                            href={`/reservasi/${r.id}`}
                                            className="inline-flex items-center min-h-[44px] px-3 text-[14px] font-medium text-[#222222] border border-[#dddddd] rounded-[8px] hover:bg-[#f2f2f2]"
                                        >
                                            Detail
                                        </Link>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Desktop Table */}
                    <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-[#dddddd] bg-[#f2f2f2]/60 text-[12px] font-semibold text-[#6a6a6a]">
                                    <th className="py-3 px-4">Kode booking</th>
                                    <th className="py-3 px-4">Tamu</th>
                                    <th className="py-3 px-4">Kamar</th>
                                    <th className="py-3 px-4">Jadwal menginap</th>
                                    <th className="py-3 px-4">Status</th>
                                    <th className="py-3 px-4 text-right">Total tagihan</th>
                                    <th className="py-3 px-4 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#dddddd] text-[14px]">
                                {reservasiList.data.map((r) => {
                                    const rk = r.reservasi_kamar?.[0];
                                    return (
                                        <tr key={r.id} className="hover:bg-[#f2f2f2]/40">
                                            <td className="py-3 px-4 font-semibold text-[#222222] tabular-nums">
                                                {r.kode_booking}
                                            </td>
                                            <td className="py-3 px-4 text-[#222222]">
                                                {r.tamu?.nama_lengkap ?? '-'}
                                            </td>
                                            <td className="py-3 px-4 text-[#6a6a6a] tabular-nums">
                                                {rk ? `${rk.kamar?.nomor_kamar ?? '-'} (${rk.kamar?.tipe_kamar?.kode_tipe ?? '-'})` : '-'}
                                            </td>
                                            <td className="py-3 px-4 text-[#6a6a6a] tabular-nums">
                                                {rk ? `${formatTanggal(rk.tanggal_check_in)} - ${formatTanggal(rk.tanggal_check_out)}` : '-'}
                                            </td>
                                            <td className="py-3 px-4">
                                                <StatusBadge status={r.status} />
                                            </td>
                                            <td className="py-3 px-4 text-right font-semibold text-[#222222] tabular-nums">
                                                {formatRupiah(r.total_tagihan)}
                                            </td>
                                            <td className="py-3 px-4 text-right">
                                                <Link
                                                    href={`/reservasi/${r.id}`}
                                                    className="inline-flex items-center justify-center min-h-[36px] px-3 text-[14px] font-medium text-[#222222] border border-[#dddddd] rounded-[8px] hover:bg-[#f2f2f2]"
                                                >
                                                    Detail
                                                </Link>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    <div className="px-4 pb-4">
                        <Pagination
                            links={reservasiList.links}
                            from={reservasiList.from}
                            to={reservasiList.to}
                            total={reservasiList.total}
                        />
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
