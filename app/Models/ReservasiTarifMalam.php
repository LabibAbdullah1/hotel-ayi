<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ReservasiTarifMalam extends Model
{
    protected $table = 'reservasi_tarif_malam';

    public $timestamps = false;

    protected $fillable = [
        'reservasi_kamar_id',
        'kamar_id',
        'musim_id',
        'tanggal_menginap',
        'harga_malam',
        'is_aktif',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'harga_malam' => 'float',
            'is_aktif' => 'boolean',
        ];
    }

    public function reservasiKamar(): BelongsTo
    {
        return $this->belongsTo(ReservasiKamar::class, 'reservasi_kamar_id');
    }

    public function kamar(): BelongsTo
    {
        return $this->belongsTo(Kamar::class, 'kamar_id');
    }

    public function musim(): BelongsTo
    {
        return $this->belongsTo(Musim::class, 'musim_id');
    }
}
