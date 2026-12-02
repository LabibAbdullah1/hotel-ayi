<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class TipeKamar extends Model
{
    protected $table = 'tipe_kamar';

    public $timestamps = false;

    protected $fillable = [
        'kode_tipe',
        'nama_tipe',
        'kapasitas_dewasa',
        'kapasitas_anak',
        'luas_m2',
        'deskripsi',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'kapasitas_dewasa' => 'integer',
            'kapasitas_anak' => 'integer',
            'luas_m2' => 'float',
        ];
    }

    public function fasilitas(): BelongsToMany
    {
        return $this->belongsToMany(Fasilitas::class, 'tipe_kamar_fasilitas', 'tipe_kamar_id', 'fasilitas_id');
    }

    public function kamar(): HasMany
    {
        return $this->hasMany(Kamar::class, 'tipe_kamar_id');
    }

    public function tarifMusim(): HasMany
    {
        return $this->hasMany(TarifMusim::class, 'tipe_kamar_id');
    }
}
