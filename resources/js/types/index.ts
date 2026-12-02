export type UserRole = 'admin' | 'manager' | 'resepsionis' | 'tamu';

export interface AuthUser {
    id: number;
    name: string;
    email: string;
    role: UserRole;
    has_tamu_profile: boolean;
}

export interface FlashMessages {
    success?: string | null;
    error?: string | null;
    warning?: string | null;
}

export interface SharedProps {
    auth: {
        user: AuthUser | null;
    };
    flash: FlashMessages;
    [key: string]: unknown;
}

export interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    links: Array<{
        url: string | null;
        label: string;
        active: boolean;
    }>;
}

export interface Fasilitas {
    id: number;
    nama_fasilitas: string;
    ikon: string | null;
}

export interface TipeKamar {
    id: number;
    kode_tipe: string;
    nama_tipe: string;
    kapasitas_dewasa: number;
    kapasitas_anak: number;
    luas_m2: number;
    deskripsi: string | null;
    fasilitas?: Fasilitas[];
    kamar_count?: number;
}

export interface Kamar {
    id: number;
    tipe_kamar_id: number;
    nomor_kamar: string;
    lantai: number;
    status_operasional: 'tersedia' | 'perbaikan' | 'kotor';
    catatan: string | null;
    tipe_kamar?: TipeKamar;
}

export interface Musim {
    id: number;
    nama_musim: string;
    jenis_musim: 'low' | 'high' | 'peak';
    tanggal_mulai: string;
    tanggal_selesai: string;
    tarif_musim?: TarifMusim[];
}

export interface TarifMusim {
    id: number;
    tipe_kamar_id: number;
    musim_id: number;
    harga_per_malam: number;
    tipe_kamar?: TipeKamar;
    musim?: Musim;
}

export interface KategoriLayanan {
    id: number;
    parent_id: number | null;
    kode_kategori: string;
    nama_kategori: string;
    parent?: KategoriLayanan | null;
}

export interface LayananTambahan {
    id: number;
    kategori_id: number;
    nama_layanan: string;
    satuan: string;
    harga_satuan: number;
    is_aktif: boolean;
    kategori?: KategoriLayanan;
}

export interface Tamu {
    id: number;
    user_id: number | null;
    nik: string;
    nama_lengkap: string;
    email: string;
    no_hp: string;
    alamat: string | null;
    created_at?: string;
}

export interface TamuMasked {
    id: number;
    user_id: number | null;
    nik_samaran: string;
    nama_lengkap: string;
    email_samaran: string;
    no_hp_samaran: string;
    created_at: string;
}

export type StatusReservasi =
    | 'menunggu_bayar'
    | 'dikonfirmasi'
    | 'check_in'
    | 'check_out'
    | 'batal'
    | 'kedaluwarsa';

export interface ReservasiTarifMalam {
    id: number;
    tanggal_menginap: string;
    harga_malam: number;
    is_aktif: boolean | null;
    musim?: Musim;
}

export interface ReservasiKamar {
    id: number;
    reservasi_id: number;
    kamar_id: number;
    tanggal_check_in: string;
    tanggal_check_out: string;
    subtotal_kamar: number;
    kamar?: Kamar;
    tarif_malam?: ReservasiTarifMalam[];
}

export interface ReservasiLayanan {
    id: number;
    reservasi_id: number;
    layanan_id: number;
    jumlah: number;
    harga_saat_pesan: number;
    subtotal_layanan: number;
    waktu_pesan: string;
    layanan?: LayananTambahan;
}

export interface Pembayaran {
    id: number;
    reservasi_id: number;
    processed_by_user_id: number | null;
    nomor_kwitansi: string;
    metode_bayar: 'tunai' | 'transfer_bank' | 'qris' | 'kartu_kredit';
    jumlah_bayar: number;
    waktu_bayar: string;
    status_bayar: 'berhasil' | 'gagal' | 'refund';
    processor?: { id: number; name: string } | null;
}

export interface Reservasi {
    id: number;
    kode_booking: string;
    tamu_id: number;
    created_by_user_id: number | null;
    status: StatusReservasi;
    batas_bayar: string;
    total_tagihan: number;
    catatan_khusus: string | null;
    created_at: string;
    tamu?: Tamu;
    creator?: { id: number; name: string; role: UserRole } | null;
    reservasi_kamar?: ReservasiKamar[];
    reservasi_layanan?: ReservasiLayanan[];
    pembayaran?: Pembayaran[];
}
