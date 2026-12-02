<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ReservasiKamar extends Model
{
    protected $table = 'reservasi_kamar';

    public $timestamps = false;

    protected $fillable = [
        'reservasi_id',
        'kamar_id',
        'tanggal_check_in',
        'tanggal_check_out',
        'subtotal_kamar',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'subtotal_kamar' => 'float',
        ];
    }

    public function reservasi(): BelongsTo
    {
        return $this->belongsTo(Reservasi::class, 'reservasi_id');
    }

    public function kamar(): BelongsTo
    {
        return $this->belongsTo(Kamar::class, 'kamar_id');
    }

    public function tarifMalam(): HasMany
    {
        return $this->hasMany(ReservasiTarifMalam::class, 'reservasi_kamar_id');
    }
}
