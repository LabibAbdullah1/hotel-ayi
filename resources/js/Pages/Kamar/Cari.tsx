import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { BedDouble, Calendar, Search, Users, X } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import AppLayout from '@/Components/AppLayout';
import StatusBadge from '@/Components/StatusBadge';
import type { Fasilitas, SharedProps } from '@/types';
import { formatRupiah, formatTanggal } from '@/utils/format';

interface RoomTarif {
    tarif_lengkap: boolean;
    total_estimasi: number;
    rata_per_malam: number;
    rincian: Array<{ tanggal: string; harga: number }>;
}

interface AvailableRoomType {
    id: number;
    kode_tipe: string;
    nama_tipe: string;
    kapasitas_dewasa: number;
    kapasitas_anak: number;
    luas_m2: number;
    deskripsi: string | null;
    jumlah_tersedia: number;
    fasilitas: Fasilitas[];
    estimasi_tarif: RoomTarif;
}

interface CariProps {
    filters: {
        check_in: string;
        check_out: string;
        tipe_kamar_id: number | null;
        dewasa: number | null;
        nights: number;
    };
    dateError: string | null;
    roomTypes: AvailableRoomType[];
    tipeKamarList: Array<{ id: number; kode_tipe: string; nama_tipe: string }>;
    tamuList: Array<{ id: number; nik: string; nama_lengkap: string; no_hp: string }>;
}

