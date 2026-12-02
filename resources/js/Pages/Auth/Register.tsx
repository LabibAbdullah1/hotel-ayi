import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import AppLayout from '@/Components/AppLayout';

export default function Register() {
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
    });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        post('/register');
    };

    return (
        <AppLayout title="Daftar Akun Tamu">
            <Head title="Daftar Akun Tamu - Hotel Ayi" />
            <div className="max-w-[440px] mx-auto my-6 p-6 sm:p-8 bg-white border border-[#dddddd] rounded-[14px] shadow-card">
                <h1 className="text-[20px] font-semibold text-[#222222]">Buat akun tamu</h1>
                <p className="mt-1 text-[14px] text-[#6a6a6a]">
                    Setelah mendaftar, lengkapi NIK dan nomor HP untuk memesan kamar.
                </p>

                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                    <div>
                        <label htmlFor="name" className="block text-[14px] font-medium text-[#222222] mb-1.5">
                            Nama lengkap
                        </label>
                        <input
                            id="name"
                            type="text"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            required
                            className="w-full min-h-[44px] px-4 text-[14px] text-[#222222] bg-white border border-[#dddddd] rounded-[8px]"
                        />
                        {errors.name && <p className="mt-1 text-[12px] text-[#b00020]">{errors.name}</p>}
                    </div>

                    <div>
                        <label htmlFor="email" className="block text-[14px] font-medium text-[#222222] mb-1.5">
                            Email
                        </label>
                        <input
                            id="email"
                            type="email"
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            required
                            className="w-full min-h-[44px] px-4 text-[14px] text-[#222222] bg-white border border-[#dddddd] rounded-[8px]"
                        />
                        {errors.email && <p className="mt-1 text-[12px] text-[#b00020]">{errors.email}</p>}
                    </div>

                    <div>
                        <label htmlFor="password" className="block text-[14px] font-medium text-[#222222] mb-1.5">
                            Kata sandi
                        </label>
                        <input
                            id="password"
                            type="password"
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            required
                            className="w-full min-h-[44px] px-4 text-[14px] text-[#222222] bg-white border border-[#dddddd] rounded-[8px]"
                        />
                        {errors.password && <p className="mt-1 text-[12px] text-[#b00020]">{errors.password}</p>}
                    </div>

                    <div>
                        <label htmlFor="password_confirmation" className="block text-[14px] font-medium text-[#222222] mb-1.5">
                            Ulangi kata sandi
                        </label>
                        <input
                            id="password_confirmation"
                            type="password"
                            value={data.password_confirmation}
                            onChange={(e) => setData('password_confirmation', e.target.value)}
                            required
                            className="w-full min-h-[44px] px-4 text-[14px] text-[#222222] bg-white border border-[#dddddd] rounded-[8px]"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="w-full min-h-[48px] px-6 text-[14px] font-semibold text-white bg-[#ff385c] hover:bg-[#e00b41] disabled:bg-[#dddddd] rounded-[8px] transition-colors"
                    >
                        {processing ? 'Mendaftarkan...' : 'Buat akun'}
                    </button>
                </form>

                <div className="mt-6 pt-5 border-t border-[#dddddd] text-[14px] text-[#6a6a6a]">
                    Sudah punya akun?{' '}
                    <Link href="/login" className="text-[#222222] font-medium underline">
                        Masuk di sini
                    </Link>
                </div>
            </div>
        </AppLayout>
    );
}
