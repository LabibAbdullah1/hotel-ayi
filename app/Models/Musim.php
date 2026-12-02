<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Musim extends Model
{
    protected $table = 'musim';

    public $timestamps = false;

    protected $fillable = [
        'nama_musim',
        'jenis_musim',
        'tanggal_mulai',
        'tanggal_selesai',
    ];

    public function tarifMusim(): HasMany
    {
        return $this->hasMany(TarifMusim::class, 'musim_id');
    }
}
