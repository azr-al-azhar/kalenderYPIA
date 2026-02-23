<?php
use App\Http\Controllers\KalenderController;
use App\Http\Controllers\AuthController;

// Public
Route::get('/', [KalenderController::class, 'index'])->name('kalender.index');
Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
Route::post('/login', [AuthController::class, 'login']);
Route::post('/logout', [AuthController::class, 'logout'])->name('logout');

// Protected
Route::middleware('auth')->group(function () {
    Route::post('/kalender', [KalenderController::class, 'store'])->name('kalender.store');
    Route::post('/kalender/bulk', [KalenderController::class, 'storeBulk'])->name('kalender.bulk');
    Route::delete('/kalender/{id}', [KalenderController::class, 'destroy'])->name('kalender.destroy');
});