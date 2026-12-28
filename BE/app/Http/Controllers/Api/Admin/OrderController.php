<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderTimeline;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class OrderController extends Controller
{
    /**
     * List all orders for admin with status counts and search filtering.
     */
    public function index(Request $request): JsonResponse
    {
        $allOrders = Order::query()
            ->with([
                'user',
                'items.productVariant',
                'timelines' => fn ($q) => $q->orderBy('id'),
                'latestPayment',
                'coupon',
            ])
            ->orderByDesc('placed_at')
            ->orderByDesc('id')
            ->get();

        $counts = [
            'all' => $allOrders->count(),
            'pending' => 0,
            'confirmed' => 0,
            'shipping' => 0,
            'completed' => 0,
            'cancelled' => 0,
        ];

        foreach ($allOrders as $order) {
            if (array_key_exists($order->status, $counts)) {
                $counts[$order->status]++;
            }
        }

        $status = Str::lower(trim((string) $request->query('status', 'all')));
        $search = Str::lower(trim((string) $request->query('search', '')));

        $filtered = $allOrders->filter(function (Order $order) use ($status, $search): bool {
            if ($status !== '' && $status !== 'all' && $order->status !== $status) {
                return false;
            }

            if ($search !== '') {
                $matchesMeta = str_contains(Str::lower((string) $order->code), $search)
                    || str_contains(Str::lower($order->recipient_name), $search)
                    || str_contains(Str::lower($order->recipient_phone), $search)
                    || str_contains(Str::lower($order->recipient_email), $search);

                $matchesItem = $order->items->contains(
                    fn (OrderItem $item): bool => str_contains(Str::lower($item->product_name), $search)
                );

                return $matchesMeta || $matchesItem;
            }

            return true;
        });

        return response()->json([
            'data' => $filtered->values()->map(fn (Order $order): array => $this->formatOrder($order))->all(),
            'counts' => $counts,
        ]);
    }

    /**
     * Show detailed order information for admin by numeric id or formatted code (GM-0001).
     */
    public function show(string $idOrCode): JsonResponse
    {
        $orderId = $this->parseOrderId($idOrCode);
        if ($orderId === null) {
            return response()->json([
                'message' => 'Không tìm thấy đơn hàng.',
            ], 404);
        }

        $order = Order::query()
            ->with([
                'user',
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

        return response()->json([
            'data' => $this->formatOrder($order),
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
     * Format order payload for admin management views.
     *
     * @return array<string, mixed>
     */
    private function formatOrder(Order $order): array
    {
        $payment = $order->latestPayment;
        $firstItem = $order->items->first();
        $extraCount = max(0, $order->items->count() - 1);

        return [
            'id' => $order->id,
            'code' => $order->code,
            'status' => $order->status,
            'user' => $order->user ? [
                'id' => $order->user->id,
                'code' => $order->user->code,
                'name' => $order->user->name,
                'email' => $order->user->email,
            ] : null,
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
            'admin_note' => $order->admin_note,
            'cancel_reason' => $order->cancel_reason,
            'placed_at' => $order->placed_at?->toIso8601String(),
            'delivered_at' => $order->delivered_at?->toIso8601String(),
            'cancelled_at' => $order->cancelled_at?->toIso8601String(),
            'primary_product_summary' => $firstItem
                ? ($extraCount > 0 ? "{$firstItem->product_name} (+{$extraCount} món)" : $firstItem->product_name)
                : '—',
            'primary_image' => $firstItem?->product_image,
            'coupon' => $order->coupon ? [
                'id' => $order->coupon->id,
                'code' => $order->coupon->code,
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
