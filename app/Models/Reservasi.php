<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Reservasi extends Model
{
    protected $table = 'reservasi';

    protected $fillable = [
        'kode_booking',
        'tamu_id',
        'created_by_user_id',
        'status',
        'batas_bayar',
        'total_tagihan',
        'catatan_khusus',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'total_tagihan' => 'float',
            'batas_bayar' => 'datetime',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    public function tamu(): BelongsTo
    {
        return $this->belongsTo(Tamu::class, 'tamu_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by_user_id');
    }

    public function reservasiKamar(): HasMany
    {
        return $this->hasMany(ReservasiKamar::class, 'reservasi_id');
    }

    public function reservasiLayanan(): HasMany
    {
        return $this->hasMany(ReservasiLayanan::class, 'reservasi_id');
    }

    public function pembayaran(): HasMany
    {
        return $this->hasMany(Pembayaran::class, 'reservasi_id');
    }

    public function logAktivitas(): HasMany
    {
        return $this->hasMany(LogAktivitasReservasi::class, 'reservasi_id');
    }
}
