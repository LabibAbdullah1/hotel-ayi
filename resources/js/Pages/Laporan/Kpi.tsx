import { Head, router } from '@inertiajs/react';
import AppLayout from '@/Components/AppLayout';
import { formatRupiah } from '@/utils/format';

interface KpiBulan {
    periode_bulan: string;
    total_malam_terjual: number;
    jumlah_kamar_aktif: number;
    jumlah_hari_bulan: number;
    occupancy_rate_persen: number;
    adr: number;
    revpar: number;
    total_pendapatan_kamar: number;
}

interface PendapatanLayananRow {
    kategori_induk_id: number;
    kategori_induk: string;
    total_qty: number;
    total_pendapatan: number;
}

interface PeringkatTipeRow {
    id: number;
    kode_tipe: string;
    nama_tipe: string;
    malam_terjual: number;
    total_pendapatan: number;
    peringkat: number;
}

interface KumulatifRow {
    periode_bulan: string;
    total_pendapatan_kamar: number;
    pendapatan_kumulatif: number;
}

interface KetersediaanTipeRow {
    id: number;
    kode_tipe: string;
    nama_tipe: string;
    total_unit: number;
    tersedia: number;
    terisi: number;
    kotor: number;
    perbaikan: number;
}

interface RingkasanKamar {
    total_unit: number;
    tersedia: number;
    terisi: number;
    kotor: number;
    perbaikan: number;
}

interface KpiProps {
    tahun: number;
    availableYears: number[];
    kpiBulanan: KpiBulan[];
    pendapatanLayanan: PendapatanLayananRow[];
    peringkatTipeKamar: PeringkatTipeRow[];
    kumulatifTahunan: KumulatifRow[];
    ketersediaanPerTipe: KetersediaanTipeRow[];
    ringkasanKamarHariIni: RingkasanKamar;
}

