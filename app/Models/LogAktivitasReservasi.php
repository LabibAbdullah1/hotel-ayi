<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LogAktivitasReservasi extends Model
{
    protected $table = 'log_aktivitas_reservasi';

    public $timestamps = false;

    protected $fillable = [
        'reservasi_id',
        'actor_user_id',
        'kode_booking',
        'status_lama',
        'status_baru',
        'keterangan',
        'waktu_log',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'waktu_log' => 'datetime',
        ];
    }

    public function reservasi(): BelongsTo
    {
        return $this->belongsTo(Reservasi::class, 'reservasi_id');
    }

    public function actor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actor_user_id');
    }
}
