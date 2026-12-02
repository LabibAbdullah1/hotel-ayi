import { Link, usePage } from '@inertiajs/react';
import FlashAlert from '@/Components/FlashAlert';
import {
    BarChart3,
    BedDouble,
    CalendarRange,
    ClipboardList,
    ConciergeBell,
    DoorOpen,
    FileClock,
    LogOut,
    Menu,
    Search,
    UserCheck,
    Users,
    X,
} from 'lucide-react';
import { type ComponentType, type ReactNode, useEffect, useState } from 'react';
import type { SharedProps, UserRole } from '@/types';
import { labelRole } from '@/utils/format';

interface AppLayoutProps {
    title: string;
    subtitle?: string;
    actions?: ReactNode;
    children: ReactNode;
}

interface NavItem {
    label: string;
    href: string;
    icon: ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
    roles: UserRole[];
    section: 'utama' | 'laporan' | 'master';
}

const NAV_ITEMS: NavItem[] = [
    {
        label: 'Cari kamar',
        href: '/cari-kamar',
        icon: Search,
        roles: ['admin', 'resepsionis', 'tamu'],
        section: 'utama',
    },
    {
        label: 'Reservasi',
        href: '/reservasi',
        icon: ClipboardList,
        roles: ['admin', 'resepsionis', 'tamu'],
        section: 'utama',
    },
    {
        label: 'Data tamu',
        href: '/tamu',
        icon: Users,
        roles: ['admin', 'resepsionis', 'manager'],
        section: 'utama',
    },
    {
        label: 'Profil tamu',
        href: '/profil-tamu',
        icon: UserCheck,
        roles: ['tamu'],
        section: 'utama',
    },
    {
        label: 'Laporan KPI',
        href: '/laporan/kpi',
        icon: BarChart3,
        roles: ['admin', 'manager'],
        section: 'laporan',
    },
    {
        label: 'Audit log',
        href: '/laporan/audit-log',
        icon: FileClock,
        roles: ['admin', 'manager'],
        section: 'laporan',
    },
    {
        label: 'Tipe kamar',
        href: '/master/tipe-kamar',
        icon: BedDouble,
        roles: ['admin', 'manager'],
        section: 'master',
    },
    {
        label: 'Kamar fisik',
        href: '/master/kamar',
        icon: DoorOpen,
        roles: ['admin', 'manager', 'resepsionis'],
        section: 'master',
    },
    {
        label: 'Musim & tarif',
        href: '/master/musim',
        icon: CalendarRange,
        roles: ['admin', 'manager', 'resepsionis'],
        section: 'master',
    },
    {
        label: 'Layanan tambahan',
        href: '/master/layanan',
        icon: ConciergeBell,
        roles: ['admin', 'manager', 'resepsionis'],
        section: 'master',
    },
    {
        label: 'Pengguna',
        href: '/master/users',
        icon: Users,
        roles: ['admin'],
        section: 'master',
    },
];

