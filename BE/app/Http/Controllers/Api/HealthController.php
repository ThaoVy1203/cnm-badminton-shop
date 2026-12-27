<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class HealthController extends Controller
{
    /**
     * Check application and PostgreSQL database connectivity.
     */
    public function __invoke(): JsonResponse
    {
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
    }
}
