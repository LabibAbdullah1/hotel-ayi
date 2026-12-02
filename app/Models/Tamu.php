<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Tamu extends Model
{
    protected $table = 'tamu';

    public $timestamps = false;

    protected $fillable = [
        'user_id',
        'nik',
        'nama_lengkap',
        'email',
        'no_hp',
        'alamat',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function reservasi(): HasMany
    {
        return $this->hasMany(Reservasi::class, 'tamu_id');
    }
}