export default function AppLayout({ title, subtitle, actions, children }: AppLayoutProps) {
    const { props, url } = usePage<SharedProps>();
    const user = props.auth?.user ?? null;
    const flash = props.flash ?? {};

    const [mobileOpen, setMobileOpen] = useState(false);
    const [dismissedFlash, setDismissedFlash] = useState<string | null>(null);

    useEffect(() => {
        setDismissedFlash(null);
        setMobileOpen(false);
    }, [url, flash.success, flash.error, flash.warning]);

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setMobileOpen(false);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    const visibleNav = user
        ? NAV_ITEMS.filter((item) => item.roles.includes(user.role))
        : [];

    const sections: Array<{ key: NavItem['section']; heading: string }> = [
        { key: 'utama', heading: 'Operasional' },
        { key: 'laporan', heading: 'Laporan' },
        { key: 'master', heading: 'Data master' },
    ];

    const isActive = (href: string) => {
        if (href === '/cari-kamar' && url === '/') {
            return true;
        }
        return url === href || url.startsWith(`${href}/`) || url.startsWith(`${href}?`);
    };

    const flashMessage = flash.error || flash.warning || flash.success || null;
    const flashType = flash.error ? 'error' : flash.warning ? 'warning' : flash.success ? 'success' : null;
    const showFlash = flashMessage && dismissedFlash !== flashMessage;

    const renderNavList = () => (
        <nav aria-label="Menu utama" className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
            {sections.map((section) => {
                const items = visibleNav.filter((i) => i.section === section.key);
                if (items.length === 0) {
                    return null;
                }
                return (
                    <div key={section.key}>
                        <p className="px-3 mb-2 text-[12px] font-medium text-[#6a6a6a]">
                            {section.heading}
                        </p>
                        <ul className="space-y-1">
                            {items.map((item) => {
                                const Icon = item.icon;
                                const active = isActive(item.href);
                                return (
                                    <li key={item.href}>
                                        <Link
                                            href={item.href}
                                            className={`flex items-center gap-2.5 min-h-[40px] px-3 py-2 rounded-[8px] text-[14px] transition-colors ${
                                                active
                                                    ? 'bg-[#f2f2f2] text-[#222222] font-semibold'
                                                    : 'text-[#6a6a6a] hover:bg-[#f2f2f2] hover:text-[#222222]'
                                            }`}
                                        >
                                            <span className="w-5 flex items-center justify-center shrink-0">
                                                <Icon
                                                    size={18}
                                                    strokeWidth={1.5}
                                                    className={active ? 'text-[#ff385c]' : 'text-[#6a6a6a]'}
                                                />
                                            </span>
                                            <span>{item.label}</span>
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                );
            })}
        </nav>
    );

    if (!user) {
        return (
            <div className="min-h-screen bg-white text-[#222222] flex flex-col">
                <FlashAlert />
                <header className="sticky top-0 z-30 bg-white border-b border-[#dddddd] no-print">
                    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
                        <Link href="/" className="flex items-center gap-2 text-[#222222] font-semibold text-[18px]">
                            <span className="w-2.5 h-2.5 rounded-full bg-[#ff385c]" aria-hidden="true" />
                            <span>Hotel Ayi</span>
                        </Link>
                        <div className="flex items-center gap-2">
                            <Link
                                href="/login"
                                className="inline-flex items-center justify-center min-h-[44px] px-4 text-[14px] font-medium text-[#222222] rounded-[8px] hover:bg-[#f2f2f2] transition-colors"
                            >
                                Masuk
                            </Link>
                            <Link
                                href="/register"
                                className="inline-flex items-center justify-center min-h-[44px] px-5 text-[14px] font-medium text-white bg-[#ff385c] hover:bg-[#e00b41] rounded-[8px] transition-colors"
                            >
                                Daftar tamu
                            </Link>
                        </div>
                    </div>
                </header>

                <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    {showFlash && flashType && (
                        <div
                            role="alert"
                            className={`mb-6 flex items-center justify-between gap-4 px-4 py-3 rounded-[8px] border text-[14px] ${
                                flashType === 'error'
                                    ? 'bg-[#fff0f2] border-[#f5c2c7] text-[#b00020]'
                                    : flashType === 'warning'
                                      ? 'bg-[#fff8eb] border-[#f2d6a2] text-[#8a5300]'
                                      : 'bg-[#edf7ed] border-[#bfe2bf] text-[#1b5e20]'
                            }`}
                        >
                            <span>{flashMessage}</span>
                            <button
                                type="button"
                                onClick={() => setDismissedFlash(flashMessage)}
                                aria-label="Tutup notifikasi"
                                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[8px] hover:bg-black/5"
                            >
                                <X size={16} strokeWidth={1.5} aria-hidden="true" />
                            </button>
                        </div>
                    )}
                    {children}
                </main>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-white text-[#222222] flex flex-col lg:flex-row">
            <FlashAlert />
            {/* Sidebar Desktop */}
            <aside className="hidden lg:flex lg:w-[252px] lg:shrink-0 lg:flex-col border-r border-[#dddddd] bg-white lg:sticky lg:top-0 lg:h-screen no-print">
                <div className="h-16 px-5 flex items-center justify-between border-b border-[#dddddd]">
                    <Link href="/" className="flex items-center gap-2 text-[#222222] font-semibold text-[18px]">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#ff385c]" aria-hidden="true" />
                        <span>Hotel Ayi</span>
                    </Link>
                </div>

                {renderNavList()}

                <div className="p-4 border-t border-[#dddddd] space-y-3">
                    <div className="px-2">
                        <p className="text-[14px] font-semibold text-[#222222] truncate">{user.name}</p>
                        <p className="text-[12px] text-[#6a6a6a] truncate">
                            {labelRole(user.role)}
                        </p>
                    </div>
                    <Link
                        href="/logout"
                        method="post"
                        as="button"
                        className="w-full flex items-center gap-2.5 min-h-[44px] px-3 py-2 text-[14px] text-[#222222] rounded-[8px] hover:bg-[#f2f2f2] transition-colors"
                    >
                        <LogOut size={18} strokeWidth={1.5} className="text-[#6a6a6a]" aria-hidden="true" />
                        <span>Keluar</span>
                    </Link>
                </div>
            </aside>

            {/* Mobile Top Header */}
            <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-[#dddddd] no-print">
                <div className="px-4 h-16 flex items-center justify-between gap-3">
                    <Link href="/" className="flex items-center gap-2 text-[#222222] font-semibold text-[18px]">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#ff385c]" aria-hidden="true" />
                        <span>Hotel Ayi</span>
                    </Link>
                    <button
                        type="button"
                        onClick={() => setMobileOpen(true)}
                        aria-label="Buka menu navigasi"
                        className="inline-flex items-center gap-2 min-h-[44px] px-3 text-[14px] font-medium text-[#222222] border border-[#dddddd] rounded-[8px] hover:bg-[#f2f2f2]"
                    >
                        <Menu size={18} strokeWidth={1.5} aria-hidden="true" />
                        <span>Menu</span>
                    </button>
                </div>
            </header>

            {/* Mobile Drawer */}
            {mobileOpen && (
                <div className="lg:hidden fixed inset-0 z-50 flex no-print" role="dialog" aria-modal="true" aria-label="Menu navigasi">
                    <div
                        className="fixed inset-0 bg-black/40"
                        onClick={() => setMobileOpen(false)}
                    />
                    <div className="relative z-10 w-[280px] max-w-[85vw] bg-white h-full flex flex-col border-r border-[#dddddd] shadow-popover">
                        <div className="h-16 px-4 flex items-center justify-between border-b border-[#dddddd]">
                            <span className="font-semibold text-[16px] text-[#222222]">Hotel Ayi</span>
                            <button
                                type="button"
                                onClick={() => setMobileOpen(false)}
                                aria-label="Tutup menu"
                                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[8px] hover:bg-[#f2f2f2]"
                            >
                                <X size={18} strokeWidth={1.5} aria-hidden="true" />
                            </button>
                        </div>

                        {renderNavList()}

                        <div className="p-4 border-t border-[#dddddd] space-y-2">
                            <div className="px-2">
                                <p className="text-[14px] font-semibold text-[#222222] truncate">{user.name}</p>
                                <p className="text-[12px] text-[#6a6a6a]">{labelRole(user.role)}</p>
                            </div>
                            <Link
                                href="/logout"
                                method="post"
                                as="button"
                                className="w-full flex items-center gap-2.5 min-h-[44px] px-3 py-2 text-[14px] text-[#222222] rounded-[8px] hover:bg-[#f2f2f2]"
                            >
                                <LogOut size={18} strokeWidth={1.5} className="text-[#6a6a6a]" aria-hidden="true" />
                                <span>Keluar</span>
                            </Link>
                        </div>
                    </div>
                </div>
            )}

            {/* Main Content */}
            <div className="flex-1 min-w-0 flex flex-col">
                <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
                    {showFlash && flashType && (
                        <div
                            role="alert"
                            className={`mb-6 flex items-center justify-between gap-4 px-4 py-3 rounded-[8px] border text-[14px] no-print ${
                                flashType === 'error'
                                    ? 'bg-[#fff0f2] border-[#f5c2c7] text-[#b00020]'
                                    : flashType === 'warning'
                                      ? 'bg-[#fff8eb] border-[#f2d6a2] text-[#8a5300]'
                                      : 'bg-[#edf7ed] border-[#bfe2bf] text-[#1b5e20]'
                            }`}
                        >
                            <span>{flashMessage}</span>
                            <button
                                type="button"
                                onClick={() => setDismissedFlash(flashMessage)}
                                aria-label="Tutup notifikasi"
                                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[8px] hover:bg-black/5 shrink-0"
                            >
                                <X size={16} strokeWidth={1.5} aria-hidden="true" />
                            </button>
                        </div>
                    )}

                    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6 pb-5 border-b border-[#dddddd] no-print">
                        <div>
                            <h1 className="text-[20px] sm:text-[22px] font-semibold text-[#222222] leading-[1.2]">
                                {title}
                            </h1>
                            {subtitle && (
                                <p className="mt-1 text-[14px] text-[#6a6a6a] leading-[1.5]">
                                    {subtitle}
                                </p>
                            )}
                        </div>
                        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
                    </div>

                    {children}
                </main>
            </div>
        </div>
    );
}
