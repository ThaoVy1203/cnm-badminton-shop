<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Cart;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderTimeline;
use App\Models\Payment;
use App\Models\ProductVariant;
use App\Services\CouponService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class OrderController extends Controller
{
    private const FREE_SHIPPING_THRESHOLD = 1000000;

    private const DEFAULT_SHIPPING_FEE = 30000;

    public function __construct(
        private readonly CouponService $couponService,
    ) {}

    /**
     * List orders belonging to the authenticated customer.
     */
    public function index(Request $request): JsonResponse
    {
        $userId = $request->user()->id;

        $allUserOrders = Order::query()
            ->where('user_id', $userId)
            ->with([
                'items.productVariant',
                'timelines' => fn ($q) => $q->orderBy('id'),
                'latestPayment',
                'coupon',
            ])
            ->orderByDesc('placed_at')
            ->orderByDesc('id')
            ->get();

        $counts = [
            'all' => $allUserOrders->count(),
            'pending' => 0,
            'confirmed' => 0,
            'shipping' => 0,
            'completed' => 0,
            'cancelled' => 0,
        ];

        foreach ($allUserOrders as $order) {
            if (array_key_exists($order->status, $counts)) {
                $counts[$order->status]++;
            }
        }

        $status = Str::lower(trim((string) $request->query('status', 'all')));
        $search = Str::lower(trim((string) $request->query('search', '')));

        $filtered = $allUserOrders->filter(function (Order $order) use ($status, $search): bool {
            if ($status !== '' && $status !== 'all' && $order->status !== $status) {
                return false;
            }

            if ($search !== '') {
                $matchesCode = str_contains(Str::lower((string) $order->code), $search)
                    || str_contains((string) $order->id, $search);
                $matchesItem = $order->items->contains(
                    fn (OrderItem $item): bool => str_contains(Str::lower($item->product_name), $search)
                );

                return $matchesCode || $matchesItem;
            }

            return true;
        });

        return response()->json([
            'data' => $filtered->values()->map(fn (Order $order): array => $this->formatOrder($order))->all(),
            'counts' => $counts,
        ]);
    }

    /**
     * Show detailed order information for the authenticated customer.
     */
    public function show(Request $request, string $idOrCode): JsonResponse
    {
        $orderId = $this->parseOrderId($idOrCode);
        if ($orderId === null) {
            return response()->json([
                'message' => 'Không tìm thấy đơn hàng.',
            ], 404);
        }

        $order = Order::query()
            ->with([
                'items.productVariant',
                'timelines' => fn ($q) => $q->orderBy('id'),
                'payments' => fn ($q) => $q->orderByDesc('id'),
                'latestPayment',
                'coupon',
            ])
            ->find($orderId);

        if (! $order) {
            return response()->json([
                'message' => 'Không tìm thấy đơn hàng.',
            ], 404);
        }

        if ($order->user_id !== $request->user()->id) {
            return response()->json([
                'message' => 'Bạn không có quyền xem đơn hàng này.',
            ], 403);
        }

        return response()->json([
            'data' => $this->formatOrder($order),
        ]);
    }

    /**
     * Create a new order inside a transaction from the user's cart or explicit items.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'recipient_name' => ['required', 'string', 'max:255'],
            'recipient_phone' => ['required', 'string', 'max:20'],
            'recipient_email' => ['required', 'string', 'email', 'max:255'],
            'shipping_address' => ['required', 'string', 'max:1000'],
            'payment_method' => ['required', 'string', Rule::in(['cod', 'stripe'])],
            'coupon_code' => ['nullable', 'string', 'max:30'],
            'customer_note' => ['nullable', 'string', 'max:1000'],
            'items' => ['nullable', 'array', 'min:1'],
            'items.*.product_variant_id' => ['required_with:items', 'integer', 'exists:product_variants,id'],
            'items.*.quantity' => ['required_with:items', 'integer', 'min:1', 'max:99'],
        ], [
            'recipient_name.required' => 'Vui lòng nhập họ tên người nhận.',
            'recipient_phone.required' => 'Vui lòng nhập số điện thoại người nhận.',
            'recipient_email.required' => 'Vui lòng nhập email người nhận.',
            'recipient_email.email' => 'Email người nhận không hợp lệ.',
            'shipping_address.required' => 'Vui lòng nhập địa chỉ giao hàng.',
            'payment_method.required' => 'Vui lòng chọn phương thức thanh toán.',
            'payment_method.in' => 'Phương thức thanh toán không hợp lệ.',
        ]);

        $user = $request->user();

        $order = DB::transaction(function () use ($user, $validated): Order {
            $explicitItems = $validated['items'] ?? null;
            $usingCart = empty($explicitItems);
            $cart = null;
            $requestedLines = [];

            if ($usingCart) {
                $cart = Cart::query()
                    ->where('user_id', $user->id)
                    ->with('items')
                    ->first();

                if (! $cart || $cart->items->isEmpty()) {
                    throw ValidationException::withMessages([
                        'items' => ['Giỏ hàng của bạn đang trống.'],
                    ]);
                }

                foreach ($cart->items as $cartItem) {
                    $vid = (int) $cartItem->product_variant_id;
                    $requestedLines[$vid] = ($requestedLines[$vid] ?? 0) + (int) $cartItem->quantity;
                }
            } else {
                foreach ($explicitItems as $item) {
                    $vid = (int) $item['product_variant_id'];
                    $requestedLines[$vid] = ($requestedLines[$vid] ?? 0) + (int) $item['quantity'];
                }
            }

            $variants = ProductVariant::query()
                ->whereIn('id', array_keys($requestedLines))
                ->lockForUpdate()
                ->with(['product.primaryImage', 'color', 'size'])
                ->get()
                ->keyBy('id');

            $subtotal = 0;
            $preparedItems = [];

            foreach ($requestedLines as $variantId => $quantity) {
                /** @var ProductVariant|null $variant */
                $variant = $variants->get($variantId);
                $product = $variant?->product;

                if (! $variant || ! $variant->is_active || ! $product || ! $product->is_active) {
                    throw ValidationException::withMessages([
                        'items' => ['Một hoặc nhiều sản phẩm trong giỏ hiện không còn mở bán.'],
                    ]);
                }

                if ((int) $variant->stock_quantity < $quantity) {
                    throw ValidationException::withMessages([
                        'items' => ["Sản phẩm \"{$product->name}\" chỉ còn {$variant->stock_quantity} sản phẩm trong kho."],
                    ]);
                }

                $unitPrice = $product->sale_price;
                $lineTotal = $unitPrice * $quantity;
                $subtotal += $lineTotal;

                $summaryParts = array_filter([
                    $variant->color?->name,
                    $variant->size?->value,
                ]);

                $preparedItems[] = [
                    'product_variant_id' => $variant->id,
                    'product_name' => $product->name,
                    'product_image' => $product->primaryImage?->image_url,
                    'variant_summary' => $summaryParts !== [] ? implode(' · ', $summaryParts) : 'Tiêu chuẩn',
                    'unit_price' => $unitPrice,
                    'quantity' => $quantity,
                    'line_total' => $lineTotal,
                ];

                $variant->decrement('stock_quantity', $quantity);
                $product->increment('sold_count', $quantity);
            }

            $shippingFee = ($subtotal === 0 || $subtotal >= self::FREE_SHIPPING_THRESHOLD)
                ? 0
                : self::DEFAULT_SHIPPING_FEE;

            $couponId = null;
            $discountAmount = 0;
            $rawCouponCode = trim((string) ($validated['coupon_code'] ?? ''));

            if ($rawCouponCode !== '') {
                $couponResult = $this->couponService->validateAndCalculate($rawCouponCode, $subtotal, true);
                /** @var Coupon $coupon */
                $coupon = $couponResult['coupon'];
                $couponId = $coupon->id;
                $discountAmount = $couponResult['discount_amount'];
                $coupon->increment('used_count');
            }

            $totalAmount = max(0, $subtotal + $shippingFee - $discountAmount);
            $now = now();

            $order = Order::create([
                'user_id' => $user->id,
                'coupon_id' => $couponId,
                'recipient_name' => trim($validated['recipient_name']),
                'recipient_phone' => trim($validated['recipient_phone']),
                'recipient_email' => Str::lower(trim($validated['recipient_email'])),
                'shipping_address' => trim($validated['shipping_address']),
                'subtotal' => $subtotal,
                'shipping_fee' => $shippingFee,
                'discount_amount' => $discountAmount,
                'total_amount' => $totalAmount,
                'status' => 'pending',
                'carrier' => 'Giao Hàng Nhanh (GHN)',
                'estimated_delivery_date' => $now->copy()->addDays(3)->toDateString(),
                'customer_note' => filled($validated['customer_note'] ?? null)
                    ? trim((string) $validated['customer_note'])
                    : null,
                'placed_at' => $now,
            ]);

            foreach ($preparedItems as $itemData) {
                $order->items()->create($itemData);
            }

            $timelineSteps = [
                ['step_key' => 'placed', 'is_done' => true, 'occurred_at' => $now],
                ['step_key' => 'confirmed', 'is_done' => false, 'occurred_at' => null],
                ['step_key' => 'shipping', 'is_done' => false, 'occurred_at' => null],
                ['step_key' => 'delivered', 'is_done' => false, 'occurred_at' => null],
            ];
            foreach ($timelineSteps as $step) {
                $order->timelines()->create($step);
            }

            if ($totalAmount > 0) {
                $paymentMethod = $validated['payment_method'];
                Payment::create([
                    'order_id' => $order->id,
                    'method' => $paymentMethod,
                    'status' => $paymentMethod === 'stripe' ? 'succeeded' : 'pending',
                    'amount' => $totalAmount,
                    'paid_at' => $paymentMethod === 'stripe' ? $now : null,
                ]);
            }

            if ($usingCart && $cart) {
                $cart->items()->delete();
            }

            return $order;
        });

        $order->load([
            'items.productVariant',
            'timelines' => fn ($q) => $q->orderBy('id'),
            'latestPayment',
            'coupon',
        ]);

        return response()->json([
            'message' => 'Đặt hàng thành công.',
            'data' => $this->formatOrder($order),
        ], 201);
    }

    /**
     * Cancel a pending order and restore reserved variant stock.
     */
    public function cancel(Request $request, string $idOrCode): JsonResponse
    {
        $orderId = $this->parseOrderId($idOrCode);
        if ($orderId === null) {
            return response()->json([
                'message' => 'Không tìm thấy đơn hàng.',
            ], 404);
        }

        $order = Order::query()->find($orderId);
        if (! $order) {
            return response()->json([
                'message' => 'Không tìm thấy đơn hàng.',
            ], 404);
        }

        if ($order->user_id !== $request->user()->id) {
            return response()->json([
                'message' => 'Bạn không có quyền hủy đơn hàng này.',
            ], 403);
        }

        $validated = $request->validate([
            'cancel_reason' => ['nullable', 'string', 'max:1000'],
        ]);

        $cancelledOrder = DB::transaction(function () use ($orderId, $validated): Order {
            $lockedOrder = Order::query()
                ->where('id', $orderId)
                ->lockForUpdate()
                ->with(['items.productVariant.product', 'latestPayment', 'coupon'])
                ->firstOrFail();

            if ($lockedOrder->status !== 'pending') {
                throw ValidationException::withMessages([
                    'status' => ['Chỉ có thể hủy đơn hàng đang ở trạng thái chờ xác nhận.'],
                ]);
            }

            foreach ($lockedOrder->items as $item) {
                $variant = $item->productVariant;
                if ($variant) {
                    $variant->increment('stock_quantity', (int) $item->quantity);
                    if ($variant->product) {
                        $nextSold = max(0, (int) $variant->product->sold_count - (int) $item->quantity);
                        $variant->product->update(['sold_count' => $nextSold]);
                    }
                }
            }

            if ($lockedOrder->coupon) {
                $nextUsed = max(0, (int) $lockedOrder->coupon->used_count - 1);
                $lockedOrder->coupon->update(['used_count' => $nextUsed]);
            }

            $now = now();
            $reason = trim((string) ($validated['cancel_reason'] ?? '')) ?: 'Khách hàng hủy đơn';

            $lockedOrder->update([
                'status' => 'cancelled',
                'cancel_reason' => $reason,
                'cancelled_at' => $now,
            ]);

            OrderTimeline::updateOrCreate(
                [
                    'order_id' => $lockedOrder->id,
                    'step_key' => 'cancelled',
                ],
                [
                    'is_done' => true,
                    'occurred_at' => $now,
                ]
            );

            $payment = $lockedOrder->latestPayment;
            if ($payment) {
                if ($payment->status === 'pending') {
                    $payment->update(['status' => 'cancelled']);
                } elseif ($payment->status === 'succeeded') {
                    $payment->update(['status' => 'refunded']);
                }
            }

            return $lockedOrder;
        });

        $cancelledOrder->load([
            'items.productVariant',
            'timelines' => fn ($q) => $q->orderBy('id'),
            'latestPayment',
            'coupon',
        ]);

        return response()->json([
            'message' => 'Đã hủy đơn hàng.',
            'data' => $this->formatOrder($cancelledOrder),
        ]);
    }

    private function parseOrderId(string $idOrCode): ?int
    {
        $clean = trim($idOrCode);
        if (preg_match('/^#?(?:GM-)?(\d+)$/i', $clean, $matches) !== 1) {
            return null;
        }

        $id = (int) $matches[1];

        return $id > 0 ? $id : null;
    }

    /**
     * Format order payload for customer list and detail pages.
     *
     * @return array<string, mixed>
     */
    private function formatOrder(Order $order): array
    {
        $payment = $order->latestPayment;

        return [
            'id' => $order->id,
            'code' => $order->code,
            'status' => $order->status,
            'recipient_name' => $order->recipient_name,
            'recipient_phone' => $order->recipient_phone,
            'recipient_email' => $order->recipient_email,
            'shipping_address' => $order->shipping_address,
            'subtotal' => (int) $order->subtotal,
            'shipping_fee' => (int) $order->shipping_fee,
            'discount_amount' => (int) $order->discount_amount,
            'total_amount' => (int) $order->total_amount,
            'carrier' => $order->carrier,
            'tracking_code' => $order->tracking_code,
            'estimated_delivery_date' => $order->estimated_delivery_date?->format('Y-m-d'),
            'customer_note' => $order->customer_note,
            'cancel_reason' => $order->cancel_reason,
            'placed_at' => $order->placed_at?->toIso8601String(),
            'delivered_at' => $order->delivered_at?->toIso8601String(),
            'cancelled_at' => $order->cancelled_at?->toIso8601String(),
            'coupon' => $order->coupon ? [
                'id' => $order->coupon->id,
                'code' => $order->coupon->code,
                'discount_type' => $order->coupon->discount_type,
                'discount_value' => (int) $order->coupon->discount_value,
            ] : null,
            'payment' => $payment ? [
                'id' => $payment->id,
                'method' => $payment->method,
                'status' => $payment->status,
                'amount' => (int) $payment->amount,
                'paid_at' => $payment->paid_at?->toIso8601String(),
            ] : null,
            'items' => $order->items->map(fn (OrderItem $item): array => [
                'id' => $item->id,
                'product_variant_id' => $item->product_variant_id,
                'product_id' => $item->productVariant?->product_id,
                'product_name' => $item->product_name,
                'product_image' => $item->product_image,
                'variant_summary' => $item->variant_summary,
                'unit_price' => (int) $item->unit_price,
                'quantity' => (int) $item->quantity,
                'line_total' => (int) $item->line_total,
            ])->values()->all(),
            'timelines' => $order->timelines->map(fn (OrderTimeline $step): array => [
                'id' => $step->id,
                'step_key' => $step->step_key,
                'is_done' => (bool) $step->is_done,
                'occurred_at' => $step->occurred_at?->toIso8601String(),
            ])->values()->all(),
        ];
    }
}
