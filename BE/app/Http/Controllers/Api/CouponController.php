<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Cart;
use App\Services\CouponService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CouponController extends Controller
{
    public function __construct(
        private readonly CouponService $couponService,
    ) {}

    /**
     * Validate a coupon code against the provided subtotal or the user's cart subtotal.
     */
    public function apply(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:30'],
            'subtotal' => ['nullable', 'integer', 'min:0'],
        ], [
            'code.required' => 'Vui lòng nhập mã ưu đãi.',
        ]);

        $subtotal = array_key_exists('subtotal', $validated) && $validated['subtotal'] !== null
            ? (int) $validated['subtotal']
            : $this->computeUserCartSubtotal($request->user()->id);

        $result = $this->couponService->validateAndCalculate($validated['code'], $subtotal);
        $coupon = $result['coupon'];
        $discountAmount = $result['discount_amount'];

        $discountLabel = $coupon->discount_type === 'percent'
            ? "giảm {$coupon->discount_value}%"
            : 'giảm '.number_format((int) $coupon->discount_value, 0, ',', '.').'₫';

        return response()->json([
            'message' => "Đã áp dụng mã {$coupon->code} ({$discountLabel}).",
            'data' => [
                'id' => $coupon->id,
                'code' => $coupon->code,
                'discount_type' => $coupon->discount_type,
                'discount_value' => (int) $coupon->discount_value,
                'min_order_amount' => (int) $coupon->min_order_amount,
                'discount_amount' => $discountAmount,
            ],
        ]);
    }

    private function computeUserCartSubtotal(int $userId): int
    {
        $cart = Cart::query()
            ->where('user_id', $userId)
            ->with('items.productVariant.product')
            ->first();

        if (! $cart) {
            return 0;
        }

        $subtotal = 0;
        foreach ($cart->items->where('is_selected', true) as $item) {
            $product = $item->productVariant?->product;
            if (! $product) {
                continue;
            }
            $subtotal += $product->sale_price * (int) $item->quantity;
        }

        return $subtotal;
    }
}
