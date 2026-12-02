export function formatRupiah(amount: number | string): string {
    const num = typeof amount === 'string' ? Number.parseFloat(amount) : amount;
    if (Number.isNaN(num)) {
        return 'Rp 0';
    }
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(num);
}

export function formatTanggal(dateStr: string | null | undefined): string {
    if (!dateStr) {
        return '-';
    }
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) {
        return dateStr;
    }
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    }).format(date);
}

export function formatTanggalWaktu(dateStr: string | null | undefined): string {
    if (!dateStr) {
        return '-';
    }
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) {
        return dateStr;
    }
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(date);
}

export function labelStatusReservasi(status: string): string {
    const map: Record<string, string> = {
        menunggu_bayar: 'Menunggu bayar',
        dikonfirmasi: 'Dikonfirmasi',
        check_in: 'Check-in',
        check_out: 'Check-out',
        batal: 'Dibatalkan',
        kedaluwarsa: 'Kedaluwarsa',
    };
    return map[status] ?? status;
}

export function labelMetodeBayar(metode: string): string {
    const map: Record<string, string> = {
        tunai: 'Tunai',
        transfer_bank: 'Transfer bank',
        qris: 'QRIS',
        kartu_kredit: 'Kartu kredit',
    };
    return map[metode] ?? metode;
}

export function labelRole(role: string): string {
    const map: Record<string, string> = {
        admin: 'Admin',
        manager: 'Manager',
        resepsionis: 'Resepsionis',
        tamu: 'Tamu',
    };
    return map[role] ?? role;
}
