import { usePage } from '@inertiajs/react';
import { useEffect } from 'react';
import Swal from 'sweetalert2';
import type { SharedProps } from '@/types';

export default function FlashAlert() {
    const { props } = usePage<SharedProps>();
    const flash = props.flash ?? {};

    useEffect(() => {
        if (flash.error) {
            void Swal.fire({
                icon: 'error',
                title: 'Terjadi kesalahan',
                text: flash.error,
                confirmButtonText: 'Mengerti',
                confirmButtonColor: '#ff385c',
                customClass: {
                    popup: 'rounded-[14px]',
                    confirmButton: 'rounded-[8px] font-semibold px-6 py-2.5',
                },
            });
        } else if (flash.warning) {
            void Swal.fire({
                icon: 'warning',
                title: 'Perhatian',
                text: flash.warning,
                confirmButtonText: 'Mengerti',
                confirmButtonColor: '#ff385c',
                customClass: {
                    popup: 'rounded-[14px]',
                    confirmButton: 'rounded-[8px] font-semibold px-6 py-2.5',
                },
            });
        } else if (flash.success) {
            void Swal.fire({
                icon: 'success',
                title: 'Berhasil',
                text: flash.success,
                confirmButtonText: 'OK',
                confirmButtonColor: '#222222',
                timer: 4500,
                timerProgressBar: true,
                customClass: {
                    popup: 'rounded-[14px]',
                    confirmButton: 'rounded-[8px] font-semibold px-6 py-2.5',
                },
            });
        }
    }, [flash.success, flash.error, flash.warning]);

    return null;
}