export default function Kpi({
    tahun,
    availableYears,
    kpiBulanan,
    pendapatanLayanan,
    peringkatTipeKamar,
    kumulatifTahunan,
    ketersediaanPerTipe,
    ringkasanKamarHariIni,
}: KpiProps) {
    const totalMalam = kpiBulanan.reduce((acc, r) => acc + Number(r.total_malam_terjual), 0);
    const totalPendapatanKamar = kpiBulanan.reduce((acc, r) => acc + Number(r.total_pendapatan_kamar), 0);
    const avgOccupancy =
        kpiBulanan.length > 0
            ? kpiBulanan.reduce((acc, r) => acc + Number(r.occupancy_rate_persen), 0) / kpiBulanan.length
            : 0;
    const avgAdr =
        kpiBulanan.length > 0
            ? kpiBulanan.reduce((acc, r) => acc + Number(r.adr), 0) / kpiBulanan.length
            : 0;

    const maxRevenue = Math.max(...kpiBulanan.map((k) => Number(k.total_pendapatan_kamar)), 1);
    const maxTipeRevenue = Math.max(...peringkatTipeKamar.map((t) => Number(t.total_pendapatan)), 1);
    const years = availableYears.length > 0 ? availableYears : [tahun];

    return (
        <AppLayout
            title={`Laporan KPI Tahun ${tahun}`}
            subtitle="Ringkasan tingkat hunian (Occupancy), ADR, RevPAR, peringkat tipe kamar, dan pendapatan layanan"
            actions={
                <div className="flex items-center gap-2">
                    <label htmlFor="tahun" className="text-[14px] text-[#6a6a6a]">
                        Tahun
                    </label>
                    <select
                        id="tahun"
                        value={tahun}
                        onChange={(e) => router.get('/laporan/kpi', { tahun: e.target.value })}
                        className="min-h-[44px] px-3 text-[14px] tabular-nums text-[#222222] bg-white border border-[#dddddd] rounded-[8px]"
                    >
                        {years.map((y) => (
                            <option key={y} value={y}>
                                {y}
                            </option>
                        ))}
                    </select>
                </div>
            }
        >
            <Head title={`Laporan KPI ${tahun} - Hotel Ayi`} />

            {/* Ketersediaan Kamar Real-Time Hari Ini */}
            <section className="mb-8 bg-white border border-[#dddddd] rounded-[14px] overflow-hidden">
                <div className="px-5 py-4 border-b border-[#dddddd] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <h2 className="text-[16px] font-semibold text-[#222222]">
                            Ketersediaan kamar hari ini
                        </h2>
                        <p className="text-[12px] text-[#6a6a6a]">
                            Sinkron dengan reservasi aktif malam ini dan status operasional kamar.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-[13px] tabular-nums">
                        <span className="px-3 py-1 bg-[#edf7ed] text-[#1b5e20] border border-[#bfe2bf] rounded-[20px] font-semibold">
                            {ringkasanKamarHariIni.tersedia} tersedia
                        </span>
                        <span className="px-3 py-1 bg-[#eef6ff] text-[#174ea6] border border-[#c4dcfb] rounded-[20px] font-semibold">
                            {ringkasanKamarHariIni.terisi} terisi
                        </span>
                        {Number(ringkasanKamarHariIni.kotor) > 0 && (
                            <span className="px-3 py-1 bg-[#fff8eb] text-[#8a5300] border border-[#f2d6a2] rounded-[20px] font-semibold">
                                {ringkasanKamarHariIni.kotor} kotor
                            </span>
                        )}
                        {Number(ringkasanKamarHariIni.perbaikan) > 0 && (
                            <span className="px-3 py-1 bg-[#fff0f2] text-[#b00020] border border-[#f5c2c7] rounded-[20px] font-semibold">
                                {ringkasanKamarHariIni.perbaikan} perbaikan
                            </span>
                        )}
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-[14px]">
                        <thead>
                            <tr className="border-b border-[#dddddd] bg-[#f2f2f2]/60 text-[12px] font-semibold text-[#6a6a6a]">
                                <th className="py-3 px-4">Tipe kamar</th>
                                <th className="py-3 px-4 text-right">Total unit</th>
                                <th className="py-3 px-4 text-right">Tersedia</th>
                                <th className="py-3 px-4 text-right">Terisi / dipesan</th>
                                <th className="py-3 px-4 text-right">Kotor</th>
                                <th className="py-3 px-4 text-right">Perbaikan</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#dddddd] tabular-nums">
                            {ketersediaanPerTipe.map((row) => (
                                <tr key={row.id} className="hover:bg-[#f2f2f2]/40">
                                    <td className="py-3 px-4 font-medium text-[#222222]">
                                        {row.nama_tipe}
                                        <span className="ml-1.5 text-[12px] text-[#6a6a6a]">({row.kode_tipe})</span>
                                    </td>
                                    <td className="py-3 px-4 text-right text-[#6a6a6a]">{row.total_unit}</td>
                                    <td className="py-3 px-4 text-right font-semibold text-[#1b5e20]">{row.tersedia}</td>
                                    <td className="py-3 px-4 text-right font-semibold text-[#174ea6]">{row.terisi}</td>
                                    <td className="py-3 px-4 text-right text-[#8a5300]">{row.kotor}</td>
                                    <td className="py-3 px-4 text-right text-[#b00020]">{row.perbaikan}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* Summary Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                <div className="p-5 bg-white border border-[#dddddd] rounded-[14px]">
                    <p className="text-[12px] text-[#6a6a6a]">Rata-rata occupancy rate</p>
                    <p className="mt-2 text-[22px] font-semibold text-[#222222] tabular-nums">
                        {avgOccupancy.toFixed(2)}%
                    </p>
                </div>
                <div className="p-5 bg-white border border-[#dddddd] rounded-[14px]">
                    <p className="text-[12px] text-[#6a6a6a]">Rata-rata ADR</p>
                    <p className="mt-2 text-[22px] font-semibold text-[#222222] tabular-nums">
                        {formatRupiah(avgAdr)}
                    </p>
                </div>
                <div className="p-5 bg-white border border-[#dddddd] rounded-[14px]">
                    <p className="text-[12px] text-[#6a6a6a]">Total malam terjual</p>
                    <p className="mt-2 text-[22px] font-semibold text-[#222222] tabular-nums">
                        {totalMalam.toLocaleString('id-ID')}
                    </p>
                </div>
                <div className="p-5 bg-white border border-[#dddddd] rounded-[14px]">
                    <p className="text-[12px] text-[#6a6a6a]">Total pendapatan kamar</p>
                    <p className="mt-2 text-[22px] font-semibold text-[#222222] tabular-nums">
                        {formatRupiah(totalPendapatanKamar)}
                    </p>
                </div>
            </div>

            {kpiBulanan.length === 0 ? (
                <div className="p-10 text-center bg-white border border-[#dddddd] rounded-[14px]">
                    <h2 className="text-[16px] font-semibold text-[#222222]">Belum ada data KPI pada tahun {tahun}</h2>
                    <p className="mt-1 text-[14px] text-[#6a6a6a]">
                        Pilih tahun lain atau tunggu hingga transaksi reservasi tercatat.
                    </p>
                </div>
            ) : (
                <div className="space-y-8">
                    {/* Main Moment Chart + Ranking Side by Side */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <section className="lg:col-span-2 p-5 bg-white border border-[#dddddd] rounded-[14px]">
                            <h2 className="text-[16px] font-semibold text-[#222222] mb-1">
                                Pendapatan kamar bulanan
                            </h2>
                            <p className="text-[12px] text-[#6a6a6a] mb-5">
                                Bulan dengan pendapatan tertinggi ditandai dengan aksen utama.
                            </p>

                            <div className="overflow-x-auto">
                                <svg
                                    viewBox="0 0 640 220"
                                    className="w-full min-w-[480px] h-auto"
                                    role="img"
                                    aria-label="Grafik pendapatan kamar bulanan"
                                >
                                    {[0.25, 0.5, 0.75, 1].map((step) => {
                                        const y = 180 - step * 150;
                                        return (
                                            <line
                                                key={step}
                                                x1={24}
                                                y1={y}
                                                x2={624}
                                                y2={y}
                                                stroke="#dddddd"
                                                strokeDasharray="3 3"
                                            />
                                        );
                                    })}
                                    {kpiBulanan.map((row, idx) => {
                                        const slot = 600 / Math.max(kpiBulanan.length, 1);
                                        const barW = Math.min(32, slot * 0.55);
                                        const x = 24 + idx * slot + (slot - barW) / 2;
                                        const val = Number(row.total_pendapatan_kamar);
                                        const barH = Math.max(4, (val / maxRevenue) * 150);
                                        const y = 180 - barH;
                                        const isPeak = val === maxRevenue;
                                        const bulanLabel = row.periode_bulan.slice(5, 7);

                                        return (
                                            <g key={row.periode_bulan}>
                                                <rect
                                                    x={x}
                                                    y={y}
                                                    width={barW}
                                                    height={barH}
                                                    rx={6}
                                                    fill={isPeak ? '#ff385c' : '#222222'}
                                                    fillOpacity={isPeak ? 1 : 0.75}
                                                >
                                                    <title>{`${row.periode_bulan}: ${formatRupiah(val)} (${row.occupancy_rate_persen}%)`}</title>
                                                </rect>
                                                <text
                                                    x={x + barW / 2}
                                                    y={202}
                                                    textAnchor="middle"
                                                    fontSize="11"
                                                    fill="#6a6a6a"
                                                >
                                                    {bulanLabel}
                                                </text>
                                            </g>
                                        );
                                    })}
                                </svg>
                            </div>
                        </section>

                        {/* Peringkat Tipe Kamar (Window Function RANK()) */}
                        <section className="p-5 bg-white border border-[#dddddd] rounded-[14px]">
                            <h2 className="text-[16px] font-semibold text-[#222222] mb-1">
                                Peringkat tipe kamar
                            </h2>
                            <p className="text-[12px] text-[#6a6a6a] mb-4">
                                Kontribusi pendapatan tahun {tahun}.
                            </p>

                            <div className="space-y-4">
                                {peringkatTipeKamar.map((t) => {
                                    const pct = (Number(t.total_pendapatan) / maxTipeRevenue) * 100;
                                    return (
                                        <div key={t.id} className="space-y-1.5">
                                            <div className="flex items-center justify-between text-[14px]">
                                                <span className="font-medium text-[#222222]">
                                                    #{t.peringkat} {t.nama_tipe}
                                                </span>
                                                <span className="font-semibold text-[#222222] tabular-nums">
                                                    {formatRupiah(t.total_pendapatan)}
                                                </span>
                                            </div>
                                            <div className="h-2 bg-[#f2f2f2] rounded-full overflow-hidden">
                                                <div
                                                    className={`h-full rounded-full ${t.peringkat === 1 ? 'bg-[#ff385c]' : 'bg-[#222222]'}`}
                                                    style={{ width: `${Math.max(4, pct)}%` }}
                                                />
                                            </div>
                                            <p className="text-[12px] text-[#6a6a6a] tabular-nums">
                                                {Number(t.malam_terjual).toLocaleString('id-ID')} malam terjual
                                            </p>
                                        </div>
                                    );
                                })}
                            </div>
                        </section>
                    </div>

                    {/* Tabel KPI Bulanan (v_laporan_kpi_bulanan) */}
                    <section className="bg-white border border-[#dddddd] rounded-[14px] overflow-hidden">
                        <div className="px-5 py-4 border-b border-[#dddddd]">
                            <h2 className="text-[16px] font-semibold text-[#222222]">
                                Rincian KPI per bulan
                            </h2>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-[14px]">
                                <thead>
                                    <tr className="border-b border-[#dddddd] bg-[#f2f2f2]/60 text-[12px] font-semibold text-[#6a6a6a]">
                                        <th className="py-3 px-4">Periode</th>
                                        <th className="py-3 px-4 text-right">Malam terjual</th>
                                        <th className="py-3 px-4 text-right">Occupancy</th>
                                        <th className="py-3 px-4 text-right">ADR</th>
                                        <th className="py-3 px-4 text-right">RevPAR</th>
                                        <th className="py-3 px-4 text-right">Pendapatan kamar</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#dddddd] tabular-nums">
                                    {kpiBulanan.map((row) => (
                                        <tr key={row.periode_bulan} className="hover:bg-[#f2f2f2]/40">
                                            <td className="py-3 px-4 font-medium text-[#222222]">{row.periode_bulan}</td>
                                            <td className="py-3 px-4 text-right text-[#6a6a6a]">{row.total_malam_terjual}</td>
                                            <td className="py-3 px-4 text-right font-medium text-[#222222]">{row.occupancy_rate_persen}%</td>
                                            <td className="py-3 px-4 text-right text-[#222222]">{formatRupiah(row.adr)}</td>
                                            <td className="py-3 px-4 text-right text-[#222222]">{formatRupiah(row.revpar)}</td>
                                            <td className="py-3 px-4 text-right font-semibold text-[#222222]">{formatRupiah(row.total_pendapatan_kamar)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    {/* Recursive CTE & Running Total */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <section className="bg-white border border-[#dddddd] rounded-[14px] overflow-hidden">
                            <div className="px-5 py-4 border-b border-[#dddddd]">
                                <h2 className="text-[16px] font-semibold text-[#222222]">
                                    Pendapatan layanan per kategori induk
                                </h2>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse text-[14px]">
                                    <thead>
                                        <tr className="border-b border-[#dddddd] bg-[#f2f2f2]/60 text-[12px] font-semibold text-[#6a6a6a]">
                                            <th className="py-3 px-4">Kategori induk</th>
                                            <th className="py-3 px-4 text-right">Total qty</th>
                                            <th className="py-3 px-4 text-right">Total pendapatan</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#dddddd] tabular-nums">
                                        {pendapatanLayanan.map((row) => (
                                            <tr key={row.kategori_induk_id}>
                                                <td className="py-3 px-4 font-medium text-[#222222]">{row.kategori_induk}</td>
                                                <td className="py-3 px-4 text-right text-[#6a6a6a]">
                                                    {Number(row.total_qty).toLocaleString('id-ID')}
                                                </td>
                                                <td className="py-3 px-4 text-right font-semibold text-[#222222]">
                                                    {formatRupiah(row.total_pendapatan)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </section>

                        <section className="bg-white border border-[#dddddd] rounded-[14px] overflow-hidden">
                            <div className="px-5 py-4 border-b border-[#dddddd]">
                                <h2 className="text-[16px] font-semibold text-[#222222]">
                                    Pendapatan kumulatif tahunan
                                </h2>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse text-[14px]">
                                    <thead>
                                        <tr className="border-b border-[#dddddd] bg-[#f2f2f2]/60 text-[12px] font-semibold text-[#6a6a6a]">
                                            <th className="py-3 px-4">Bulan</th>
                                            <th className="py-3 px-4 text-right">Bulan berjalan</th>
                                            <th className="py-3 px-4 text-right">Kumulatif</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#dddddd] tabular-nums">
                                        {kumulatifTahunan.map((row) => (
                                            <tr key={row.periode_bulan}>
                                                <td className="py-3 px-4 font-medium text-[#222222]">{row.periode_bulan}</td>
                                                <td className="py-3 px-4 text-right text-[#6a6a6a]">
                                                    {formatRupiah(row.total_pendapatan_kamar)}
                                                </td>
                                                <td className="py-3 px-4 text-right font-semibold text-[#222222]">
                                                    {formatRupiah(row.pendapatan_kumulatif)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
