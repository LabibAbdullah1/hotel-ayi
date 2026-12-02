import { labelStatusReservasi } from '@/utils/format';

interface StatusBadgeProps {
    status: string;
    label?: string;
}

const TONE_MAP: Record<string, string> = {
    menunggu_bayar: 'bg-[#fff8eb] text-[#8a5300] border-[#f2d6a2]',
    dikonfirmasi: 'bg-[#eef6ff] text-[#174ea6] border-[#c4dcfb]',
    check_in: 'bg-[#edf7ed] text-[#1b5e20] border-[#bfe2bf]',
    check_out: 'bg-[#f2f2f2] text-[#222222] border-[#dddddd]',
    batal: 'bg-[#fff0f2] text-[#b00020] border-[#f5c2c7]',
    kedaluwarsa: 'bg-[#f2f2f2] text-[#6a6a6a] border-[#dddddd]',
    tersedia: 'bg-[#edf7ed] text-[#1b5e20] border-[#bfe2bf]',
    perbaikan: 'bg-[#fff0f2] text-[#b00020] border-[#f5c2c7]',
    kotor: 'bg-[#fff8eb] text-[#8a5300] border-[#f2d6a2]',
    low: 'bg-[#f2f2f2] text-[#222222] border-[#dddddd]',
    high: 'bg-[#fff8eb] text-[#8a5300] border-[#f2d6a2]',
    peak: 'bg-[#fff0f2] text-[#b00020] border-[#f5c2c7]',
};

export default function StatusBadge({ status, label }: StatusBadgeProps) {
    const classes = TONE_MAP[status] ?? 'bg-[#f2f2f2] text-[#222222] border-[#dddddd]';
    const text = label ?? labelStatusReservasi(status);

    return (
        <span
            className={`inline-flex items-center px-2.5 py-1 text-[12px] font-semibold leading-none border rounded-[20px] ${classes}`}
        >
            {text}
        </span>
    );
}
