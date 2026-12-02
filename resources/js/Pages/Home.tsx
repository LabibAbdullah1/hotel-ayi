import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    BedDouble,
    CalendarRange,
    Check,
    Coffee,
    Droplets,
    Menu,
    Search,
    Sun,
    Tv,
    Users,
    Wind,
    Wifi,
    X,
} from 'lucide-react';
import { type ComponentType, type FormEvent, useEffect, useState } from 'react';
import FlashAlert from '@/Components/FlashAlert';
import StatusBadge from '@/Components/StatusBadge';
import type { Fasilitas, Musim, SharedProps } from '@/types';
import { formatRupiah, formatTanggal } from '@/utils/format';

interface CatalogTipeKamar {
    id: number;
    kode_tipe: string;
    nama_tipe: string;
    kapasitas_dewasa: number;
    kapasitas_anak: number;
    luas_m2: number;
    deskripsi: string | null;
    kamar_tersedia_count: number;
    harga_aktif: number;
    harga_min: number;
    harga_max: number;
    fasilitas: Fasilitas[];
}

interface LayananItem {
    id: number;
    nama_layanan: string;
    sub_kategori: string;
    satuan: string;
    harga_satuan: number;
}

interface LayananGroup {
    kategori_induk: string;
    items: LayananItem[];
}

interface HomeProps {
    defaultDates: {
        check_in: string;
        check_out: string;
    };
    musimAktif: Musim | null;
    tipeKamarList: CatalogTipeKamar[];
    fasilitasList: Fasilitas[];
    layananGrouped: LayananGroup[];
    musimMendatang: Musim[];
}

const FACILITY_ICONS: Record<string, ComponentType<{ size?: number; strokeWidth?: number; className?: string }>> = {
    wifi: Wifi,
    wind: Wind,
    tv: Tv,
    coffee: Coffee,
    droplet: Droplets,
    sun: Sun,
};

const GALLERY_IMAGES = [
    { src: '/img/lobby hotel.jpeg', title: 'Lobi resepsionis', alt: 'Area lobi dan meja resepsionis Hotel Ayi' },
    { src: '/img/kolam renang.jpg', title: 'Kolam renang', alt: 'Fasilitas kolam renang Hotel Ayi' },
    { src: '/img/ruang makan.jpeg', title: 'Ruang makan', alt: 'Area restoran dan ruang makan Hotel Ayi' },
    { src: '/img/kamar tidur.jpg', title: 'Kamar Tidur', alt: 'Fasilitas kamar tidur Hotel Ayi' },
    { src: '/img/kamar mandi.jpg', title: 'Kamar mandi', alt: 'Fasilitas kamar mandi modern Hotel Ayi' },
];

