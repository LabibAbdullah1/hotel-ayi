import { Head, router, useForm, usePage } from '@inertiajs/react';
import { X } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import AppLayout from '@/Components/AppLayout';
import type { KategoriLayanan, LayananTambahan, SharedProps } from '@/types';
import { confirmAction } from '@/utils/confirm';
import { formatRupiah } from '@/utils/format';

interface LayananPageProps {
    kategoriList: KategoriLayanan[];
    layananList: LayananTambahan[];
}

export default function LayananPage({ kategoriList, layananList }: LayananPageProps) {
    const { props } = usePage<SharedProps>();
    const isAdmin = props.auth.user?.role === 'admin';

    const [editing, setEditing] = useState<LayananTambahan | null>(null);

    const katForm = useForm({
        parent_id: '',
        kode_kategori: '',
        nama_kategori: '',
    });

    const layForm = useForm({
        kategori_id: kategoriList[0]?.id ? String(kategoriList[0].id) : '',
        nama_layanan: '',
        satuan: 'porsi',
        harga_satuan: '',
        is_aktif: true,
    });

    const editForm = useForm({
        kategori_id: '',
        nama_layanan: '',
        satuan: 'porsi',
        harga_satuan: '',
        is_aktif: true,
    });

    const submitKategori = (e: FormEvent) => {
        e.preventDefault();
        katForm.post('/master/kategori-layanan', { onSuccess: () => katForm.reset() });
    };

    const submitLayanan = (e: FormEvent) => {
        e.preventDefault();
        layForm.post('/master/layanan', { onSuccess: () => layForm.reset('nama_layanan', 'harga_satuan') });
    };

    const openEdit = (l: LayananTambahan) => {
        setEditing(l);
        editForm.setData({
            kategori_id: String(l.kategori_id),
            nama_layanan: l.nama_layanan,
            satuan: l.satuan,
            harga_satuan: String(l.harga_satuan),
            is_aktif: Boolean(l.is_aktif),
        });
    };

    const submitEdit = (e: FormEvent) => {
        e.preventDefault();
        if (!editing) {
            return;
        }
        editForm.put(`/master/layanan/${editing.id}`, {
            onSuccess: () => setEditing(null),
        });
    };

    return (
        <AppLayout
            title="Master kategori dan layanan tambahan"
            subtitle="Struktur kategori bertingkat dan daftar layanan F&B, spa, serta transportasi"
        >
            <Head title="Layanan Tambahan - Hotel Ayi" />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Kategori Bertingkat */}
                <section className="p-5 bg-white border border-[#dddddd] rounded-[14px] space-y-4">
                    <h2 className="text-[16px] font-semibold text-[#222222]">Kategori layanan</h2>

                    <div className="divide-y divide-[#dddddd]">
                        {kategoriList.map((k) => (
                            <div key={k.id} className="py-2.5 flex items-center justify-between gap-2 text-[14px]">
                                <div>
                                    <p className="font-medium text-[#222222]">{k.nama_kategori}</p>
                                    <p className="text-[12px] text-[#6a6a6a]">
                                        {k.kode_kategori} {k.parent ? `· Induk: ${k.parent.nama_kategori}` : '· Kategori induk'}
                                    </p>
                                </div>
                                {isAdmin && (
                                    <button
                                        type="button"
                                        onClick={async () => {
                                            if (await confirmAction(`Hapus kategori ${k.nama_kategori}?`, 'Kategori yang memiliki sub-kategori atau layanan tidak dapat dihapus.', 'Ya, hapus', true)) {
                                                router.delete(`/master/kategori-layanan/${k.id}`);
                                            }
                                        }}
                                        className="min-h-[36px] px-2.5 text-[12px] text-[#b00020] border border-[#f5c2c7] rounded-[8px] hover:bg-[#fff0f2]"
                                    >
                                        Hapus
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>

                    {isAdmin && (
                        <form onSubmit={submitKategori} className="pt-4 border-t border-[#dddddd] space-y-3">
                            <p className="text-[14px] font-semibold">Tambah kategori</p>
                            <div>
                                <label htmlFor="parent_id" className="block text-[12px] text-[#6a6a6a] mb-1">Induk kategori (opsional)</label>
                                <select
                                    id="parent_id"
                                    value={katForm.data.parent_id}
                                    onChange={(e) => katForm.setData('parent_id', e.target.value)}
                                    className="w-full min-h-[44px] px-3 text-[14px] border border-[#dddddd] rounded-[8px]"
                                >
                                    <option value="">Kategori induk utama</option>
                                    {kategoriList.map((k) => (
                                        <option key={k.id} value={k.id}>{k.nama_kategori}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="kode_kategori" className="block text-[12px] text-[#6a6a6a] mb-1">Kode</label>
                                <input
                                    id="kode_kategori"
                                    type="text"
                                    value={katForm.data.kode_kategori}
                                    onChange={(e) => katForm.setData('kode_kategori', e.target.value)}
                                    required
                                    className="w-full min-h-[44px] px-3 text-[14px] border border-[#dddddd] rounded-[8px]"
                                />
                            </div>
                            <div>
                                <label htmlFor="nama_kategori" className="block text-[12px] text-[#6a6a6a] mb-1">Nama kategori</label>
                                <input
                                    id="nama_kategori"
                                    type="text"
                                    value={katForm.data.nama_kategori}
                                    onChange={(e) => katForm.setData('nama_kategori', e.target.value)}
                                    required
                                    className="w-full min-h-[44px] px-3 text-[14px] border border-[#dddddd] rounded-[8px]"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={katForm.processing}
                                className="w-full min-h-[44px] text-[14px] font-medium border border-[#dddddd] hover:bg-[#f2f2f2] rounded-[8px]"
                            >
                                Simpan kategori
                            </button>
                        </form>
                    )}
                </section>

                {/* Daftar Layanan Tambahan */}
                <section className="lg:col-span-2 space-y-6">
                    {isAdmin && (
                        <form onSubmit={submitLayanan} className="p-5 bg-white border border-[#dddddd] rounded-[14px] grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
                            <div className="sm:col-span-2">
                                <label htmlFor="nama_layanan" className="block text-[12px] font-medium text-[#6a6a6a] mb-1">Nama layanan</label>
                                <input
                                    id="nama_layanan"
                                    type="text"
                                    value={layForm.data.nama_layanan}
                                    onChange={(e) => layForm.setData('nama_layanan', e.target.value)}
                                    required
                                    className="w-full min-h-[44px] px-3 text-[14px] border border-[#dddddd] rounded-[8px]"
                                />
                            </div>
                            <div>
                                <label htmlFor="kategori_id" className="block text-[12px] font-medium text-[#6a6a6a] mb-1">Kategori</label>
                                <select
                                    id="kategori_id"
                                    value={layForm.data.kategori_id}
                                    onChange={(e) => layForm.setData('kategori_id', e.target.value)}
                                    className="w-full min-h-[44px] px-3 text-[14px] border border-[#dddddd] rounded-[8px]"
                                >
                                    {kategoriList.map((k) => (
                                        <option key={k.id} value={k.id}>{k.nama_kategori}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="harga_satuan" className="block text-[12px] font-medium text-[#6a6a6a] mb-1">Harga</label>
                                <input
                                    id="harga_satuan"
                                    type="number"
                                    min={0}
                                    value={layForm.data.harga_satuan}
                                    onChange={(e) => layForm.setData('harga_satuan', e.target.value)}
                                    required
                                    className="w-full min-h-[44px] px-3 text-[14px] tabular-nums border border-[#dddddd] rounded-[8px]"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={layForm.processing}
                                className="min-h-[44px] px-4 text-[14px] font-semibold text-white bg-[#ff385c] hover:bg-[#e00b41] rounded-[8px]"
                            >
                                Tambah
                            </button>
                        </form>
                    )}

                    <div className="bg-white border border-[#dddddd] rounded-[14px] overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-[14px]">
                                <thead>
                                    <tr className="border-b border-[#dddddd] bg-[#f2f2f2]/60 text-[12px] font-semibold text-[#6a6a6a]">
                                        <th className="py-3 px-4">Nama layanan</th>
                                        <th className="py-3 px-4">Kategori</th>
                                        <th className="py-3 px-4">Status</th>
                                        <th className="py-3 px-4 text-right">Harga</th>
                                        {isAdmin && <th className="py-3 px-4 text-right">Aksi</th>}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#dddddd]">
                                    {layananList.map((l) => (
                                        <tr key={l.id} className="hover:bg-[#f2f2f2]/40">
                                            <td className="py-3 px-4 font-medium text-[#222222]">
                                                {l.nama_layanan}
                                                <span className="ml-1.5 text-[12px] font-normal text-[#6a6a6a]">({l.satuan})</span>
                                            </td>
                                            <td className="py-3 px-4 text-[#6a6a6a]">{l.kategori?.nama_kategori ?? '-'}</td>
                                            <td className="py-3 px-4">
                                                <span
                                                    className={`inline-flex px-2.5 py-1 text-[12px] font-semibold rounded-[20px] border ${
                                                        l.is_aktif
                                                            ? 'bg-[#edf7ed] text-[#1b5e20] border-[#bfe2bf]'
                                                            : 'bg-[#f2f2f2] text-[#6a6a6a] border-[#dddddd]'
                                                    }`}
                                                >
                                                    {l.is_aktif ? 'Aktif' : 'Nonaktif'}
                                                </span>
                                            </td>
                                            <td className="py-3 px-4 text-right font-semibold tabular-nums text-[#222222]">
                                                {formatRupiah(l.harga_satuan)}
                                            </td>
                                            {isAdmin && (
                                                <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                                                    <button
                                                        type="button"
                                                        onClick={() => openEdit(l)}
                                                        className="min-h-[36px] px-3 text-[14px] font-medium border border-[#dddddd] rounded-[8px] hover:bg-[#f2f2f2]"
                                                    >
                                                        Edit
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={async () => {
                                                            if (await confirmAction(`Hapus layanan ${l.nama_layanan}?`, 'Layanan yang pernah dipesan pada reservasi tidak dapat dihapus.', 'Ya, hapus', true)) {
                                                                router.delete(`/master/layanan/${l.id}`);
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
                </section>
            </div>

            {editing && isAdmin && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" role="dialog" aria-modal="true" aria-label="Edit layanan">
                    <div className="w-full max-w-[460px] bg-white rounded-[14px] border border-[#dddddd] shadow-popover p-6">
                        <div className="flex items-center justify-between pb-4 border-b border-[#dddddd]">
                            <h2 className="text-[18px] font-semibold">Ubah layanan</h2>
                            <button
                                type="button"
                                onClick={() => setEditing(null)}
                                aria-label="Tutup modal"
                                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[8px] hover:bg-[#f2f2f2]"
                            >
                                <X size={18} strokeWidth={1.5} aria-hidden="true" />
                            </button>
                        </div>

                        <form onSubmit={submitEdit} className="mt-4 space-y-4">
                            <div>
                                <label htmlFor="edit_kategori_id" className="block text-[14px] font-medium mb-1">Kategori</label>
                                <select
                                    id="edit_kategori_id"
                                    value={editForm.data.kategori_id}
                                    onChange={(e) => editForm.setData('kategori_id', e.target.value)}
                                    className="w-full min-h-[44px] px-3 text-[14px] border border-[#dddddd] rounded-[8px]"
                                >
                                    {kategoriList.map((k) => (
                                        <option key={k.id} value={k.id}>{k.nama_kategori}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="edit_nama_layanan" className="block text-[14px] font-medium mb-1">Nama layanan</label>
                                <input
                                    id="edit_nama_layanan"
                                    type="text"
                                    value={editForm.data.nama_layanan}
                                    onChange={(e) => editForm.setData('nama_layanan', e.target.value)}
                                    required
                                    className="w-full min-h-[44px] px-3 text-[14px] border border-[#dddddd] rounded-[8px]"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label htmlFor="edit_satuan" className="block text-[14px] font-medium mb-1">Satuan</label>
                                    <input
                                        id="edit_satuan"
                                        type="text"
                                        value={editForm.data.satuan}
                                        onChange={(e) => editForm.setData('satuan', e.target.value)}
                                        required
                                        className="w-full min-h-[44px] px-3 text-[14px] border border-[#dddddd] rounded-[8px]"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="edit_harga_satuan" className="block text-[14px] font-medium mb-1">Harga satuan</label>
                                    <input
                                        id="edit_harga_satuan"
                                        type="number"
                                        min={0}
                                        value={editForm.data.harga_satuan}
                                        onChange={(e) => editForm.setData('harga_satuan', e.target.value)}
                                        required
                                        className="w-full min-h-[44px] px-3 text-[14px] tabular-nums border border-[#dddddd] rounded-[8px]"
                                    />
                                </div>
                            </div>
                            <label className="inline-flex items-center gap-2 text-[14px]">
                                <input
                                    type="checkbox"
                                    checked={editForm.data.is_aktif}
                                    onChange={(e) => editForm.setData('is_aktif', e.target.checked)}
                                    className="w-4 h-4 accent-[#ff385c]"
                                />
                                <span>Layanan aktif</span>
                            </label>
                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setEditing(null)}
                                    className="min-h-[44px] px-4 text-[14px] font-medium border border-[#dddddd] rounded-[8px]"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={editForm.processing}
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
