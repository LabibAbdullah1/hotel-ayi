<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LayananTambahan extends Model
{
    protected $table = 'layanan_tambahan';

    public $timestamps = false;

    protected $fillable = [
        'kategori_id',
        'nama_layanan',
        'satuan',
        'harga_satuan',
        'is_aktif',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'harga_satuan' => 'float',
            'is_aktif' => 'boolean',
        ];
    }

    public function kategori(): BelongsTo
    {
        return $this->belongsTo(KategoriLayanan::class, 'kategori_id');
    }
}
