import { Head, router, useForm, usePage } from '@inertiajs/react';
import { X } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import AppLayout from '@/Components/AppLayout';
import StatusBadge from '@/Components/StatusBadge';
import type { Musim, SharedProps } from '@/types';
import { confirmAction } from '@/utils/confirm';
import { formatRupiah, formatTanggal } from '@/utils/format';

interface MusimPageProps {
    musimList: Musim[];
    tipeKamarList: Array<{ id: number; kode_tipe: string; nama_tipe: string }>;
}

export default function MusimPage({ musimList, tipeKamarList }: MusimPageProps) {
    const { props } = usePage<SharedProps>();
    const isAdmin = props.auth.user?.role === 'admin';

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<Musim | null>(null);

    const musimForm = useForm({
        nama_musim: '',
        jenis_musim: 'low' as 'low' | 'high' | 'peak',
        tanggal_mulai: '',
        tanggal_selesai: '',
    });

    const tarifForm = useForm({
        musim_id: musimList[0]?.id ? String(musimList[0].id) : '',
        tipe_kamar_id: tipeKamarList[0]?.id ? String(tipeKamarList[0].id) : '',
        harga_per_malam: '',
    });

    const openCreate = () => {
        setEditing(null);
        musimForm.setData({ nama_musim: '', jenis_musim: 'low', tanggal_mulai: '', tanggal_selesai: '' });
        setModalOpen(true);
    };

    const openEdit = (m: Musim) => {
        setEditing(m);
        musimForm.setData({
            nama_musim: m.nama_musim,
            jenis_musim: m.jenis_musim,
            tanggal_mulai: m.tanggal_mulai,
            tanggal_selesai: m.tanggal_selesai,
        });
        setModalOpen(true);
    };

    const submitMusim = (e: FormEvent) => {
        e.preventDefault();
        if (editing) {
            musimForm.put(`/master/musim/${editing.id}`, { onSuccess: () => setModalOpen(false) });
        } else {
            musimForm.post('/master/musim', { onSuccess: () => setModalOpen(false) });
        }
    };

    const submitTarif = (e: FormEvent) => {
        e.preventDefault();
        tarifForm.post('/master/tarif-musim', { onSuccess: () => tarifForm.setData('harga_per_malam', '') });
    };

    return (
        <AppLayout
            title="Master musim dan tarif dinamis"
            subtitle="Periode musim tidak boleh tumpang tindih dan dijaga langsung oleh trigger basis data"
            actions={
                isAdmin && (
                    <button
                        type="button"
                        onClick={openCreate}
                        className="min-h-[44px] px-5 text-[14px] font-semibold text-white bg-[#ff385c] hover:bg-[#e00b41] rounded-[8px]"
                    >
                        Tambah periode musim
                    </button>
                )
            }
        >
            <Head title="Musim & Tarif - Hotel Ayi" />

            <div className="space-y-6">
                {isAdmin && (
                    <section className="p-5 bg-white border border-[#dddddd] rounded-[14px]">
                        <h2 className="text-[16px] font-semibold text-[#222222] mb-3">Atur tarif kamar per musim</h2>
                        <form onSubmit={submitTarif} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                            <div>
                                <label htmlFor="musim_id" className="block text-[12px] font-medium text-[#6a6a6a] mb-1">Musim</label>
                                <select
                                    id="musim_id"
                                    value={tarifForm.data.musim_id}
                                    onChange={(e) => tarifForm.setData('musim_id', e.target.value)}
                                    className="w-full min-h-[44px] px-3 text-[14px] border border-[#dddddd] rounded-[8px]"
                                >
                                    {musimList.map((m) => (
                                        <option key={m.id} value={m.id}>{m.nama_musim}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="tipe_kamar_id" className="block text-[12px] font-medium text-[#6a6a6a] mb-1">Tipe kamar</label>
                                <select
                                    id="tipe_kamar_id"
                                    value={tarifForm.data.tipe_kamar_id}
                                    onChange={(e) => tarifForm.setData('tipe_kamar_id', e.target.value)}
                                    className="w-full min-h-[44px] px-3 text-[14px] border border-[#dddddd] rounded-[8px]"
                                >
                                    {tipeKamarList.map((t) => (
                                        <option key={t.id} value={t.id}>{t.nama_tipe}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="harga_per_malam" className="block text-[12px] font-medium text-[#6a6a6a] mb-1">Harga per malam</label>
                                <input
                                    id="harga_per_malam"
                                    type="number"
                                    min={1000}
                                    value={tarifForm.data.harga_per_malam}
                                    onChange={(e) => tarifForm.setData('harga_per_malam', e.target.value)}
                                    required
                                    placeholder="650000"
                                    className="w-full min-h-[44px] px-3 text-[14px] tabular-nums border border-[#dddddd] rounded-[8px]"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={tarifForm.processing}
                                className="min-h-[44px] px-5 text-[14px] font-medium border border-[#dddddd] hover:bg-[#f2f2f2] rounded-[8px]"
                            >
                                Simpan tarif
                            </button>
                        </form>
                    </section>
                )}

                <div className="bg-white border border-[#dddddd] rounded-[14px] overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-[14px]">
                            <thead>
                                <tr className="border-b border-[#dddddd] bg-[#f2f2f2]/60 text-[12px] font-semibold text-[#6a6a6a]">
                                    <th className="py-3 px-4">Nama musim</th>
                                    <th className="py-3 px-4">Jenis</th>
                                    <th className="py-3 px-4">Periode tanggal</th>
                                    <th className="py-3 px-4">Tarif per tipe kamar</th>
                                    {isAdmin && <th className="py-3 px-4 text-right">Aksi</th>}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#dddddd]">
                                {musimList.map((m) => (
                                    <tr key={m.id} className="hover:bg-[#f2f2f2]/40">
                                        <td className="py-3 px-4 font-medium text-[#222222]">{m.nama_musim}</td>
                                        <td className="py-3 px-4">
                                            <StatusBadge status={m.jenis_musim} label={m.jenis_musim.toUpperCase()} />
                                        </td>
                                        <td className="py-3 px-4 tabular-nums text-[#6a6a6a] whitespace-nowrap">
                                            {formatTanggal(m.tanggal_mulai)} - {formatTanggal(m.tanggal_selesai)}
                                        </td>
                                        <td className="py-3 px-4">
                                            <div className="flex flex-wrap gap-2">
                                                {m.tarif_musim?.map((tm) => (
                                                    <span
                                                        key={tm.id}
                                                        className="px-2.5 py-1 text-[12px] tabular-nums bg-[#f2f2f2] rounded-[8px]"
                                                    >
                                                        {tm.tipe_kamar?.kode_tipe}: {formatRupiah(tm.harga_per_malam)}
                                                    </span>
                                                ))}
                                            </div>
                                        </td>
                                        {isAdmin && (
                                            <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                                                <button
                                                    type="button"
                                                    onClick={() => openEdit(m)}
                                                    className="min-h-[36px] px-3 text-[14px] font-medium border border-[#dddddd] rounded-[8px] hover:bg-[#f2f2f2]"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={async () => {
                                                        if (await confirmAction(`Hapus musim ${m.nama_musim}?`, 'Pastikan tidak ada reservasi aktif pada periode musim ini.', 'Ya, hapus', true)) {
                                                            router.delete(`/master/musim/${m.id}`);
                                                        }
                                                    }}
                                                    className="min-h-[36px] px-3 text-[14px] font-medium text-[#b00020] border border-[#f5c2c7] rounded-[8px] hover:bg-[#fff0f2]"
                                                >
                                                    Hapus
                                                </button>
                                            </td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {modalOpen && isAdmin && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" role="dialog" aria-modal="true" aria-label="Form periode musim">
                    <div className="w-full max-w-[460px] bg-white rounded-[14px] border border-[#dddddd] shadow-popover p-6">
                        <div className="flex items-center justify-between pb-4 border-b border-[#dddddd]">
                            <h2 className="text-[18px] font-semibold">
                                {editing ? 'Ubah periode musim' : 'Tambah periode musim'}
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

                        <form onSubmit={submitMusim} className="mt-4 space-y-4">
                            <div>
                                <label htmlFor="nama_musim" className="block text-[14px] font-medium mb-1">Nama musim</label>
                                <input
                                    id="nama_musim"
                                    type="text"
                                    value={musimForm.data.nama_musim}
                                    onChange={(e) => musimForm.setData('nama_musim', e.target.value)}
                                    required
                                    className="w-full min-h-[44px] px-3 text-[14px] border border-[#dddddd] rounded-[8px]"
                                />
                            </div>
                            <div>
                                <label htmlFor="jenis_musim" className="block text-[14px] font-medium mb-1">Jenis musim</label>
                                <select
                                    id="jenis_musim"
                                    value={musimForm.data.jenis_musim}
                                    onChange={(e) => musimForm.setData('jenis_musim', e.target.value as 'low' | 'high' | 'peak')}
                                    className="w-full min-h-[44px] px-3 text-[14px] border border-[#dddddd] rounded-[8px]"
                                >
                                    <option value="low">Low</option>
                                    <option value="high">High</option>
                                    <option value="peak">Peak</option>
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label htmlFor="tanggal_mulai" className="block text-[14px] font-medium mb-1">Tanggal mulai</label>
                                    <input
                                        id="tanggal_mulai"
                                        type="date"
                                        value={musimForm.data.tanggal_mulai}
                                        onChange={(e) => musimForm.setData('tanggal_mulai', e.target.value)}
                                        required
                                        className="w-full min-h-[44px] px-3 text-[14px] tabular-nums border border-[#dddddd] rounded-[8px]"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="tanggal_selesai" className="block text-[14px] font-medium mb-1">Tanggal selesai</label>
                                    <input
                                        id="tanggal_selesai"
                                        type="date"
                                        value={musimForm.data.tanggal_selesai}
                                        onChange={(e) => musimForm.setData('tanggal_selesai', e.target.value)}
                                        required
                                        className="w-full min-h-[44px] px-3 text-[14px] tabular-nums border border-[#dddddd] rounded-[8px]"
                                    />
                                </div>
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
                                    disabled={musimForm.processing}
                                    className="min-h-[44px] px-5 text-[14px] font-semibold text-white bg-[#ff385c] hover:bg-[#e00b41] rounded-[8px]"
                                >
                                    Simpan
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
