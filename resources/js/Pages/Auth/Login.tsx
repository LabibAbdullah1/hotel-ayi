import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import AppLayout from '@/Components/AppLayout';

export default function Login() {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        post('/login');
    };

    return (
        <AppLayout title="Masuk ke Hotel Ayi">
            <Head title="Masuk - Hotel Ayi" />
            <div className="max-w-[440px] mx-auto my-6 p-6 sm:p-8 bg-white border border-[#dddddd] rounded-[14px] shadow-card">
                <h1 className="text-[20px] font-semibold text-[#222222]">Masuk ke akun</h1>
                <p className="mt-1 text-[14px] text-[#6a6a6a]">
                    Gunakan email dan kata sandi akun hotel Anda.
                </p>

                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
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
                            autoComplete="email"
                            placeholder="nama@hotel.test"
                            className="w-full min-h-[44px] px-4 text-[14px] text-[#222222] bg-white border border-[#dddddd] rounded-[8px] focus:border-[#222222]"
                        />
                        {errors.email && (
                            <p className="mt-1 text-[12px] text-[#b00020]">{errors.email}</p>
                        )}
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
                            autoComplete="current-password"
                            className="w-full min-h-[44px] px-4 text-[14px] text-[#222222] bg-white border border-[#dddddd] rounded-[8px] focus:border-[#222222]"
                        />
                        {errors.password && (
                            <p className="mt-1 text-[12px] text-[#b00020]">{errors.password}</p>
                        )}
                    </div>

                    <div className="flex items-center justify-between pt-1">
                        <label htmlFor="remember" className="inline-flex items-center gap-2 text-[14px] text-[#222222]">
                            <input
                                id="remember"
                                type="checkbox"
                                checked={data.remember}
                                onChange={(e) => setData('remember', e.target.checked)}
                                className="w-4 h-4 accent-[#ff385c]"
                            />
                            <span>Ingat sesi ini</span>
                        </label>
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="w-full min-h-[48px] px-6 text-[14px] font-semibold text-white bg-[#ff385c] hover:bg-[#e00b41] disabled:bg-[#dddddd] rounded-[8px] transition-colors"
                    >
                        {processing ? 'Memproses...' : 'Masuk'}
                    </button>
                </form>

                <div className="mt-6 pt-5 border-t border-[#dddddd] text-[14px] text-[#6a6a6a]">
                    Belum punya akun tamu?{' '}
                    <Link href="/register" className="text-[#222222] font-medium underline">
                        Daftar akun baru
                    </Link>
                </div>
            </div>
        </AppLayout>
    );
}
