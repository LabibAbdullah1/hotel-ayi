<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class KategoriLayanan extends Model
{
    protected $table = 'kategori_layanan';

    public $timestamps = false;

    protected $fillable = [
        'parent_id',
        'kode_kategori',
        'nama_kategori',
    ];

    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id');
    }

    public function layananTambahan(): HasMany
    {
        return $this->hasMany(LayananTambahan::class, 'kategori_id');
    }
}