export default function Home({
    defaultDates,
    musimAktif,
    tipeKamarList,
    fasilitasList,
    layananGrouped,
    musimMendatang,
}: HomeProps) {
    const { props } = usePage<SharedProps>();
    const user = props.auth?.user ?? null;

    const [checkIn, setCheckIn] = useState(defaultDates.check_in);
    const [checkOut, setCheckOut] = useState(defaultDates.check_out);
    const [tipeId, setTipeId] = useState('');
    const [dewasa, setDewasa] = useState('');
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setMobileMenuOpen(false);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    const searchTarget = user && user.role !== 'manager' ? '/cari-kamar' : '/ketersediaan';

    const handleSearch = (e: FormEvent) => {
        e.preventDefault();
        router.get(searchTarget, {
            check_in: checkIn,
            check_out: checkOut,
            tipe_kamar_id: tipeId || undefined,
            dewasa: dewasa || undefined,
        });
    };

    const dashboardHref =
        user?.role === 'admin' || user?.role === 'manager'
            ? '/laporan/kpi'
            : user?.role === 'resepsionis'
              ? '/reservasi'
              : '/cari-kamar';

    return (
        <div className="min-h-screen bg-white text-[#222222] flex flex-col">
            <Head title="Hotel Ayi - Katalog Kamar dan Fasilitas" />
            <FlashAlert />

            {/* Header */}
            <header className="sticky top-0 z-30 bg-white border-b border-[#dddddd]">
                <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
                    <Link href="/" className="flex items-center gap-2 text-[#222222] font-semibold text-[18px]">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#ff385c]" aria-hidden="true" />
                        <span>Hotel Ayi</span>
                    </Link>

                    <nav aria-label="Navigasi katalog" className="hidden md:flex items-center gap-6 text-[14px]">
                        <a href="#katalog-kamar" className="text-[#6a6a6a] hover:text-[#222222] transition-colors">
                            Tipe kamar
                        </a>
                        <a href="#fasilitas-layanan" className="text-[#6a6a6a] hover:text-[#222222] transition-colors">
                            Fasilitas dan layanan
                        </a>
                        <a href="#tarif-musim" className="text-[#6a6a6a] hover:text-[#222222] transition-colors">
                            Musim dan tarif
                        </a>
                        <Link href={searchTarget} className="text-[#6a6a6a] hover:text-[#222222] transition-colors">
                            Cek ketersediaan
                        </Link>
                    </nav>

                    <div className="hidden md:flex items-center gap-2">
                        {user ? (
                            <Link
                                href={dashboardHref}
                                className="inline-flex items-center justify-center min-h-[44px] px-5 text-[14px] font-semibold text-white bg-[#ff385c] hover:bg-[#e00b41] rounded-[8px] transition-colors"
                            >
                                Buka panel
                            </Link>
                        ) : (
                            <>
                                <Link
                                    href="/login"
                                    className="inline-flex items-center justify-center min-h-[44px] px-4 text-[14px] font-medium text-[#222222] rounded-[8px] hover:bg-[#f2f2f2] transition-colors"
                                >
                                    Masuk
                                </Link>
                                <Link
                                    href="/register"
                                    className="inline-flex items-center justify-center min-h-[44px] px-5 text-[14px] font-semibold text-white bg-[#ff385c] hover:bg-[#e00b41] rounded-[8px] transition-colors"
                                >
                                    Daftar tamu
                                </Link>
                            </>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={() => setMobileMenuOpen(true)}
                        aria-label="Buka menu navigasi"
                        className="md:hidden inline-flex items-center gap-2 min-h-[44px] px-3 text-[14px] font-medium text-[#222222] border border-[#dddddd] rounded-[8px] hover:bg-[#f2f2f2]"
                    >
                        <Menu size={18} strokeWidth={1.5} aria-hidden="true" />
                        <span>Menu</span>
                    </button>
                </div>
            </header>

            {/* Mobile Drawer */}
            {mobileMenuOpen && (
                <div className="md:hidden fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label="Menu navigasi">
                    <div className="fixed inset-0 bg-black/40" onClick={() => setMobileMenuOpen(false)} />
                    <div className="relative z-10 w-[280px] max-w-[85vw] bg-white h-full flex flex-col border-r border-[#dddddd] shadow-popover p-4">
                        <div className="flex items-center justify-between pb-4 border-b border-[#dddddd]">
                            <span className="font-semibold text-[16px]">Hotel Ayi</span>
                            <button
                                type="button"
                                onClick={() => setMobileMenuOpen(false)}
                                aria-label="Tutup menu"
                                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[8px] hover:bg-[#f2f2f2]"
                            >
                                <X size={18} strokeWidth={1.5} aria-hidden="true" />
                            </button>
                        </div>
                        <nav className="flex-1 py-4 space-y-2 text-[14px]">
                            <a
                                href="#katalog-kamar"
                                onClick={() => setMobileMenuOpen(false)}
                                className="flex items-center min-h-[44px] px-3 rounded-[8px] hover:bg-[#f2f2f2]"
                            >
                                Tipe kamar
                            </a>
                            <a
                                href="#fasilitas-layanan"
                                onClick={() => setMobileMenuOpen(false)}
                                className="flex items-center min-h-[44px] px-3 rounded-[8px] hover:bg-[#f2f2f2]"
                            >
                                Fasilitas dan layanan
                            </a>
                            <a
                                href="#tarif-musim"
                                onClick={() => setMobileMenuOpen(false)}
                                className="flex items-center min-h-[44px] px-3 rounded-[8px] hover:bg-[#f2f2f2]"
                            >
                                Musim dan tarif
                            </a>
                            <Link
                                href={searchTarget}
                                className="flex items-center min-h-[44px] px-3 rounded-[8px] hover:bg-[#f2f2f2]"
                            >
                                Cek ketersediaan
                            </Link>
                        </nav>
                        <div className="pt-4 border-t border-[#dddddd] space-y-2">
                            {user ? (
                                <Link
                                    href={dashboardHref}
                                    className="flex items-center justify-center min-h-[44px] px-4 text-[14px] font-semibold text-white bg-[#ff385c] rounded-[8px]"
                                >
                                    Buka panel
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href="/login"
                                        className="flex items-center justify-center min-h-[44px] px-4 text-[14px] font-medium border border-[#dddddd] rounded-[8px]"
                                    >
                                        Masuk
                                    </Link>
                                    <Link
                                        href="/register"
                                        className="flex items-center justify-center min-h-[44px] px-4 text-[14px] font-semibold text-white bg-[#ff385c] rounded-[8px]"
                                    >
                                        Daftar tamu
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}

            <main className="flex-1">
                {/* Hero Section with Fixed Background & Contrast Gradient */}
                <section
                    className="relative bg-cover bg-center bg-scroll md:bg-fixed border-b border-[#dddddd]"
                    style={{ backgroundImage: "url('/img/hotel.jpg')" }}
                >
                    <div
                        className="absolute inset-0"
                        style={{
                            background:
                                'linear-gradient(180deg, rgba(18, 18, 18, 0.68) 0%, rgba(18, 18, 18, 0.54) 55%, rgba(18, 18, 18, 0.78) 100%)',
                        }}
                        aria-hidden="true"
                    />

                    <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 sm:pt-14 sm:pb-16">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                            <div className="lg:col-span-7 space-y-5">
                                <h1 className="text-[28px] sm:text-[36px] font-semibold text-white leading-[1.2]">
                                    Jelajahi kamar dan fasilitas sebelum memesan
                                </h1>
                                <p className="text-[16px] text-white/90 leading-[1.5] max-w-[580px]">
                                    Bandingkan tipe kamar, kapasitas tamu, layanan tambahan, serta tarif musim yang berlaku secara transparan sebelum Anda menentukan tanggal menginap.
                                </p>
                                <div className="flex flex-wrap items-center gap-3 pt-1">
                                    <Link
                                        href={searchTarget}
                                        className="inline-flex items-center justify-center min-h-[48px] px-6 text-[14px] font-semibold text-white bg-[#ff385c] hover:bg-[#e00b41] rounded-[8px] transition-colors"
                                    >
                                        Cek kamar tersedia
                                    </Link>
                                    <a
                                        href="#katalog-kamar"
                                        className="inline-flex items-center justify-center min-h-[48px] px-5 text-[14px] font-medium text-[#222222] bg-white hover:bg-[#f2f2f2] rounded-[8px] transition-colors"
                                    >
                                        Lihat katalog kamar
                                    </a>
                                </div>
                            </div>

                            {/* Reception Rate Card Moment */}
                            <div className="lg:col-span-5">
                                <div className="p-6 bg-white border border-[#dddddd] rounded-[14px] shadow-popover space-y-4">
                                    <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#dddddd]">
                                        <div>
                                            <p className="text-[12px] text-[#6a6a6a]">Tarif berlaku saat ini</p>
                                            <h2 className="text-[16px] font-semibold text-[#222222]">
                                                {musimAktif ? musimAktif.nama_musim : 'Daftar tarif reguler'}
                                            </h2>
                                        </div>
                                        {musimAktif && (
                                            <StatusBadge status={musimAktif.jenis_musim} label={musimAktif.jenis_musim.toUpperCase()} />
                                        )}
                                    </div>

                                    {musimAktif && (
                                        <p className="text-[12px] text-[#6a6a6a] tabular-nums">
                                            Periode: {formatTanggal(musimAktif.tanggal_mulai)} - {formatTanggal(musimAktif.tanggal_selesai)}
                                        </p>
                                    )}

                                    <div className="divide-y divide-[#dddddd]">
                                        {tipeKamarList.map((t) => (
                                            <div key={t.id} className="py-2.5 flex items-center justify-between gap-3 text-[14px]">
                                                <div>
                                                    <p className="font-medium text-[#222222]">{t.nama_tipe}</p>
                                                    <p className="text-[12px] text-[#6a6a6a] tabular-nums">
                                                        {t.luas_m2} m² · Maks {t.kapasitas_dewasa} dewasa
                                                    </p>
                                                </div>
                                                <p className="font-semibold text-[#222222] tabular-nums">
                                                    {formatRupiah(t.harga_aktif)}
                                                    <span className="text-[12px] font-normal text-[#6a6a6a]"> / malam</span>
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Floating Search Bar */}
                        <form
                            onSubmit={handleSearch}
                            className="mt-10 p-4 md:p-2 md:pl-5 bg-white border border-[#dddddd] rounded-[14px] md:rounded-[32px] shadow-search grid grid-cols-1 md:grid-cols-[1fr_1fr_1fr_140px_auto] gap-3 md:gap-2 items-center"
                        >
                            <div className="px-2">
                                <label htmlFor="hero_check_in" className="block text-[12px] font-semibold text-[#222222]">
                                    Check-in
                                </label>
                                <input
                                    id="hero_check_in"
                                    type="date"
                                    value={checkIn}
                                    onChange={(e) => setCheckIn(e.target.value)}
                                    required
                                    className="w-full min-h-[36px] text-[14px] tabular-nums text-[#222222] bg-transparent border-0 focus:outline-none"
                                />
                            </div>

                            <div className="px-2 md:border-l md:border-[#dddddd] md:pl-4">
                                <label htmlFor="hero_check_out" className="block text-[12px] font-semibold text-[#222222]">
                                    Check-out
                                </label>
                                <input
                                    id="hero_check_out"
                                    type="date"
                                    value={checkOut}
                                    onChange={(e) => setCheckOut(e.target.value)}
                                    required
                                    className="w-full min-h-[36px] text-[14px] tabular-nums text-[#222222] bg-transparent border-0 focus:outline-none"
                                />
                            </div>

                            <div className="px-2 md:border-l md:border-[#dddddd] md:pl-4">
                                <label htmlFor="hero_tipe" className="block text-[12px] font-semibold text-[#222222]">
                                    Tipe kamar
                                </label>
                                <select
                                    id="hero_tipe"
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
                                <label htmlFor="hero_dewasa" className="block text-[12px] font-semibold text-[#222222]">
                                    Tamu dewasa
                                </label>
                                <input
                                    id="hero_dewasa"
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
                    </div>
                </section>

                {/* Section 1: Katalog Tipe Kamar */}
                <section id="katalog-kamar" className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 border-b border-[#dddddd]">
                    <div className="mb-6">
                        <h2 className="text-[20px] font-semibold text-[#222222]">Katalog tipe kamar</h2>
                        <p className="mt-1 text-[14px] text-[#6a6a6a]">
                            Pilih kategori kamar sesuai kapasitas dan kebutuhan ruang Anda.
                        </p>
                    </div>

                    {tipeKamarList.length === 0 ? (
                        <div className="p-8 text-center border border-[#dddddd] rounded-[14px]">
                            <BedDouble size={24} strokeWidth={1.5} className="mx-auto text-[#6a6a6a] mb-2" aria-hidden="true" />
                            <p className="text-[14px] text-[#6a6a6a]">Katalog tipe kamar belum tersedia.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {tipeKamarList.map((tipe) => (
                                <article
                                    key={tipe.id}
                                    className="p-6 bg-white border border-[#dddddd] rounded-[14px] shadow-card flex flex-col justify-between"
                                >
                                    <div>
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <p className="text-[12px] text-[#6a6a6a] tabular-nums">
                                                    {tipe.kode_tipe} · {tipe.kamar_tersedia_count} kamar siap huni
                                                </p>
                                                <h3 className="mt-0.5 text-[18px] font-semibold text-[#222222]">
                                                    {tipe.nama_tipe}
                                                </h3>
                                            </div>
                                            <span className="px-2.5 py-1 text-[12px] font-medium text-[#222222] bg-[#f2f2f2] rounded-[8px] tabular-nums">
                                                {tipe.luas_m2} m²
                                            </span>
                                        </div>

                                        {tipe.deskripsi && (
                                            <p className="mt-3 text-[14px] text-[#6a6a6a] leading-[1.5]">
                                                {tipe.deskripsi}
                                            </p>
                                        )}

                                        <div className="mt-4 flex items-center gap-2 text-[13px] text-[#222222] tabular-nums">
                                            <Users size={16} strokeWidth={1.5} className="text-[#6a6a6a]" aria-hidden="true" />
                                            <span>
                                                Kapasitas {tipe.kapasitas_dewasa} dewasa, {tipe.kapasitas_anak} anak
                                            </span>
                                        </div>

                                        {tipe.fasilitas.length > 0 && (
                                            <div className="mt-4 flex flex-wrap gap-2">
                                                {tipe.fasilitas.map((f) => {
                                                    const Icon = (f.ikon && FACILITY_ICONS[f.ikon]) || Check;
                                                    return (
                                                        <span
                                                            key={f.id}
                                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] text-[#222222] bg-[#f2f2f2] rounded-[8px]"
                                                        >
                                                            <Icon size={14} strokeWidth={1.5} className="text-[#6a6a6a]" aria-hidden="true" />
                                                            <span>{f.nama_fasilitas}</span>
                                                        </span>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>

                                    <div className="mt-6 pt-4 border-t border-[#dddddd] flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                                        <div>
                                            <p className="text-[16px] font-semibold text-[#222222] tabular-nums">
                                                {formatRupiah(tipe.harga_aktif)}
                                                <span className="text-[12px] font-normal text-[#6a6a6a]"> / malam saat ini</span>
                                            </p>
                                            <p className="text-[12px] text-[#6a6a6a] tabular-nums">
                                                Rentang tarif musim: {formatRupiah(tipe.harga_min)} - {formatRupiah(tipe.harga_max)}
                                            </p>
                                        </div>

                                        <Link
                                            href={`${searchTarget}?check_in=${defaultDates.check_in}&check_out=${defaultDates.check_out}&tipe_kamar_id=${tipe.id}`}
                                            className="inline-flex items-center justify-center min-h-[44px] px-5 text-[14px] font-semibold text-white bg-[#ff385c] hover:bg-[#e00b41] rounded-[8px] transition-colors shrink-0"
                                        >
                                            Cek ketersediaan
                                        </Link>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </section>

                {/* Section 2: Fasilitas & Layanan Tambahan */}
                <section id="fasilitas-layanan" className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 border-b border-[#dddddd]">
                    <div className="mb-6">
                        <h2 className="text-[20px] font-semibold text-[#222222]">Fasilitas kamar dan layanan tambahan</h2>
                        <p className="mt-1 text-[14px] text-[#6a6a6a]">
                            Fasilitas standar di kamar serta layanan tambahan yang dapat dipesan sebelum maupun selama menginap.
                        </p>
                    </div>

                    {/* Galeri Area & Fasilitas Hotel */}
                    <div className="mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                        {GALLERY_IMAGES.map((item) => (
                            <figure key={item.src} className="space-y-2">
                                <img
                                    src={item.src}
                                    alt={item.alt}
                                    width={600}
                                    height={450}
                                    loading="lazy"
                                    className="w-full aspect-[4/3] object-cover rounded-[14px]"
                                />
                                <figcaption className="text-[14px] font-medium text-[#222222]">
                                    {item.title}
                                </figcaption>
                            </figure>
                        ))}
                    </div>

                    {/* Fasilitas Master */}
                    {fasilitasList.length > 0 && (
                        <div className="mb-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                            {fasilitasList.map((f) => {
                                const Icon = (f.ikon && FACILITY_ICONS[f.ikon]) || Check;
                                return (
                                    <div
                                        key={f.id}
                                        className="p-4 bg-[#f2f2f2]/70 border border-[#dddddd] rounded-[14px] flex flex-col gap-2"
                                    >
                                        <Icon size={18} strokeWidth={1.5} className="text-[#222222]" aria-hidden="true" />
                                        <span className="text-[13px] font-medium text-[#222222] leading-[1.3]">
                                            {f.nama_fasilitas}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* Layanan Tambahan per Kategori Induk */}
                    {layananGrouped.length > 0 && (
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            {layananGrouped.map((group) => (
                                <div key={group.kategori_induk} className="p-5 bg-white border border-[#dddddd] rounded-[14px]">
                                    <h3 className="text-[16px] font-semibold text-[#222222] pb-3 border-b border-[#dddddd]">
                                        {group.kategori_induk}
                                    </h3>
                                    <div className="divide-y divide-[#dddddd]">
                                        {group.items.map((item) => (
                                            <div key={item.id} className="py-3 flex items-start justify-between gap-3 text-[14px]">
                                                <div>
                                                    <p className="font-medium text-[#222222]">{item.nama_layanan}</p>
                                                    <p className="text-[12px] text-[#6a6a6a]">{item.sub_kategori}</p>
                                                </div>
                                                <p className="font-semibold text-[#222222] tabular-nums whitespace-nowrap">
                                                    {formatRupiah(item.harga_satuan)}
                                                    <span className="text-[12px] font-normal text-[#6a6a6a]"> / {item.satuan}</span>
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* Section 3: Musim & Tarif */}
                <section id="tarif-musim" className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
                    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
                        <div>
                            <h2 className="text-[20px] font-semibold text-[#222222]">Kalender musim dan tarif dinamis</h2>
                            <p className="mt-1 text-[14px] text-[#6a6a6a]">
                                Apabila masa menginap melewati pergantian musim, tarif dihitung per malam sesuai musim pada tanggal tersebut.
                            </p>
                        </div>
                        <CalendarRange size={20} strokeWidth={1.5} className="text-[#6a6a6a] hidden sm:block" aria-hidden="true" />
                    </div>

                    {musimMendatang.length > 0 && (
                        <div className="bg-white border border-[#dddddd] rounded-[14px] overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse text-[14px]">
                                    <thead>
                                        <tr className="border-b border-[#dddddd] bg-[#f2f2f2]/60 text-[12px] font-semibold text-[#6a6a6a]">
                                            <th className="py-3 px-4">Periode musim</th>
                                            <th className="py-3 px-4">Kategori</th>
                                            <th className="py-3 px-4">Tanggal berlaku</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#dddddd]">
                                        {musimMendatang.map((m) => (
                                            <tr key={m.id}>
                                                <td className="py-3 px-4 font-medium text-[#222222]">{m.nama_musim}</td>
                                                <td className="py-3 px-4">
                                                    <StatusBadge status={m.jenis_musim} label={m.jenis_musim.toUpperCase()} />
                                                </td>
                                                <td className="py-3 px-4 tabular-nums text-[#6a6a6a]">
                                                    {formatTanggal(m.tanggal_mulai)} - {formatTanggal(m.tanggal_selesai)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </section>
            </main>

            <footer className="border-t border-[#dddddd] bg-[#f2f2f2]/40">
                <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-[13px] text-[#6a6a6a]">
                    <p>Hotel Ayi · Sistem Reservasi Hotel Bintang 3</p>
                    <div className="flex flex-wrap items-center gap-4">
                        <Link href={searchTarget} className="hover:text-[#222222]">
                            Cek ketersediaan
                        </Link>
                        {!user && (
                            <>
                                <Link href="/login" className="hover:text-[#222222]">
                                    Masuk
                                </Link>
                                <Link href="/register" className="hover:text-[#222222]">
                                    Daftar tamu
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </footer>
        </div>
    );
}
