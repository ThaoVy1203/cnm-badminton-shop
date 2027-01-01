<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\StoreSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SettingController extends Controller
{
    /**
     * @var array<string, string>
     */
    private const DEFAULTS = [
        'store_name' => 'Goodminton — Badminton Store',
        'hotline' => '19000311',
        'email' => 'goodmintonshop@gmail.com',
        'free_ship_threshold' => '1000000',
        'address' => '48 Cao Thắng, P.Hải Châu, TP.Đà Nẵng',
    ];

    /**
     * Return current store settings.
     */
    public function index(): JsonResponse
    {
        return response()->json([
            'data' => $this->loadSettings(),
        ]);
    }

    /**
     * Persist updated store settings.
     */
    public function update(Request $request): JsonResponse
    {
        $rawThreshold = $request->input('free_ship_threshold');
        if (is_string($rawThreshold)) {
            $cleanedThreshold = preg_replace('/[^\d]/', '', $rawThreshold);
            $request->merge([
                'free_ship_threshold' => $cleanedThreshold === '' ? null : (int) $cleanedThreshold,
            ]);
        }

        $validated = $request->validate([
            'store_name' => ['required', 'string', 'max:255'],
            'hotline' => ['required', 'string', 'max:50'],
            'email' => ['required', 'string', 'email', 'max:255'],
            'free_ship_threshold' => ['required', 'integer', 'min:0'],
            'address' => ['required', 'string', 'max:500'],
        ], [
            'store_name.required' => 'Vui lòng nhập tên cửa hàng.',
            'hotline.required' => 'Vui lòng nhập hotline hỗ trợ.',
            'email.required' => 'Vui lòng nhập email liên hệ.',
            'email.email' => 'Email liên hệ không hợp lệ.',
            'free_ship_threshold.required' => 'Vui lòng nhập ngưỡng miễn phí vận chuyển.',
            'address.required' => 'Vui lòng nhập địa chỉ showroom.',
        ]);

        foreach ($validated as $key => $value) {
            StoreSetting::updateOrCreate(
                ['key' => $key],
                ['value' => (string) $value]
            );
        }

        return response()->json([
            'message' => 'Đã lưu cấu hình hệ thống cửa hàng.',
            'data' => $this->loadSettings(),
        ]);
    }

    /**
     * @return array<string, int|string>
     */
    private function loadSettings(): array
    {
        return StoreSetting::publicConfig();
    }
}
