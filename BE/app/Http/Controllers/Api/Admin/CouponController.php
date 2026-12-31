<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Coupon;
use App\Support\PaginatesCollection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class CouponController extends Controller
{
    use PaginatesCollection;

    /**
     * List coupons with search, status/type filters, KPIs, and pagination.
     */
    public function index(Request $request): JsonResponse
    {
        $allCoupons = Coupon::query()
            ->orderByDesc('id')
            ->get();

        $now = now();
        $kpi = [
            'total_coupons' => $allCoupons->count(),
            'active_coupons' => $allCoupons->filter(
                fn (Coupon $c): bool => $c->is_active && (! $c->expires_at || $c->expires_at->isFuture())
            )->count(),
            'expired_coupons' => $allCoupons->filter(
                fn (Coupon $c): bool => $c->expires_at !== null && $c->expires_at->isPast()
            )->count(),
            'total_used' => (int) $allCoupons->sum('used_count'),
        ];

        $search = Str::lower(trim((string) $request->query('search', '')));
        $status = Str::lower(trim((string) $request->query('status', 'all')));
        $type = Str::lower(trim((string) $request->query('discount_type', 'all')));

        $filtered = $allCoupons->filter(function (Coupon $coupon) use ($search, $status, $type, $now): bool {
            if ($type !== '' && $type !== 'all' && $coupon->discount_type !== $type) {
                return false;
            }

            if ($status !== '' && $status !== 'all') {
                $isExpired = $coupon->expires_at !== null && $coupon->expires_at->lte($now);
                $isExhausted = $coupon->usage_limit !== null && $coupon->used_count >= $coupon->usage_limit;

                if ($status === 'active' && (! $coupon->is_active || $isExpired || $isExhausted)) {
                    return false;
                }
                if ($status === 'inactive' && $coupon->is_active) {
                    return false;
                }
                if ($status === 'expired' && ! $isExpired && ! $isExhausted) {
                    return false;
                }
            }

            if ($search !== '' && ! str_contains(Str::lower($coupon->code), $search)) {
                return false;
            }

            return true;
        });

        $paginated = $this->paginateCollection($filtered, $request, 12);

        return response()->json([
            'data' => $paginated['items']->map(fn (Coupon $coupon): array => $this->formatCoupon($coupon))->all(),
            'meta' => $paginated['meta'],
            'kpi' => $kpi,
        ]);
    }

    /**
     * Show one coupon detail.
     */
    public function show(int $id): JsonResponse
    {
        $coupon = Coupon::query()->find($id);
        if (! $coupon) {
            return response()->json([
                'message' => 'Không tìm thấy mã giảm giá.',
            ], 404);
        }

        return response()->json([
            'data' => $this->formatCoupon($coupon),
        ]);
    }

    /**
     * Create a new coupon.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $this->validateCouponPayload($request);

        $coupon = Coupon::query()->create([
            'code' => $validated['code'],
            'discount_type' => $validated['discount_type'],
            'discount_value' => $validated['discount_value'],
            'min_order_amount' => $validated['min_order_amount'] ?? 0,
            'usage_limit' => $validated['usage_limit'] ?? null,
            'used_count' => 0,
            'starts_at' => $validated['starts_at'] ?? null,
            'expires_at' => $validated['expires_at'] ?? null,
            'is_active' => $validated['is_active'] ?? true,
        ]);

        return response()->json([
            'message' => "Đã tạo mã giảm giá {$coupon->code}.",
            'data' => $this->formatCoupon($coupon),
        ], 201);
    }

    /**
     * Update an existing coupon.
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $coupon = Coupon::query()->find($id);
        if (! $coupon) {
            return response()->json([
                'message' => 'Không tìm thấy mã giảm giá.',
            ], 404);
        }

        $validated = $this->validateCouponPayload($request, $coupon->id);

        $coupon->update([
            'code' => $validated['code'],
            'discount_type' => $validated['discount_type'],
            'discount_value' => $validated['discount_value'],
            'min_order_amount' => $validated['min_order_amount'] ?? 0,
            'usage_limit' => $validated['usage_limit'] ?? null,
            'starts_at' => $validated['starts_at'] ?? null,
            'expires_at' => $validated['expires_at'] ?? null,
            'is_active' => $validated['is_active'] ?? $coupon->is_active,
        ]);

        return response()->json([
            'message' => "Đã cập nhật mã giảm giá {$coupon->code}.",
            'data' => $this->formatCoupon($coupon->fresh()),
        ]);
    }

    /**
     * Toggle active status of a coupon.
     */
    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $coupon = Coupon::query()->find($id);
        if (! $coupon) {
            return response()->json([
                'message' => 'Không tìm thấy mã giảm giá.',
            ], 404);
        }

        $validated = $request->validate([
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $nextActive = array_key_exists('is_active', $validated)
            ? (bool) $validated['is_active']
            : ! $coupon->is_active;

        $coupon->update(['is_active' => $nextActive]);

        return response()->json([
            'message' => $nextActive ? 'Đã kích hoạt mã giảm giá.' : 'Đã tạm tắt mã giảm giá.',
            'data' => $this->formatCoupon($coupon->fresh()),
        ]);
    }

    /**
     * Delete a coupon (historical orders retain null coupon_id via nullOnDelete).
     */
    public function destroy(int $id): JsonResponse
    {
        $coupon = Coupon::query()->find($id);
        if (! $coupon) {
            return response()->json([
                'message' => 'Không tìm thấy mã giảm giá.',
            ], 404);
        }

        $code = $coupon->code;
        $coupon->delete();

        return response()->json([
            'message' => "Đã xóa mã giảm giá {$code}.",
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function validateCouponPayload(Request $request, ?int $ignoreId = null): array
    {
        $rawCode = is_string($request->input('code'))
            ? Str::upper(trim($request->input('code')))
            : $request->input('code');

        $request->merge([
            'code' => $rawCode,
            'usage_limit' => $request->input('usage_limit') === '' ? null : $request->input('usage_limit'),
            'starts_at' => $request->input('starts_at') === '' ? null : $request->input('starts_at'),
            'expires_at' => $request->input('expires_at') === '' ? null : $request->input('expires_at'),
        ]);

        $discountType = (string) $request->input('discount_type', 'percent');
        $maxRule = $discountType === 'percent' ? ['max:100'] : [];

        return $request->validate([
            'code' => [
                'required',
                'string',
                'min:3',
                'max:30',
                'regex:/^[A-Z0-9_-]+$/',
                Rule::unique('coupons', 'code')->ignore($ignoreId),
            ],
            'discount_type' => ['required', 'string', Rule::in(['percent', 'fixed'])],
            'discount_value' => array_merge(['required', 'integer', 'min:1'], $maxRule),
            'min_order_amount' => ['nullable', 'integer', 'min:0'],
            'usage_limit' => ['nullable', 'integer', 'min:1'],
            'starts_at' => ['nullable', 'date'],
            'expires_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'is_active' => ['sometimes', 'boolean'],
        ], [
            'code.required' => 'Vui lòng nhập mã giảm giá.',
            'code.min' => 'Mã giảm giá tối thiểu 3 ký tự.',
            'code.regex' => 'Mã giảm giá chỉ gồm chữ hoa, số, dấu gạch ngang hoặc gạch dưới.',
            'code.unique' => 'Mã giảm giá này đã tồn tại.',
            'discount_type.in' => 'Loại giảm giá không hợp lệ.',
            'discount_value.required' => 'Vui lòng nhập mức giảm.',
            'discount_value.min' => 'Mức giảm phải lớn hơn 0.',
            'discount_value.max' => 'Giảm theo phần trăm tối đa 100%.',
            'expires_at.after_or_equal' => 'Ngày kết thúc phải sau hoặc bằng ngày bắt đầu.',
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function formatCoupon(Coupon $coupon): array
    {
        $isExpired = $coupon->expires_at !== null && $coupon->expires_at->isPast();
        $isExhausted = $coupon->usage_limit !== null && $coupon->used_count >= $coupon->usage_limit;

        $effectiveStatus = ! $coupon->is_active
            ? 'inactive'
            : ($isExpired || $isExhausted ? 'expired' : 'active');

        return [
            'id' => $coupon->id,
            'code' => $coupon->code,
            'discount_type' => $coupon->discount_type,
            'discount_value' => (int) $coupon->discount_value,
            'min_order_amount' => (int) $coupon->min_order_amount,
            'usage_limit' => $coupon->usage_limit !== null ? (int) $coupon->usage_limit : null,
            'used_count' => (int) $coupon->used_count,
            'starts_at' => $coupon->starts_at?->toIso8601String(),
            'expires_at' => $coupon->expires_at?->toIso8601String(),
            'is_active' => (bool) $coupon->is_active,
            'effective_status' => $effectiveStatus,
            'created_at' => $coupon->created_at?->toIso8601String(),
        ];
    }
}
