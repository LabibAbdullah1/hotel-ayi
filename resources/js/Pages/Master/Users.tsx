import { Head, router, useForm } from '@inertiajs/react';
import { X } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import AppLayout from '@/Components/AppLayout';
import type { UserRole } from '@/types';
import { confirmAction } from '@/utils/confirm';
import { labelRole } from '@/utils/format';

interface UserRow {
    id: number;
    name: string;
    email: string;
    role: UserRole;
    is_active: boolean;
}

interface UsersProps {
    users: UserRow[];
}

export default function UsersPage({ users }: UsersProps) {
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<UserRow | null>(null);

    const form = useForm({
        name: '',
        email: '',
        password: '',
        role: 'resepsionis' as UserRole,
        is_active: true,
    });

    const openCreate = () => {
        setEditing(null);
        form.setData({ name: '', email: '', password: '', role: 'resepsionis', is_active: true });
        setModalOpen(true);
    };

    const openEdit = (u: UserRow) => {
        setEditing(u);
        form.setData({ name: u.name, email: u.email, password: '', role: u.role, is_active: u.is_active });
        setModalOpen(true);
    };

    const submitForm = (e: FormEvent) => {
        e.preventDefault();
        if (editing) {
            form.put(`/master/users/${editing.id}`, { onSuccess: () => setModalOpen(false) });
        } else {
            form.post('/master/users', { onSuccess: () => setModalOpen(false) });
        }
    };

    return (
        <AppLayout
            title="Manajemen pengguna dan peran"
            subtitle="Kelola akun admin, manager, resepsionis, dan tamu"
            actions={
                <button
                    type="button"
                    onClick={openCreate}
                    className="min-h-[44px] px-5 text-[14px] font-semibold text-white bg-[#ff385c] hover:bg-[#e00b41] rounded-[8px]"
                >
                    Tambah pengguna
                </button>
            }
        >
            <Head title="Pengguna - Hotel Ayi" />

            <div className="bg-white border border-[#dddddd] rounded-[14px] overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-[14px]">
                        <thead>
                            <tr className="border-b border-[#dddddd] bg-[#f2f2f2]/60 text-[12px] font-semibold text-[#6a6a6a]">
                                <th className="py-3 px-4">Nama</th>
                                <th className="py-3 px-4">Email</th>
                                <th className="py-3 px-4">Peran</th>
                                <th className="py-3 px-4">Status</th>
                                <th className="py-3 px-4 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#dddddd]">
                            {users.map((u) => (
                                <tr key={u.id} className="hover:bg-[#f2f2f2]/40">
                                    <td className="py-3 px-4 font-medium text-[#222222]">{u.name}</td>
                                    <td className="py-3 px-4 text-[#6a6a6a]">{u.email}</td>
                                    <td className="py-3 px-4 text-[#222222]">{labelRole(u.role)}</td>
                                    <td className="py-3 px-4">
                                        <span
                                            className={`inline-flex px-2.5 py-1 text-[12px] font-semibold rounded-[20px] border ${
                                                u.is_active
                                                    ? 'bg-[#edf7ed] text-[#1b5e20] border-[#bfe2bf]'
                                                    : 'bg-[#f2f2f2] text-[#6a6a6a] border-[#dddddd]'
                                            }`}
                                        >
                                            {u.is_active ? 'Aktif' : 'Nonaktif'}
                                        </span>
                                    </td>
                                    <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                                        <button
                                            type="button"
                                            onClick={() => openEdit(u)}
                                            className="min-h-[36px] px-3 text-[14px] font-medium border border-[#dddddd] rounded-[8px] hover:bg-[#f2f2f2]"
                                        >
                                            Edit
                                        </button>
                                        <button
                                            type="button"
                                            onClick={async () => {
                                                if (await confirmAction(`Hapus akun ${u.name}?`, 'Pengguna ini tidak akan bisa mengakses aplikasi lagi.', 'Ya, hapus', true)) {
                                                    router.delete(`/master/users/${u.id}`);
                                                }
                                            }}
                                            className="min-h-[36px] px-3 text-[14px] font-medium text-[#b00020] border border-[#f5c2c7] rounded-[8px] hover:bg-[#fff0f2]"
                                        >
                                            Hapus
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" role="dialog" aria-modal="true" aria-label="Form pengguna">
                    <div className="w-full max-w-[460px] bg-white rounded-[14px] border border-[#dddddd] shadow-popover p-6">
                        <div className="flex items-center justify-between pb-4 border-b border-[#dddddd]">
                            <h2 className="text-[18px] font-semibold">
                                {editing ? `Ubah ${editing.name}` : 'Tambah pengguna'}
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
                                <label htmlFor="name" className="block text-[14px] font-medium mb-1">Nama</label>
                                <input
                                    id="name"
                                    type="text"
                                    value={form.data.name}
                                    onChange={(e) => form.setData('name', e.target.value)}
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
                                <label htmlFor="role" className="block text-[14px] font-medium mb-1">Peran</label>
                                <select
                                    id="role"
                                    value={form.data.role}
                                    onChange={(e) => form.setData('role', e.target.value as UserRole)}
                                    className="w-full min-h-[44px] px-3 text-[14px] border border-[#dddddd] rounded-[8px]"
                                >
                                    <option value="admin">Admin</option>
                                    <option value="manager">Manager</option>
                                    <option value="resepsionis">Resepsionis</option>
                                    <option value="tamu">Tamu</option>
                                </select>
                            </div>
                            <div>
                                <label htmlFor="password" className="block text-[14px] font-medium mb-1">
                                    Kata sandi {editing ? '(kosongkan jika tidak diubah)' : ''}
                                </label>
                                <input
                                    id="password"
                                    type="password"
                                    value={form.data.password}
                                    onChange={(e) => form.setData('password', e.target.value)}
                                    required={!editing}
                                    className="w-full min-h-[44px] px-3 text-[14px] border border-[#dddddd] rounded-[8px]"
                                />
                            </div>
                            <label className="inline-flex items-center gap-2 text-[14px]">
                                <input
                                    type="checkbox"
                                    checked={form.data.is_active}
                                    onChange={(e) => form.setData('is_active', e.target.checked)}
                                    className="w-4 h-4 accent-[#ff385c]"
                                />
                                <span>Akun aktif</span>
                            </label>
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
