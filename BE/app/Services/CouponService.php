<?php

namespace App\Services;

use App\Models\Coupon;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class CouponService
{
    /**
     * Validate a coupon code against an order subtotal and return the coupon and computed discount.
     *
     * @return array{coupon: Coupon, discount_amount: int}
     *
     * @throws ValidationException
     */
    public function validateAndCalculate(string $rawCode, int $subtotal, bool $lockForUpdate = false): array
    {
        $code = Str::upper(trim($rawCode));

        $query = Coupon::query()->whereRaw('UPPER(code) = ?', [$code]);
        if ($lockForUpdate) {
            $query->lockForUpdate();
        }

        $coupon = $query->first();

        if (! $coupon) {
            throw ValidationException::withMessages([
                'coupon_code' => ['Mã giảm giá không tồn tại.'],
            ]);
        }

        if (! $coupon->is_active) {
            throw ValidationException::withMessages([
                'coupon_code' => ['Mã giảm giá hiện đang tạm ngưng áp dụng.'],
            ]);
        }

        $now = now();
        if ($coupon->starts_at && $coupon->starts_at->gt($now)) {
            throw ValidationException::withMessages([
                'coupon_code' => ['Mã giảm giá chưa đến thời gian áp dụng.'],
            ]);
        }

        if ($coupon->expires_at && $coupon->expires_at->lt($now)) {
            throw ValidationException::withMessages([
                'coupon_code' => ['Mã giảm giá đã hết hạn sử dụng.'],
            ]);
        }

        if ($coupon->usage_limit !== null && $coupon->used_count >= $coupon->usage_limit) {
            throw ValidationException::withMessages([
                'coupon_code' => ['Mã giảm giá đã hết lượt sử dụng.'],
            ]);
        }

        if ($subtotal < (int) $coupon->min_order_amount) {
            $minFormatted = number_format((int) $coupon->min_order_amount, 0, ',', '.');
            throw ValidationException::withMessages([
                'coupon_code' => ["Đơn hàng cần tối thiểu {$minFormatted}₫ để áp dụng mã {$coupon->code}."],
            ]);
        }

        $discountAmount = $coupon->discount_type === 'fixed'
            ? min($subtotal, (int) $coupon->discount_value)
            : min($subtotal, (int) round($subtotal * ((int) $coupon->discount_value / 100)));

        return [
            'coupon' => $coupon,
            'discount_amount' => max(0, $discountAmount),
        ];
    }
}
