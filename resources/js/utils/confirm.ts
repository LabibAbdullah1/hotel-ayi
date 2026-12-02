import Swal from 'sweetalert2';

export async function confirmAction(
    title: string,
    text: string,
    confirmButtonText = 'Ya, lanjutkan',
    isDanger = false
): Promise<boolean> {
    const result = await Swal.fire({
        icon: isDanger ? 'warning' : 'question',
        title,
        text,
        showCancelButton: true,
        confirmButtonText,
        cancelButtonText: 'Batal',
        confirmButtonColor: isDanger ? '#ff385c' : '#222222',
        cancelButtonColor: '#6a6a6a',
        reverseButtons: true,
        customClass: {
            popup: 'rounded-[14px]',
            confirmButton: 'rounded-[8px] font-semibold px-5 py-2.5',
            cancelButton: 'rounded-[8px] font-medium px-5 py-2.5',
        },
    });

    return result.isConfirmed;
}
