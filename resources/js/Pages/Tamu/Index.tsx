import { Head, router, useForm } from '@inertiajs/react';
import { X } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import AppLayout from '@/Components/AppLayout';
import Pagination from '@/Components/Pagination';
import type { Paginated, Tamu, TamuMasked } from '@/types';
import { confirmAction } from '@/utils/confirm';

interface TamuIndexProps {
    tamuList: Paginated<Tamu | TamuMasked>;
    isMasked: boolean;
    filters: { search: string };
}

export default function TamuIndex({ tamuList, isMasked, filters }: TamuIndexProps) {
    const [search, setSearch] = useState(filters.search);
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<Tamu | null>(null);

    const form = useForm({
        nik: '',
        nama_lengkap: '',
        email: '',
        no_hp: '',
        alamat: '',
    });

    const applySearch = (e: FormEvent) => {
        e.preventDefault();
        router.get('/tamu', { search: search || undefined }, { preserveState: true });
    };

    const openCreate = () => {
        setEditing(null);
        form.setData({ nik: '', nama_lengkap: '', email: '', no_hp: '', alamat: '' });
        setModalOpen(true);
    };

    const openEdit = (t: Tamu) => {
        setEditing(t);
        form.setData({
            nik: t.nik,
            nama_lengkap: t.nama_lengkap,
            email: t.email,
            no_hp: t.no_hp,
            alamat: t.alamat ?? '',
        });
        setModalOpen(true);
    };

    const submitForm = (e: FormEvent) => {
        e.preventDefault();
        if (editing) {
            form.put(`/tamu/${editing.id}`, { onSuccess: () => setModalOpen(false) });
        } else {
            form.post('/tamu', { onSuccess: () => setModalOpen(false) });
        }
    };

    const handleDelete = async (id: number) => {
        if (await confirmAction('Hapus data tamu?', 'Data tamu yang dihapus tidak dapat dikembalikan.', 'Ya, hapus', true)) {
            router.delete(`/tamu/${id}`);
        }
    };

    return (
        <AppLayout
            title={isMasked ? 'Data tamu (mode privasi)' : 'Manajemen data tamu'}
            subtitle={
                isMasked
                    ? 'NIK, email, dan nomor HP disamarkan secara otomatis oleh basis data'
                    : 'Kelola profil tamu akun mandiri maupun tamu walk-in'
            }
            actions={
                !isMasked && (
                    <button
                        type="button"
                        onClick={openCreate}
                        className="min-h-[44px] px-5 text-[14px] font-semibold text-white bg-[#ff385c] hover:bg-[#e00b41] rounded-[8px]"
                    >
                        Tambah tamu walk-in
                    </button>
                )
            }
        >
            <Head title="Data Tamu - Hotel Ayi" />

            <form onSubmit={applySearch} className="mb-6 flex flex-col sm:flex-row gap-3">
                <div className="flex-1">
                    <label htmlFor="search" className="sr-only">Cari nama, NIK, atau HP tamu</label>
                    <input
                        id="search"
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder={isMasked ? 'Cari nama tamu' : 'Cari nama, NIK, atau nomor HP'}
                        className="w-full min-h-[44px] px-4 text-[14px] text-[#222222] bg-white border border-[#dddddd] rounded-[8px]"
                    />
                </div>
                <button
                    type="submit"
                    className="min-h-[44px] px-5 text-[14px] font-medium text-[#222222] bg-white border border-[#dddddd] hover:bg-[#f2f2f2] rounded-[8px]"
                >
                    Cari
                </button>
            </form>

            {tamuList.data.length === 0 ? (
                <div className="p-10 text-center bg-white border border-[#dddddd] rounded-[14px]">
                    <h2 className="text-[16px] font-semibold text-[#222222]">Data tamu tidak ditemukan</h2>
                </div>
            ) : (
                <div className="bg-white border border-[#dddddd] rounded-[14px] overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-[14px]">
                            <thead>
                                <tr className="border-b border-[#dddddd] bg-[#f2f2f2]/60 text-[12px] font-semibold text-[#6a6a6a]">
                                    <th className="py-3 px-4">Nama lengkap</th>
                                    <th className="py-3 px-4">NIK</th>
                                    <th className="py-3 px-4">Email</th>
                                    <th className="py-3 px-4">Nomor HP</th>
                                    <th className="py-3 px-4">Tipe</th>
                                    {!isMasked && <th className="py-3 px-4 text-right">Aksi</th>}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#dddddd]">
                                {tamuList.data.map((row) => {
                                    const masked = row as TamuMasked;
                                    const full = row as Tamu;
                                    return (
                                        <tr key={row.id} className="hover:bg-[#f2f2f2]/40">
                                            <td className="py-3 px-4 font-medium text-[#222222]">{row.nama_lengkap}</td>
                                            <td className="py-3 px-4 tabular-nums text-[#6a6a6a]">
                                                {isMasked ? masked.nik_samaran : full.nik}
                                            </td>
                                            <td className="py-3 px-4 text-[#6a6a6a]">
                                                {isMasked ? masked.email_samaran : full.email}
                                            </td>
                                            <td className="py-3 px-4 tabular-nums text-[#6a6a6a]">
                                                {isMasked ? masked.no_hp_samaran : full.no_hp}
                                            </td>
                                            <td className="py-3 px-4 text-[#6a6a6a]">
                                                {row.user_id ? 'Akun mandiri' : 'Walk-in'}
                                            </td>
                                            {!isMasked && (
                                                <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                                                    <button
                                                        type="button"
                                                        onClick={() => openEdit(full)}
                                                        className="min-h-[36px] px-3 text-[14px] font-medium text-[#222222] border border-[#dddddd] rounded-[8px] hover:bg-[#f2f2f2]"
                                                    >
                                                        Edit
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(full.id)}
                                                        className="min-h-[36px] px-3 text-[14px] font-medium text-[#b00020] border border-[#f5c2c7] rounded-[8px] hover:bg-[#fff0f2]"
                                                    >
                                                        Hapus
                                                    </button>
                                                </td>
                                            )}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    <div className="px-4 pb-4">
                        <Pagination
                            links={tamuList.links}
                            from={tamuList.from}
                            to={tamuList.to}
                            total={tamuList.total}
                        />
                    </div>
                </div>
            )}

            {modalOpen && !isMasked && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" role="dialog" aria-modal="true" aria-label="Form data tamu">
                    <div className="w-full max-w-[480px] bg-white rounded-[14px] border border-[#dddddd] shadow-popover p-6">
                        <div className="flex items-center justify-between pb-4 border-b border-[#dddddd]">
                            <h2 className="text-[18px] font-semibold text-[#222222]">
                                {editing ? 'Ubah data tamu' : 'Tambah tamu walk-in'}
                            </h2>
                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                aria-label="Tutup modal"
                                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[8px] hover:bg-[#f2f2f2]"
                            >
                                <X size={18} strokeWidth={1.5} aria-hidden="true" />
                            </button>
                        </div>

                        <form onSubmit={submitForm} className="mt-4 space-y-4">
                            <div>
                                <label htmlFor="nik" className="block text-[14px] font-medium mb-1">NIK (16 digit)</label>
                                <input
                                    id="nik"
                                    type="text"
                                    maxLength={16}
                                    value={form.data.nik}
                                    onChange={(e) => form.setData('nik', e.target.value.replace(/\D/g, ''))}
                                    required
                                    className="w-full min-h-[44px] px-3 text-[14px] tabular-nums border border-[#dddddd] rounded-[8px]"
                                />
                            </div>
                            <div>
                                <label htmlFor="nama_lengkap" className="block text-[14px] font-medium mb-1">Nama lengkap</label>
                                <input
                                    id="nama_lengkap"
                                    type="text"
                                    value={form.data.nama_lengkap}
                                    onChange={(e) => form.setData('nama_lengkap', e.target.value)}
                                    required
                                    className="w-full min-h-[44px] px-3 text-[14px] border border-[#dddddd] rounded-[8px]"
                                />
                            </div>
                            <div>
                                <label htmlFor="email" className="block text-[14px] font-medium mb-1">Email</label>
                                <input
                                    id="email"
                                    type="email"
                                    value={form.data.email}
                                    onChange={(e) => form.setData('email', e.target.value)}
                                    required
                                    className="w-full min-h-[44px] px-3 text-[14px] border border-[#dddddd] rounded-[8px]"
                                />
                            </div>
                            <div>
                                <label htmlFor="no_hp" className="block text-[14px] font-medium mb-1">Nomor HP</label>
                                <input
                                    id="no_hp"
                                    type="text"
                                    value={form.data.no_hp}
                                    onChange={(e) => form.setData('no_hp', e.target.value)}
                                    required
                                    className="w-full min-h-[44px] px-3 text-[14px] tabular-nums border border-[#dddddd] rounded-[8px]"
                                />
                            </div>
                            <div>
                                <label htmlFor="alamat" className="block text-[14px] font-medium mb-1">Alamat</label>
                                <textarea
                                    id="alamat"
                                    rows={2}
                                    value={form.data.alamat}
                                    onChange={(e) => form.setData('alamat', e.target.value)}
                                    className="w-full p-3 text-[14px] border border-[#dddddd] rounded-[8px]"
                                />
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="min-h-[44px] px-4 text-[14px] font-medium border border-[#dddddd] rounded-[8px]"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={form.processing}
                                    className="min-h-[44px] px-5 text-[14px] font-semibold text-white bg-[#ff385c] hover:bg-[#e00b41] rounded-[8px]"
                                >
                                    {form.processing ? 'Menyimpan...' : 'Simpan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
