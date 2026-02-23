<?php
// routes/api.php
use App\Http\Controllers\Api\KalenderApiController;

Route::prefix('kalender')->group(function () {
    // Public - read only
    Route::get('/',           [KalenderApiController::class, 'index']);
    Route::get('/{tanggal}',  [KalenderApiController::class, 'show']);
    Route::get('/bulan/{year}/{month}', [KalenderApiController::class, 'byMonth']);

    // Protected - write
    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/',          [KalenderApiController::class, 'store']);
        Route::post('/bulk',      [KalenderApiController::class, 'storeBulk']);
        Route::put('/{tanggal}',  [KalenderApiController::class, 'update']);
        Route::delete('/{id}',    [KalenderApiController::class, 'destroy']);
    });
});

// Auth
Route::post('/auth/login',  [App\Http\Controllers\Api\AuthApiController::class, 'login']);
Route::middleware('auth:sanctum')->post('/auth/logout', [App\Http\Controllers\Api\AuthApiController::class, 'logout']);