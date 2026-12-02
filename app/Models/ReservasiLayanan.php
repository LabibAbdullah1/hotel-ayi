<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ReservasiLayanan extends Model
{
    protected $table = 'reservasi_layanan';

    public $timestamps = false;

    protected $fillable = [
        'reservasi_id',
        'layanan_id',
        'jumlah',
        'harga_saat_pesan',
        'subtotal_layanan',
        'waktu_pesan',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'jumlah' => 'integer',
            'harga_saat_pesan' => 'float',
            'subtotal_layanan' => 'float',
            'waktu_pesan' => 'datetime',
        ];
    }

    public function reservasi(): BelongsTo
    {
        return $this->belongsTo(Reservasi::class, 'reservasi_id');
    }

    public function layanan(): BelongsTo
    {
        return $this->belongsTo(LayananTambahan::class, 'layanan_id');
    }
}
