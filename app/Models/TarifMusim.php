<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TarifMusim extends Model
{
    protected $table = 'tarif_musim';

    public $timestamps = false;

    protected $fillable = [
        'tipe_kamar_id',
        'musim_id',
        'harga_per_malam',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'harga_per_malam' => 'float',
        ];
    }

    public function tipeKamar(): BelongsTo
    {
        return $this->belongsTo(TipeKamar::class, 'tipe_kamar_id');
    }

    public function musim(): BelongsTo
    {
        return $this->belongsTo(Musim::class, 'musim_id');
    }
}
