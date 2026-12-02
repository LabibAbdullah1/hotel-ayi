<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Kamar extends Model
{
    protected $table = 'kamar';

    public $timestamps = false;

    protected $fillable = [
        'tipe_kamar_id',
        'nomor_kamar',
        'lantai',
        'status_operasional',
        'catatan',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'lantai' => 'integer',
        ];
    }

    public function tipeKamar(): BelongsTo
    {
        return $this->belongsTo(TipeKamar::class, 'tipe_kamar_id');
    }

    public function reservasiKamar(): HasMany
    {
        return $this->hasMany(ReservasiKamar::class, 'kamar_id');
    }
}
