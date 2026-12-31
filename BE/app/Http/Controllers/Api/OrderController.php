<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderTimeline;
use App\Services\CartService;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class OrderController extends Controller
{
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

    public function preview(Request $request, CartService $carts): JsonResponse
    {
        $data = $request->validate([
            'product_variant_id' => 'required|integer|min:1',
            'quantity' => 'required|integer|min:1|max:2147483647',
        ]);

        return response()->json(['data' => $carts->direct($data['product_variant_id'], $data['quantity'])]);
    }

    public function store(Request $request, OrderService $orders): JsonResponse
    {
        if (is_string($request->input('recipient_phone'))) {
            $request->merge(['recipient_phone' => str_replace(' ', '', $request->input('recipient_phone'))]);
        }
        $data = $request->validate([
            'items' => 'missing_with:buy_now|nullable|array|list|min:1|max:100',
            'items.*.product_variant_id' => 'required|integer|min:1|distinct|exists:product_variants,id',
            'items.*.quantity' => 'required|integer|min:1|max:99',
            'recipient_name' => 'required|string|max:255',
            'recipient_phone' => ['required', 'string', 'regex:/^(0|[+]84)[0-9]{9}$/'],
            'recipient_email' => 'required|email|max:255',
            'shipping_address' => 'required|string|max:1000',
            'customer_note' => 'nullable|string|max:1000',
            'coupon_code' => 'missing_with:buy_now|nullable|string|max:30',
            'buy_now' => 'sometimes|required|array:product_variant_id,quantity',
            'buy_now.product_variant_id' => 'required_with:buy_now|integer|min:1',
            'buy_now.quantity' => 'required_with:buy_now|integer|min:1|max:2147483647',
            'payment_method' => 'required|in:cod',
            'cart_version' => 'required_with:buy_now|string|size:64',
        ], [
            'recipient_phone.regex' => 'Vui lòng nhập số điện thoại Việt Nam gồm 10 chữ số hoặc dùng đầu số +84.',
            'recipient_email.email' => 'Địa chỉ email không hợp lệ.',
            'payment_method.in' => 'Hiện chỉ hỗ trợ thanh toán khi nhận hàng.',
        ]);
        $order = $orders->place($request->user(), $data);

        return $this->show($request, (string) $order->id)->setStatusCode(201);
    }

    public function cancel(Request $request, string $idOrCode, OrderService $orders): JsonResponse
    {
        $id = $this->parseOrderId($idOrCode);
        abort_unless($id, 404);
        $data = $request->validate(['reason' => 'nullable|string|max:500', 'cancel_reason' => 'nullable|string|max:500']);
        $orders->cancel($request->user(), $id, $data['reason'] ?? $data['cancel_reason'] ?? 'Khách hàng yêu cầu hủy');

        return $this->show($request, (string) $id);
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
