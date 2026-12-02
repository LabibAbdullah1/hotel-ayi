<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Fasilitas extends Model
{
    protected $table = 'fasilitas';

    public $timestamps = false;

    protected $fillable = [
        'nama_fasilitas',
        'ikon',
    ];

    public function tipeKamar(): BelongsToMany
    {
        return $this->belongsToMany(TipeKamar::class, 'tipe_kamar_fasilitas', 'fasilitas_id', 'tipe_kamar_id');
    }
}
