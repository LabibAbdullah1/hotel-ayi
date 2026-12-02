import { Head, router, useForm, usePage } from '@inertiajs/react';
import { X } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import AppLayout from '@/Components/AppLayout';
import StatusBadge from '@/Components/StatusBadge';
import type { Kamar, SharedProps } from '@/types';
import { confirmAction } from '@/utils/confirm';

interface KamarRow extends Kamar {
    reservasi_hari_ini?: {
        reservasi_id: number;
        kode_booking: string;
        status: string;
    } | null;
}

interface KamarPageProps {
    kamarList: KamarRow[];
    tipeKamarList: Array<{ id: number; kode_tipe: string; nama_tipe: string }>;
}

export default function KamarPage({ kamarList, tipeKamarList }: KamarPageProps) {
    const { props } = usePage<SharedProps>();
    const isAdmin = props.auth.user?.role === 'admin';

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<Kamar | null>(null);

    const form = useForm({
        tipe_kamar_id: tipeKamarList[0]?.id ? String(tipeKamarList[0].id) : '',
        nomor_kamar: '',
        lantai: 1,
        status_operasional: 'tersedia' as 'tersedia' | 'perbaikan' | 'kotor',
        catatan: '',
    });

    const openCreate = () => {
        setEditing(null);
        form.setData({
            tipe_kamar_id: tipeKamarList[0]?.id ? String(tipeKamarList[0].id) : '',
            nomor_kamar: '',
            lantai: 1,
            status_operasional: 'tersedia',
            catatan: '',
        });
        setModalOpen(true);
    };

    const openEdit = (k: Kamar) => {
        setEditing(k);
        form.setData({
            tipe_kamar_id: String(k.tipe_kamar_id),
            nomor_kamar: k.nomor_kamar,
            lantai: k.lantai,
            status_operasional: k.status_operasional,
            catatan: k.catatan ?? '',
        });
        setModalOpen(true);
    };

    const submitForm = (e: FormEvent) => {
        e.preventDefault();
        if (editing) {
            form.put(`/master/kamar/${editing.id}`, { onSuccess: () => setModalOpen(false) });
        } else {
            form.post('/master/kamar', { onSuccess: () => setModalOpen(false) });
        }
    };

    return (
        <AppLayout
            title="Master kamar fisik"
            subtitle="Kamar berstatus perbaikan otomatis ditolak oleh trigger basis data saat pemesanan"
            actions={
                isAdmin && (
                    <button
                        type="button"
                        onClick={openCreate}
                        className="min-h-[44px] px-5 text-[14px] font-semibold text-white bg-[#ff385c] hover:bg-[#e00b41] rounded-[8px]"
                    >
                        Tambah kamar
                    </button>
                )
            }
        >
            <Head title="Kamar Fisik - Hotel Ayi" />

            <div className="bg-white border border-[#dddddd] rounded-[14px] overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-[14px]">
                        <thead>
                            <tr className="border-b border-[#dddddd] bg-[#f2f2f2]/60 text-[12px] font-semibold text-[#6a6a6a]">
                                <th className="py-3 px-4">Nomor kamar</th>
                                <th className="py-3 px-4">Lantai</th>
                                <th className="py-3 px-4">Tipe kamar</th>
                                <th className="py-3 px-4">Status operasional</th>
                                <th className="py-3 px-4">Status hari ini</th>
                                <th className="py-3 px-4">Catatan</th>
                                {isAdmin && <th className="py-3 px-4 text-right">Aksi</th>}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#dddddd]">
                            {kamarList.map((k) => (
                                <tr key={k.id} className="hover:bg-[#f2f2f2]/40">
                                    <td className="py-3 px-4 font-semibold tabular-nums text-[#222222]">{k.nomor_kamar}</td>
                                    <td className="py-3 px-4 tabular-nums text-[#6a6a6a]">Lantai {k.lantai}</td>
                                    <td className="py-3 px-4 text-[#222222]">{k.tipe_kamar?.nama_tipe ?? '-'}</td>
                                    <td className="py-3 px-4">
                                        <StatusBadge
                                            status={k.status_operasional}
                                            label={
                                                k.status_operasional === 'tersedia'
                                                    ? 'Siap huni'
                                                    : k.status_operasional === 'perbaikan'
                                                      ? 'Perbaikan'
                                                      : 'Kotor'
                                            }
                                        />
                                    </td>
                                    <td className="py-3 px-4">
                                        {k.reservasi_hari_ini ? (
                                            <div className="flex flex-wrap items-center gap-2">
                                                <StatusBadge
                                                    status={k.reservasi_hari_ini.status}
                                                    label={
                                                        k.reservasi_hari_ini.status === 'check_in'
                                                            ? 'Ditempati'
                                                            : 'Dipesan'
                                                    }
                                                />
                                                <span className="text-[12px] text-[#6a6a6a] tabular-nums">
                                                    {k.reservasi_hari_ini.kode_booking}
                                                </span>
                                            </div>
                                        ) : k.status_operasional === 'tersedia' ? (
                                            <StatusBadge status="tersedia" label="Kosong / tersedia" />
                                        ) : (
                                            <span className="text-[12px] text-[#6a6a6a]">Tidak tersedia</span>
                                        )}
                                    </td>
                                    <td className="py-3 px-4 text-[#6a6a6a]">{k.catatan ?? '-'}</td>
                                    {isAdmin && (
                                        <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                                            <button
                                                type="button"
                                                onClick={() => openEdit(k)}
                                                className="min-h-[36px] px-3 text-[14px] font-medium border border-[#dddddd] rounded-[8px] hover:bg-[#f2f2f2]"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={async () => {
                                                    if (await confirmAction(`Hapus kamar ${k.nomor_kamar}?`, 'Kamar yang sudah memiliki riwayat reservasi tidak dapat dihapus.', 'Ya, hapus', true)) {
                                                        router.delete(`/master/kamar/${k.id}`);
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

            {modalOpen && isAdmin && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" role="dialog" aria-modal="true" aria-label="Form kamar fisik">
                    <div className="w-full max-w-[460px] bg-white rounded-[14px] border border-[#dddddd] shadow-popover p-6">
                        <div className="flex items-center justify-between pb-4 border-b border-[#dddddd]">
                            <h2 className="text-[18px] font-semibold">
                                {editing ? `Ubah Kamar ${editing.nomor_kamar}` : 'Tambah kamar fisik'}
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
                                <label htmlFor="tipe_kamar_id" className="block text-[14px] font-medium mb-1">Tipe kamar</label>
                                <select
                                    id="tipe_kamar_id"
                                    value={form.data.tipe_kamar_id}
                                    onChange={(e) => form.setData('tipe_kamar_id', e.target.value)}
                                    className="w-full min-h-[44px] px-3 text-[14px] border border-[#dddddd] rounded-[8px]"
                                >
                                    {tipeKamarList.map((t) => (
                                        <option key={t.id} value={t.id}>{t.nama_tipe}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label htmlFor="nomor_kamar" className="block text-[14px] font-medium mb-1">Nomor kamar</label>
                                    <input
                                        id="nomor_kamar"
                                        type="text"
                                        value={form.data.nomor_kamar}
                                        onChange={(e) => form.setData('nomor_kamar', e.target.value)}
                                        required
                                        className="w-full min-h-[44px] px-3 text-[14px] tabular-nums border border-[#dddddd] rounded-[8px]"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="lantai" className="block text-[14px] font-medium mb-1">Lantai</label>
                                    <input
                                        id="lantai"
                                        type="number"
                                        min={1}
                                        value={form.data.lantai}
                                        onChange={(e) => form.setData('lantai', Number(e.target.value))}
                                        required
                                        className="w-full min-h-[44px] px-3 text-[14px] tabular-nums border border-[#dddddd] rounded-[8px]"
                                    />
                                </div>
                            </div>
                            <div>
                                <label htmlFor="status_operasional" className="block text-[14px] font-medium mb-1">Status operasional</label>
                                <select
                                    id="status_operasional"
                                    value={form.data.status_operasional}
                                    onChange={(e) => form.setData('status_operasional', e.target.value as 'tersedia' | 'perbaikan' | 'kotor')}
                                    className="w-full min-h-[44px] px-3 text-[14px] border border-[#dddddd] rounded-[8px]"
                                >
                                    <option value="tersedia">Tersedia</option>
                                    <option value="perbaikan">Perbaikan</option>
                                    <option value="kotor">Kotor</option>
                                </select>
                            </div>
                            <div>
                                <label htmlFor="catatan" className="block text-[14px] font-medium mb-1">Catatan</label>
                                <textarea
                                    id="catatan"
                                    rows={2}
                                    value={form.data.catatan}
                                    onChange={(e) => form.setData('catatan', e.target.value)}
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
