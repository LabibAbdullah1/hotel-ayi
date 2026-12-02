<?php

use App\Http\Controllers\AuditLogController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CatalogController;
use App\Http\Controllers\KamarController;
use App\Http\Controllers\KamarSearchController;
use App\Http\Controllers\LaporanKpiController;
use App\Http\Controllers\LayananController;
use App\Http\Controllers\MusimController;
use App\Http\Controllers\ProfileTamuController;
use App\Http\Controllers\ReservasiController;
use App\Http\Controllers\TamuController;
use App\Http\Controllers\TipeKamarController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

Route::get('/', [CatalogController::class, 'index'])->name('home');
Route::get('/ketersediaan', [KamarSearchController::class, 'index'])->name('ketersediaan');

Route::middleware('guest')->group(function (): void {
    Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1')->name('login.store');
    Route::get('/register', [AuthController::class, 'showRegister'])->name('register');
    Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:10,1')->name('register.store');
});

Route::middleware('auth')->group(function (): void {
    Route::post('/logout', [AuthController::class, 'logout'])->name('logout');

    // Profil Tamu (khusus role tamu)
    Route::middleware('role:tamu')->group(function (): void {
        Route::get('/profil-tamu', [ProfileTamuController::class, 'edit'])->name('profil-tamu.edit');
        Route::post('/profil-tamu', [ProfileTamuController::class, 'update'])->name('profil-tamu.update');
    });

    // Operasional Pencarian & Reservasi (Admin, Resepsionis, Tamu)
    Route::middleware(['role:admin,resepsionis,tamu', 'tamu.profile'])->group(function (): void {
        Route::get('/cari-kamar', [KamarSearchController::class, 'index'])->name('kamar.cari');
        Route::get('/reservasi', [ReservasiController::class, 'index'])->name('reservasi.index');
        Route::post('/reservasi', [ReservasiController::class, 'store'])->middleware('throttle:20,1')->name('reservasi.store');
        Route::get('/reservasi/{id}', [ReservasiController::class, 'show'])->name('reservasi.show');
        Route::post('/reservasi/{id}/layanan', [ReservasiController::class, 'tambahLayanan'])->name('reservasi.layanan.store');
        Route::post('/reservasi/{id}/bayar', [ReservasiController::class, 'prosesPembayaran'])->name('reservasi.bayar');
        Route::post('/reservasi/{id}/status', [ReservasiController::class, 'ubahStatus'])->name('reservasi.status');
        Route::get('/reservasi/{id}/kwitansi', [ReservasiController::class, 'kwitansi'])->name('reservasi.kwitansi');
    });

    // Data Tamu: Manager read-only (masked), Admin & Resepsionis CRUD
    Route::middleware('role:admin,resepsionis,manager')->group(function (): void {
        Route::get('/tamu', [TamuController::class, 'index'])->name('tamu.index');
    });

    Route::middleware('role:admin,resepsionis')->group(function (): void {
        Route::get('/tamu/search', [TamuController::class, 'search'])->name('tamu.search');
        Route::post('/tamu', [TamuController::class, 'store'])->name('tamu.store');
        Route::put('/tamu/{id}', [TamuController::class, 'update'])->name('tamu.update');
        Route::delete('/tamu/{id}', [TamuController::class, 'destroy'])->name('tamu.destroy');
    });

    // Laporan KPI & Audit Log (Admin & Manager)
    Route::middleware('role:admin,manager')->group(function (): void {
        Route::get('/laporan/kpi', [LaporanKpiController::class, 'index'])->name('laporan.kpi');
        Route::get('/laporan/audit-log', [AuditLogController::class, 'index'])->name('laporan.audit');
    });

    // Master Data Read-Only untuk Manager & Resepsionis (sesuai matriks PRD)
    Route::middleware('role:admin,manager')->group(function (): void {
        Route::get('/master/tipe-kamar', [TipeKamarController::class, 'index'])->name('master.tipe-kamar.index');
    });

    Route::middleware('role:admin,manager,resepsionis')->group(function (): void {
        Route::get('/master/kamar', [KamarController::class, 'index'])->name('master.kamar.index');
        Route::get('/master/musim', [MusimController::class, 'index'])->name('master.musim.index');
        Route::get('/master/layanan', [LayananController::class, 'index'])->name('master.layanan.index');
    });

    // Master Data Write (Khusus Admin)
    Route::middleware('role:admin')->prefix('master')->name('master.')->group(function (): void {
        Route::post('/tipe-kamar', [TipeKamarController::class, 'store'])->name('tipe-kamar.store');
        Route::put('/tipe-kamar/{id}', [TipeKamarController::class, 'update'])->name('tipe-kamar.update');
        Route::delete('/tipe-kamar/{id}', [TipeKamarController::class, 'destroy'])->name('tipe-kamar.destroy');

        Route::post('/fasilitas', [TipeKamarController::class, 'storeFasilitas'])->name('fasilitas.store');

        Route::post('/kamar', [KamarController::class, 'store'])->name('kamar.store');
        Route::put('/kamar/{id}', [KamarController::class, 'update'])->name('kamar.update');
        Route::delete('/kamar/{id}', [KamarController::class, 'destroy'])->name('kamar.destroy');

        Route::post('/musim', [MusimController::class, 'store'])->name('musim.store');
        Route::put('/musim/{id}', [MusimController::class, 'update'])->name('musim.update');
        Route::delete('/musim/{id}', [MusimController::class, 'destroy'])->name('musim.destroy');
        Route::post('/tarif-musim', [MusimController::class, 'storeTarif'])->name('tarif-musim.store');

        Route::post('/kategori-layanan', [LayananController::class, 'storeKategori'])->name('kategori.store');
        Route::delete('/kategori-layanan/{id}', [LayananController::class, 'destroyKategori'])->name('kategori.destroy');
        Route::post('/layanan', [LayananController::class, 'store'])->name('layanan.store');
        Route::put('/layanan/{id}', [LayananController::class, 'update'])->name('layanan.update');
        Route::delete('/layanan/{id}', [LayananController::class, 'destroy'])->name('layanan.destroy');

        Route::get('/users', [UserController::class, 'index'])->name('users.index');
        Route::post('/users', [UserController::class, 'store'])->name('users.store');
        Route::put('/users/{id}', [UserController::class, 'update'])->name('users.update');
        Route::delete('/users/{id}', [UserController::class, 'destroy'])->name('users.destroy');
    });
});
