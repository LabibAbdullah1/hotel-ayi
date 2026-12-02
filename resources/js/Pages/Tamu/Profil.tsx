import { Head, useForm, usePage } from '@inertiajs/react';
import type { FormEvent } from 'react';
import AppLayout from '@/Components/AppLayout';
import type { SharedProps, Tamu } from '@/types';

interface ProfilProps {
    tamu: Tamu | null;
}

export default function Profil({ tamu }: ProfilProps) {
    const { props } = usePage<SharedProps>();
    const user = props.auth.user;

    const { data, setData, post, processing, errors } = useForm({
        nik: tamu?.nik ?? '',
        nama_lengkap: tamu?.nama_lengkap ?? user?.name ?? '',
        no_hp: tamu?.no_hp ?? '',
        alamat: tamu?.alamat ?? '',
    });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        post('/profil-tamu');
    };

    return (
        <AppLayout
            title="Profil tamu"
            subtitle="Lengkapi identitas resmi Anda untuk keperluan check-in dan reservasi kamar"
        >
            <Head title="Profil Tamu - Hotel Ayi" />

            <div className="max-w-[600px] p-6 bg-white border border-[#dddddd] rounded-[14px]">
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label htmlFor="nik" className="block text-[14px] font-medium text-[#222222] mb-1.5">
                            NIK (16 digit)
                        </label>
                        <input
                            id="nik"
                            type="text"
                            maxLength={16}
                            value={data.nik}
                            onChange={(e) => setData('nik', e.target.value.replace(/\D/g, ''))}
                            required
                            placeholder="1471011402050001"
                            className="w-full min-h-[44px] px-4 text-[14px] tabular-nums text-[#222222] bg-white border border-[#dddddd] rounded-[8px]"
                        />
                        {errors.nik && <p className="mt-1 text-[12px] text-[#b00020]">{errors.nik}</p>}
                    </div>

                    <div>
                        <label htmlFor="nama_lengkap" className="block text-[14px] font-medium text-[#222222] mb-1.5">
                            Nama lengkap sesuai KTP
                        </label>
                        <input
                            id="nama_lengkap"
                            type="text"
                            value={data.nama_lengkap}
                            onChange={(e) => setData('nama_lengkap', e.target.value)}
                            required
                            className="w-full min-h-[44px] px-4 text-[14px] text-[#222222] bg-white border border-[#dddddd] rounded-[8px]"
                        />
                        {errors.nama_lengkap && <p className="mt-1 text-[12px] text-[#b00020]">{errors.nama_lengkap}</p>}
                    </div>

                    <div>
                        <label htmlFor="no_hp" className="block text-[14px] font-medium text-[#222222] mb-1.5">
                            Nomor HP aktif
                        </label>
                        <input
                            id="no_hp"
                            type="text"
                            value={data.no_hp}
                            onChange={(e) => setData('no_hp', e.target.value)}
                            required
                            placeholder="0812xxxxxxxx"
                            className="w-full min-h-[44px] px-4 text-[14px] tabular-nums text-[#222222] bg-white border border-[#dddddd] rounded-[8px]"
                        />
                        {errors.no_hp && <p className="mt-1 text-[12px] text-[#b00020]">{errors.no_hp}</p>}
                    </div>

                    <div>
                        <label htmlFor="alamat" className="block text-[14px] font-medium text-[#222222] mb-1.5">
                            Alamat
                        </label>
                        <textarea
                            id="alamat"
                            rows={3}
                            value={data.alamat}
                            onChange={(e) => setData('alamat', e.target.value)}
                            className="w-full p-4 text-[14px] text-[#222222] bg-white border border-[#dddddd] rounded-[8px]"
                        />
                        {errors.alamat && <p className="mt-1 text-[12px] text-[#b00020]">{errors.alamat}</p>}
                    </div>

                    <div className="pt-2">
                        <button
                            type="submit"
                            disabled={processing}
                            className="min-h-[48px] px-6 text-[14px] font-semibold text-white bg-[#ff385c] hover:bg-[#e00b41] disabled:bg-[#dddddd] rounded-[8px] transition-colors"
                        >
                            {processing ? 'Menyimpan...' : 'Simpan profil'}
                        </button>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}
