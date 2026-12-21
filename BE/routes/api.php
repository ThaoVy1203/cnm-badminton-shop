<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

Route::get('/health', function () {
    try {
        DB::select('SELECT 1');

        return response()->json([
            'status' => 'ok',
            'app' => config('app.name'),
            'database' => 'connected',
            'connection' => config('database.default'),
            'timestamp' => now()->toIso8601String(),
        ]);
    } catch (\Throwable $e) {
        return response()->json([
            'status' => 'error',
            'app' => config('app.name'),
            'database' => 'disconnected',
            'message' => app()->hasDebugModeEnabled()
                ? $e->getMessage()
                : 'Database connection failed.',
            'timestamp' => now()->toIso8601String(),
        ], 500);
    }
});

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');
