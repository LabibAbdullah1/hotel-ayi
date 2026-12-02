import { Link } from '@inertiajs/react';

interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

interface PaginationProps {
    links: PaginationLink[];
    from: number | null;
    to: number | null;
    total: number;
}

export default function Pagination({ links, from, to, total }: PaginationProps) {
    if (total === 0) {
        return null;
    }

    return (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-4 border-t border-[#dddddd]">
            <p className="text-[12px] text-[#6a6a6a] tabular-nums">
                Menampilkan {from ?? 0} sampai {to ?? 0} dari {total} data
            </p>
            <nav aria-label="Navigasi halaman" className="flex flex-wrap items-center gap-2">
                {links.map((link, idx) => {
                    const cleanLabel = link.label
                        .replace('&laquo; Previous', 'Sebelumnya')
                        .replace('Next &raquo;', 'Berikutnya')
                        .replace('&laquo;', '')
                        .replace('&raquo;', '')
                        .trim();

                    if (!link.url) {
                        return (
                            <span
                                key={idx}
                                className="inline-flex items-center justify-center min-w-[44px] h-[44px] px-3 text-[14px] text-[#b0b0b0] border border-[#dddddd] rounded-[8px]"
                            >
                                {cleanLabel}
                            </span>
                        );
                    }

                    return (
                        <Link
                            key={idx}
                            href={link.url}
                            className={`inline-flex items-center justify-center min-w-[44px] h-[44px] px-3 text-[14px] font-medium rounded-[8px] transition-colors ${
                                link.active
                                    ? 'bg-[#222222] text-white border border-[#222222]'
                                    : 'bg-white text-[#222222] border border-[#dddddd] hover:bg-[#f2f2f2]'
                            }`}
                        >
                            {cleanLabel}
                        </Link>
                    );
                })}
            </nav>
        </div>
    );
}