export default function Cari({ filters, dateError, roomTypes, tipeKamarList, tamuList }: CariProps) {
    const { props } = usePage<SharedProps>();
    const user = props.auth.user;

    const [checkIn, setCheckIn] = useState(filters.check_in);
    const [checkOut, setCheckOut] = useState(filters.check_out);
    const [tipeId, setTipeId] = useState(filters.tipe_kamar_id ? String(filters.tipe_kamar_id) : '');
    const [dewasa, setDewasa] = useState(filters.dewasa ? String(filters.dewasa) : '');
    const [selectedType, setSelectedType] = useState<AvailableRoomType | null>(null);
    const [tamuOptions, setTamuOptions] = useState(tamuList);
    const [tamuQuery, setTamuQuery] = useState('');

    useEffect(() => {
        if (!user || (user.role !== 'admin' && user.role !== 'resepsionis')) {
            return;
        }
        const timer = window.setTimeout(() => {
            fetch(`/tamu/search?q=${encodeURIComponent(tamuQuery)}`, {
                headers: { Accept: 'application/json' },
            })
                .then((res) => (res.ok ? res.json() : []))
                .then((rows: Array<{ id: number; nik: string; nama_lengkap: string; no_hp: string }>) => {
                    setTamuOptions(rows);
                    if (rows.length > 0 && !rows.some((r) => String(r.id) === bookingForm.data.tamu_id)) {
                        bookingForm.setData('tamu_id', String(rows[0].id));
                    }
                })
                .catch(() => {
                    // Pertahankan daftar terakhir jika jaringan terganggu
                });
        }, 250);

        return () => window.clearTimeout(timer);
    }, [tamuQuery]);

    const bookingForm = useForm({
        tipe_kamar_id: 0,
        tamu_id: tamuList[0]?.id ? String(tamuList[0].id) : '',
        tanggal_check_in: filters.check_in,
        tanggal_check_out: filters.check_out,
        catatan_khusus: '',
    });

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setSelectedType(null);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    const handleSearch = (e: FormEvent) => {
        e.preventDefault();
        const target = user ? '/cari-kamar' : '/ketersediaan';
        router.get(
            target,
            {
                check_in: checkIn,
                check_out: checkOut,
                tipe_kamar_id: tipeId || undefined,
                dewasa: dewasa || undefined,
            },
            { preserveState: true }
        );
    };

    const openBookingModal = (roomType: AvailableRoomType) => {
        bookingForm.setData({
            tipe_kamar_id: roomType.id,
            tamu_id: tamuList[0]?.id ? String(tamuList[0].id) : '',
            tanggal_check_in: filters.check_in,
            tanggal_check_out: filters.check_out,
            catatan_khusus: '',
        });
        setSelectedType(roomType);
    };

    const submitBooking = (e: FormEvent) => {
        e.preventDefault();
        bookingForm.post('/reservasi', {
            onSuccess: () => setSelectedType(null),
        });
    };

    const totalKamarTersedia = roomTypes.reduce((sum, item) => sum + item.jumlah_tersedia, 0);

    return (
        <AppLayout
            title="Cari ketersediaan kamar"
            subtitle={`Menampilkan ${roomTypes.length} tipe kamar (${totalKamarTersedia} kamar tersedia) untuk ${filters.nights} malam (${formatTanggal(filters.check_in)} - ${formatTanggal(filters.check_out)})`}
        >
            <Head title="Cari Kamar - Hotel Ayi" />

            {dateError && (
                <div role="alert" className="mb-6 px-4 py-3 rounded-[8px] border border-[#f5c2c7] bg-[#fff0f2] text-[#b00020] text-[14px]">
                    {dateError}
                </div>
            )}

            {/* Floating Search Bar */}
            <form
                onSubmit={handleSearch}
                className="mb-8 p-4 md:p-2 md:pl-5 bg-white border border-[#dddddd] rounded-[14px] md:rounded-[32px] shadow-search grid grid-cols-1 md:grid-cols-[1fr_1fr_1fr_140px_auto] gap-3 md:gap-2 items-center"
            >
                <div className="px-2">
                    <label htmlFor="check_in" className="block text-[12px] font-semibold text-[#222222]">
                        Check-in
                    </label>
                    <input
                        id="check_in"
                        type="date"
                        value={checkIn}
                        onChange={(e) => setCheckIn(e.target.value)}
                        required
                        className="w-full min-h-[36px] text-[14px] tabular-nums text-[#222222] bg-transparent border-0 focus:outline-none"
                    />
                </div>

                <div className="px-2 md:border-l md:border-[#dddddd] md:pl-4">
                    <label htmlFor="check_out" className="block text-[12px] font-semibold text-[#222222]">
                        Check-out
                    </label>
                    <input
                        id="check_out"
                        type="date"
                        value={checkOut}
                        onChange={(e) => setCheckOut(e.target.value)}
                        required
                        className="w-full min-h-[36px] text-[14px] tabular-nums text-[#222222] bg-transparent border-0 focus:outline-none"
                    />
                </div>

                <div className="px-2 md:border-l md:border-[#dddddd] md:pl-4">
                    <label htmlFor="tipe_kamar_id" className="block text-[12px] font-semibold text-[#222222]">
                        Tipe kamar
                    </label>
                    <select
                        id="tipe_kamar_id"
                        value={tipeId}
                        onChange={(e) => setTipeId(e.target.value)}
                        className="w-full min-h-[36px] text-[14px] text-[#222222] bg-transparent border-0 focus:outline-none"
                    >
                        <option value="">Semua tipe</option>
                        {tipeKamarList.map((t) => (
                            <option key={t.id} value={t.id}>
                                {t.nama_tipe}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="px-2 md:border-l md:border-[#dddddd] md:pl-4">
                    <label htmlFor="dewasa" className="block text-[12px] font-semibold text-[#222222]">
                        Tamu dewasa
                    </label>
                    <input
                        id="dewasa"
                        type="number"
                        min={1}
                        max={6}
                        placeholder="Semua"
                        value={dewasa}
                        onChange={(e) => setDewasa(e.target.value)}
                        className="w-full min-h-[36px] text-[14px] tabular-nums text-[#222222] bg-transparent border-0 focus:outline-none"
                    />
                </div>

                <button
                    type="submit"
                    aria-label="Cari kamar tersedia"
                    className="inline-flex items-center justify-center gap-2 min-h-[48px] md:w-[48px] md:h-[48px] px-5 md:px-0 bg-[#ff385c] hover:bg-[#e00b41] text-white rounded-[8px] md:rounded-full transition-colors"
                >
                    <Search size={18} strokeWidth={2} aria-hidden="true" />
                    <span className="md:hidden text-[14px] font-semibold">Cari kamar</span>
                </button>
            </form>

            {/* Grouped Results Grid */}
            {roomTypes.length === 0 ? (
                <div className="p-10 text-center bg-white border border-[#dddddd] rounded-[14px]">
                    <BedDouble size={28} strokeWidth={1.5} className="mx-auto text-[#6a6a6a] mb-3" aria-hidden="true" />
                    <h2 className="text-[16px] font-semibold text-[#222222]">Tidak ada kamar tersedia</h2>
                    <p className="mt-1 text-[14px] text-[#6a6a6a]">
                        Semua kamar pada tanggal atau filter yang dipilih sedang terisi atau belum siap huni.
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {roomTypes.map((roomType) => (
                        <article
                            key={roomType.id}
                            className="flex flex-col justify-between p-6 bg-white border border-[#dddddd] rounded-[14px] shadow-card"
                        >
                            <div>
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <p className="text-[12px] text-[#6a6a6a] tabular-nums">
                                            Kode {roomType.kode_tipe} · {roomType.luas_m2} m²
                                        </p>
                                        <h2 className="mt-0.5 text-[18px] font-semibold text-[#222222]">
                                            {roomType.nama_tipe}
                                        </h2>
                                    </div>
                                    <StatusBadge
                                        status="tersedia"
                                        label={`${roomType.jumlah_tersedia} kamar tersedia`}
                                    />
                                </div>

                                {roomType.deskripsi && (
                                    <p className="mt-2.5 text-[14px] text-[#6a6a6a] leading-[1.5]">
                                        {roomType.deskripsi}
                                    </p>
                                )}

                                <div className="mt-4 flex flex-wrap items-center gap-4 text-[12px] text-[#6a6a6a] tabular-nums">
                                    <span className="inline-flex items-center gap-1.5">
                                        <Users size={15} strokeWidth={1.5} aria-hidden="true" />
                                        {roomType.kapasitas_dewasa} dewasa, {roomType.kapasitas_anak} anak
                                    </span>
                                    <span>Nomor kamar dialokasikan otomatis saat pemesanan</span>
                                </div>

                                {roomType.fasilitas.length > 0 && (
                                    <div className="mt-4 flex flex-wrap gap-1.5">
                                        {roomType.fasilitas.map((f) => (
                                            <span
                                                key={f.id}
                                                className="px-2.5 py-1 text-[12px] text-[#222222] bg-[#f2f2f2] rounded-[8px]"
                                            >
                                                {f.nama_fasilitas}
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="mt-6 pt-4 border-t border-[#dddddd] flex items-end justify-between gap-4">
                                <div>
                                    {roomType.estimasi_tarif.tarif_lengkap ? (
                                        <>
                                            <p className="text-[16px] font-semibold text-[#222222] tabular-nums">
                                                {formatRupiah(roomType.estimasi_tarif.rata_per_malam)}
                                                <span className="text-[12px] font-normal text-[#6a6a6a]"> / malam</span>
                                            </p>
                                            <p className="text-[12px] text-[#6a6a6a] tabular-nums">
                                                Total {filters.nights} malam: {formatRupiah(roomType.estimasi_tarif.total_estimasi)}
                                            </p>
                                        </>
                                    ) : (
                                        <p className="text-[12px] text-[#b00020]">
                                            Tarif musim belum dikonfigurasi
                                        </p>
                                    )}
                                </div>

                                {user ? (
                                    user.role === 'manager' ? null : (
                                        <button
                                            type="button"
                                            disabled={!roomType.estimasi_tarif.tarif_lengkap}
                                            onClick={() => openBookingModal(roomType)}
                                            className="min-h-[44px] px-5 text-[14px] font-semibold text-white bg-[#ff385c] hover:bg-[#e00b41] disabled:bg-[#dddddd] rounded-[8px] transition-colors shrink-0"
                                        >
                                            Pesan kamar
                                        </button>
                                    )
                                ) : (
                                    <Link
                                        href="/login"
                                        className="inline-flex items-center justify-center min-h-[44px] px-5 text-[14px] font-semibold text-white bg-[#ff385c] hover:bg-[#e00b41] rounded-[8px] transition-colors shrink-0"
                                    >
                                        Masuk untuk pesan
                                    </Link>
                                )}
                            </div>
                        </article>
                    ))}
                </div>
            )}

            {/* Modal Konfirmasi Booking */}
            {selectedType && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" role="dialog" aria-modal="true" aria-label="Konfirmasi pemesanan kamar">
                    <div className="w-full max-w-[520px] max-h-[90vh] overflow-y-auto bg-white rounded-[14px] border border-[#dddddd] shadow-popover p-6">
                        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#dddddd]">
                            <div>
                                <h2 className="text-[18px] font-semibold text-[#222222]">
                                    Pesan {selectedType.nama_tipe}
                                </h2>
                                <p className="text-[14px] text-[#6a6a6a] tabular-nums">
                                    {selectedType.jumlah_tersedia} kamar tersedia · {filters.nights} malam
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedType(null)}
                                aria-label="Tutup modal"
                                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[8px] hover:bg-[#f2f2f2]"
                            >
                                <X size={18} strokeWidth={1.5} aria-hidden="true" />
                            </button>
                        </div>

                        <form onSubmit={submitBooking} className="mt-4 space-y-4">
                            <div className="flex items-center gap-2 text-[14px] text-[#222222] bg-[#f2f2f2] px-4 py-3 rounded-[8px] tabular-nums">
                                <Calendar size={16} strokeWidth={1.5} className="text-[#6a6a6a]" aria-hidden="true" />
                                <span>
                                    {formatTanggal(filters.check_in)} hingga {formatTanggal(filters.check_out)}
                                </span>
                            </div>

                            <p className="text-[12px] text-[#6a6a6a]">
                                Nomor kamar fisik akan dipilihkan otomatis dari unit yang tersedia secara berurutan.
                            </p>

                            {user && (user.role === 'admin' || user.role === 'resepsionis') && (
                                <div className="space-y-2">
                                    <label htmlFor="tamu_search" className="block text-[14px] font-medium text-[#222222]">
                                        Cari & pilih tamu
                                    </label>
                                    <input
                                        id="tamu_search"
                                        type="text"
                                        value={tamuQuery}
                                        onChange={(e) => setTamuQuery(e.target.value)}
                                        placeholder="Ketik nama, NIK, atau nomor HP tamu"
                                        className="w-full min-h-[40px] px-3 text-[14px] text-[#222222] bg-white border border-[#dddddd] rounded-[8px]"
                                    />
                                    <select
                                        id="tamu_id"
                                        aria-label="Pilih tamu"
                                        value={bookingForm.data.tamu_id}
                                        onChange={(e) => bookingForm.setData('tamu_id', e.target.value)}
                                        required
                                        className="w-full min-h-[44px] px-3 text-[14px] text-[#222222] bg-white border border-[#dddddd] rounded-[8px]"
                                    >
                                        <option value="">Pilih tamu...</option>
                                        {tamuOptions.map((t) => (
                                            <option key={t.id} value={t.id}>
                                                {t.nama_lengkap} ({t.nik})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <div>
                                <p className="text-[14px] font-medium text-[#222222] mb-2">Rincian tarif musim per malam</p>
                                <div className="border border-[#dddddd] rounded-[8px] divide-y divide-[#dddddd]">
                                    {selectedType.estimasi_tarif.rincian.map((r) => (
                                        <div key={r.tanggal} className="flex items-center justify-between px-3 py-2 text-[14px] tabular-nums">
                                            <span className="text-[#6a6a6a]">{formatTanggal(r.tanggal)}</span>
                                            <span className="font-medium text-[#222222]">{formatRupiah(r.harga)}</span>
                                        </div>
                                    ))}
                                    <div className="flex items-center justify-between px-3 py-2.5 bg-[#f2f2f2] text-[14px] font-semibold tabular-nums">
                                        <span>Total estimasi kamar</span>
                                        <span>{formatRupiah(selectedType.estimasi_tarif.total_estimasi)}</span>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label htmlFor="catatan_khusus" className="block text-[14px] font-medium text-[#222222] mb-1.5">
                                    Catatan khusus (opsional)
                                </label>
                                <textarea
                                    id="catatan_khusus"
                                    rows={2}
                                    value={bookingForm.data.catatan_khusus}
                                    onChange={(e) => bookingForm.setData('catatan_khusus', e.target.value)}
                                    placeholder="Misal: kamar jauh dari lift atau permintaan bantal tambahan"
                                    className="w-full p-3 text-[14px] text-[#222222] bg-white border border-[#dddddd] rounded-[8px]"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setSelectedType(null)}
                                    className="min-h-[44px] px-4 text-[14px] font-medium text-[#222222] bg-white border border-[#dddddd] hover:bg-[#f2f2f2] rounded-[8px]"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={bookingForm.processing}
                                    className="min-h-[44px] px-5 text-[14px] font-semibold text-white bg-[#ff385c] hover:bg-[#e00b41] disabled:bg-[#dddddd] rounded-[8px]"
                                >
                                    {bookingForm.processing ? 'Memproses...' : 'Konfirmasi reservasi'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
