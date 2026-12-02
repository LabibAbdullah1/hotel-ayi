import { Head, router, useForm, usePage } from '@inertiajs/react';
import { X } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import AppLayout from '@/Components/AppLayout';
import type { Fasilitas, SharedProps, TipeKamar } from '@/types';
import { confirmAction } from '@/utils/confirm';

interface TipeKamarProps {
    tipeKamarList: TipeKamar[];
    fasilitasList: Fasilitas[];
}

export default function TipeKamarPage({ tipeKamarList, fasilitasList }: TipeKamarProps) {
    const { props } = usePage<SharedProps>();
    const isAdmin = props.auth.user?.role === 'admin';

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<TipeKamar | null>(null);

    const form = useForm({
        kode_tipe: '',
        nama_tipe: '',
        kapasitas_dewasa: 2,
        kapasitas_anak: 1,
        luas_m2: 24,
        deskripsi: '',
        fasilitas_ids: [] as number[],
    });

    const fasForm = useForm({
        nama_fasilitas: '',
        ikon: '',
    });

    const openCreate = () => {
        setEditing(null);
        form.setData({
            kode_tipe: '',
            nama_tipe: '',
            kapasitas_dewasa: 2,
            kapasitas_anak: 1,
            luas_m2: 24,
            deskripsi: '',
            fasilitas_ids: [],
        });
        setModalOpen(true);
    };

    const openEdit = (t: TipeKamar) => {
        setEditing(t);
        form.setData({
            kode_tipe: t.kode_tipe,
            nama_tipe: t.nama_tipe,
            kapasitas_dewasa: t.kapasitas_dewasa,
            kapasitas_anak: t.kapasitas_anak,
            luas_m2: t.luas_m2,
            deskripsi: t.deskripsi ?? '',
            fasilitas_ids: (t.fasilitas ?? []).map((f) => f.id),
        });
        setModalOpen(true);
    };

    const toggleFasilitas = (id: number) => {
        const exists = form.data.fasilitas_ids.includes(id);
        form.setData(
            'fasilitas_ids',
            exists ? form.data.fasilitas_ids.filter((x: number) => x !== id) : [...form.data.fasilitas_ids, id]
        );
    };

    const submitForm = (e: FormEvent) => {
        e.preventDefault();
        if (editing) {
            form.put(`/master/tipe-kamar/${editing.id}`, { onSuccess: () => setModalOpen(false) });
        } else {
            form.post('/master/tipe-kamar', { onSuccess: () => setModalOpen(false) });
        }
    };

    const submitFasilitas = (e: FormEvent) => {
        e.preventDefault();
        fasForm.post('/master/fasilitas', { onSuccess: () => fasForm.reset() });
    };

    return (
        <AppLayout
            title="Master tipe kamar dan fasilitas"
            subtitle="Daftar kategori kamar beserta kapasitas, luas ruangan, dan fasilitas standar"
            actions={
                isAdmin && (
                    <button
                        type="button"
                        onClick={openCreate}
                        className="min-h-[44px] px-5 text-[14px] font-semibold text-white bg-[#ff385c] hover:bg-[#e00b41] rounded-[8px]"
                    >
                        Tambah tipe kamar
                    </button>
                )
            }
        >
            <Head title="Tipe Kamar - Hotel Ayi" />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                {tipeKamarList.map((t) => (
                    <article key={t.id} className="p-5 bg-white border border-[#dddddd] rounded-[14px] flex flex-col justify-between">
                        <div>
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <p className="text-[12px] text-[#6a6a6a] tabular-nums">
                                        {t.kode_tipe} · {t.kamar_count ?? 0} kamar fisik
                                    </p>
                                    <h2 className="text-[16px] font-semibold text-[#222222]">{t.nama_tipe}</h2>
                                </div>
                                <span className="text-[12px] text-[#6a6a6a] tabular-nums">{t.luas_m2} m²</span>
                            </div>
                            <p className="mt-2 text-[14px] text-[#6a6a6a]">{t.deskripsi ?? '-'}</p>
                            <p className="mt-2 text-[12px] text-[#6a6a6a] tabular-nums">
                                Kapasitas: {t.kapasitas_dewasa} dewasa, {t.kapasitas_anak} anak
                            </p>
                            {t.fasilitas && t.fasilitas.length > 0 && (
                                <div className="mt-3 flex flex-wrap gap-1.5">
                                    {t.fasilitas.map((f) => (
                                        <span key={f.id} className="px-2.5 py-1 text-[12px] bg-[#f2f2f2] rounded-[8px]">
                                            {f.nama_fasilitas}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>

                        {isAdmin && (
                            <div className="mt-4 pt-4 border-t border-[#dddddd] flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => openEdit(t)}
                                    className="min-h-[40px] px-3 text-[14px] font-medium border border-[#dddddd] rounded-[8px] hover:bg-[#f2f2f2]"
                                >
                                    Edit
                                </button>
                                <button
                                    type="button"
                                    onClick={async () => {
                                        if (await confirmAction(`Hapus tipe kamar ${t.nama_tipe}?`, 'Data yang masih terhubung dengan kamar tidak dapat dihapus.', 'Ya, hapus', true)) {
                                            router.delete(`/master/tipe-kamar/${t.id}`);
                                        }
                                    }}
                                    className="min-h-[40px] px-3 text-[14px] font-medium text-[#b00020] border border-[#f5c2c7] rounded-[8px] hover:bg-[#fff0f2]"
                                >
                                    Hapus
                                </button>
                            </div>
                        )}
                    </article>
                ))}
            </div>

            {isAdmin && (
                <section className="p-5 bg-white border border-[#dddddd] rounded-[14px]">
                    <h2 className="text-[16px] font-semibold text-[#222222] mb-3">Tambah master fasilitas</h2>
                    <form onSubmit={submitFasilitas} className="flex flex-col sm:flex-row gap-3 items-end">
                        <div className="flex-1 w-full">
                            <label htmlFor="nama_fasilitas" className="block text-[12px] font-medium text-[#6a6a6a] mb-1">
                                Nama fasilitas
                            </label>
                            <input
                                id="nama_fasilitas"
                                type="text"
                                value={fasForm.data.nama_fasilitas}
                                onChange={(e) => fasForm.setData('nama_fasilitas', e.target.value)}
                                required
                                placeholder="Misal: Sarapan Gratis"
                                className="w-full min-h-[44px] px-3 text-[14px] border border-[#dddddd] rounded-[8px]"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={fasForm.processing}
                            className="w-full sm:w-auto min-h-[44px] px-5 text-[14px] font-medium border border-[#dddddd] hover:bg-[#f2f2f2] rounded-[8px]"
                        >
                            Tambah fasilitas
                        </button>
                    </form>
                </section>
            )}

            {modalOpen && isAdmin && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" role="dialog" aria-modal="true" aria-label="Form tipe kamar">
                    <div className="w-full max-w-[520px] max-h-[90vh] overflow-y-auto bg-white rounded-[14px] border border-[#dddddd] shadow-popover p-6">
                        <div className="flex items-center justify-between pb-4 border-b border-[#dddddd]">
                            <h2 className="text-[18px] font-semibold">
                                {editing ? 'Ubah tipe kamar' : 'Tambah tipe kamar'}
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
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label htmlFor="kode_tipe" className="block text-[14px] font-medium mb-1">Kode tipe</label>
                                    <input
                                        id="kode_tipe"
                                        type="text"
                                        value={form.data.kode_tipe}
                                        onChange={(e) => form.setData('kode_tipe', e.target.value)}
                                        required
                                        className="w-full min-h-[44px] px-3 text-[14px] border border-[#dddddd] rounded-[8px]"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="nama_tipe" className="block text-[14px] font-medium mb-1">Nama tipe</label>
                                    <input
                                        id="nama_tipe"
                                        type="text"
                                        value={form.data.nama_tipe}
                                        onChange={(e) => form.setData('nama_tipe', e.target.value)}
                                        required
                                        className="w-full min-h-[44px] px-3 text-[14px] border border-[#dddddd] rounded-[8px]"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-3">
                                <div>
                                    <label htmlFor="kapasitas_dewasa" className="block text-[14px] font-medium mb-1">Dewasa</label>
                                    <input
                                        id="kapasitas_dewasa"
                                        type="number"
                                        min={1}
                                        value={form.data.kapasitas_dewasa}
                                        onChange={(e) => form.setData('kapasitas_dewasa', Number(e.target.value))}
                                        className="w-full min-h-[44px] px-3 text-[14px] tabular-nums border border-[#dddddd] rounded-[8px]"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="kapasitas_anak" className="block text-[14px] font-medium mb-1">Anak</label>
                                    <input
                                        id="kapasitas_anak"
                                        type="number"
                                        min={0}
                                        value={form.data.kapasitas_anak}
                                        onChange={(e) => form.setData('kapasitas_anak', Number(e.target.value))}
                                        className="w-full min-h-[44px] px-3 text-[14px] tabular-nums border border-[#dddddd] rounded-[8px]"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="luas_m2" className="block text-[14px] font-medium mb-1">Luas (m²)</label>
                                    <input
                                        id="luas_m2"
                                        type="number"
                                        min={1}
                                        value={form.data.luas_m2}
                                        onChange={(e) => form.setData('luas_m2', Number(e.target.value))}
                                        className="w-full min-h-[44px] px-3 text-[14px] tabular-nums border border-[#dddddd] rounded-[8px]"
                                    />
                                </div>
                            </div>

                            <div>
                                <label htmlFor="deskripsi" className="block text-[14px] font-medium mb-1">Deskripsi</label>
                                <textarea
                                    id="deskripsi"
                                    rows={2}
                                    value={form.data.deskripsi}
                                    onChange={(e) => form.setData('deskripsi', e.target.value)}
                                    className="w-full p-3 text-[14px] border border-[#dddddd] rounded-[8px]"
                                />
                            </div>

                            <div>
                                <p className="text-[14px] font-medium mb-2">Fasilitas</p>
                                <div className="grid grid-cols-2 gap-2">
                                    {fasilitasList.map((f) => (
                                        <label key={f.id} className="inline-flex items-center gap-2 text-[14px] py-1">
                                            <input
                                                type="checkbox"
                                                checked={form.data.fasilitas_ids.includes(f.id)}
                                                onChange={() => toggleFasilitas(f.id)}
                                                className="w-4 h-4 accent-[#ff385c]"
                                            />
                                            <span>{f.nama_fasilitas}</span>
                                        </label>
                                    ))}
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
                                    disabled={form.processing}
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
