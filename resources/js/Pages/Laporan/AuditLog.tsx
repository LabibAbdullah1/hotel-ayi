import { Head, router } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';
import AppLayout from '@/Components/AppLayout';
import Pagination from '@/Components/Pagination';
import StatusBadge from '@/Components/StatusBadge';
import type { Paginated } from '@/types';
import { formatTanggalWaktu, labelRole } from '@/utils/format';

interface AuditRow {
    id: number;
    kode_booking: string;
    status_lama: string | null;
    status_baru: string;
    keterangan: string;
    aktor_nama: string;
    aktor_role: string;
    waktu_log: string;
}

interface AuditLogProps {
    logs: Paginated<AuditRow>;
    filters: {
        status: string;
        tanggal: string;
        search: string;
    };
}

export default function AuditLog({ logs, filters }: AuditLogProps) {
    const [status, setStatus] = useState(filters.status);
    const [tanggal, setTanggal] = useState(filters.tanggal);
    const [search, setSearch] = useState(filters.search);

    const applyFilter = (e: FormEvent) => {
        e.preventDefault();
        router.get(
            '/laporan/audit-log',
            {
                status: status !== 'semua' ? status : undefined,
                tanggal: tanggal || undefined,
                search: search || undefined,
            },
            { preserveState: true }
        );
    };

    return (
        <AppLayout
            title="Log audit aktivitas reservasi"
            subtitle="Riwayat perubahan status reservasi oleh staf, tamu, maupun Event Scheduler sistem"
        >
            <Head title="Audit Log - Hotel Ayi" />

            <form onSubmit={applyFilter} className="mb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_180px_180px_auto] gap-3">
                <div>
                    <label htmlFor="search" className="sr-only">Cari kode booking atau nama aktor</label>
                    <input
                        id="search"
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Cari kode booking atau nama aktor"
                        className="w-full min-h-[44px] px-4 text-[14px] text-[#222222] bg-white border border-[#dddddd] rounded-[8px]"
                    />
                </div>
                <div>
                    <label htmlFor="status" className="sr-only">Status baru</label>
                    <select
                        id="status"
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        className="w-full min-h-[44px] px-3 text-[14px] text-[#222222] bg-white border border-[#dddddd] rounded-[8px]"
                    >
                        <option value="semua">Semua status</option>
                        <option value="menunggu_bayar">Menunggu bayar</option>
                        <option value="dikonfirmasi">Dikonfirmasi</option>
                        <option value="check_in">Check-in</option>
                        <option value="check_out">Check-out</option>
                        <option value="batal">Dibatalkan</option>
                        <option value="kedaluwarsa">Kedaluwarsa</option>
                    </select>
                </div>
                <div>
                    <label htmlFor="tanggal" className="sr-only">Tanggal log</label>
                    <input
                        id="tanggal"
                        type="date"
                        value={tanggal}
                        onChange={(e) => setTanggal(e.target.value)}
                        className="w-full min-h-[44px] px-3 text-[14px] tabular-nums text-[#222222] bg-white border border-[#dddddd] rounded-[8px]"
                    />
                </div>
                <button
                    type="submit"
                    className="min-h-[44px] px-5 text-[14px] font-medium text-[#222222] bg-white border border-[#dddddd] hover:bg-[#f2f2f2] rounded-[8px]"
                >
                    Filter
                </button>
            </form>

            {logs.data.length === 0 ? (
                <div className="p-10 text-center bg-white border border-[#dddddd] rounded-[14px]">
                    <h2 className="text-[16px] font-semibold text-[#222222]">Belum ada catatan audit</h2>
                    <p className="mt-1 text-[14px] text-[#6a6a6a]">
                        Tidak ada log perubahan status yang sesuai filter.
                    </p>
                </div>
            ) : (
                <div className="bg-white border border-[#dddddd] rounded-[14px] overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-[14px]">
                            <thead>
                                <tr className="border-b border-[#dddddd] bg-[#f2f2f2]/60 text-[12px] font-semibold text-[#6a6a6a]">
                                    <th className="py-3 px-4">Waktu</th>
                                    <th className="py-3 px-4">Kode booking</th>
                                    <th className="py-3 px-4">Status lama</th>
                                    <th className="py-3 px-4">Status baru</th>
                                    <th className="py-3 px-4">Aktor</th>
                                    <th className="py-3 px-4">Keterangan</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#dddddd]">
                                {logs.data.map((log) => (
                                    <tr key={log.id} className="hover:bg-[#f2f2f2]/40">
                                        <td className="py-3 px-4 text-[#6a6a6a] tabular-nums whitespace-nowrap">
                                            {formatTanggalWaktu(log.waktu_log)}
                                        </td>
                                        <td className="py-3 px-4 font-semibold text-[#222222] tabular-nums">
                                            {log.kode_booking}
                                        </td>
                                        <td className="py-3 px-4">
                                            {log.status_lama ? <StatusBadge status={log.status_lama} /> : <span className="text-[#6a6a6a]">-</span>}
                                        </td>
                                        <td className="py-3 px-4">
                                            <StatusBadge status={log.status_baru} />
                                        </td>
                                        <td className="py-3 px-4 text-[#222222]">
                                            <span className="font-medium">{log.aktor_nama}</span>
                                            <span className="ml-1.5 text-[12px] text-[#6a6a6a]">
                                                ({log.aktor_role === 'system' ? 'Sistem' : labelRole(log.aktor_role)})
                                            </span>
                                        </td>
                                        <td className="py-3 px-4 text-[#6a6a6a]">{log.keterangan}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="px-4 pb-4">
                        <Pagination
                            links={logs.links}
                            from={logs.from}
                            to={logs.to}
                            total={logs.total}
                        />
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
