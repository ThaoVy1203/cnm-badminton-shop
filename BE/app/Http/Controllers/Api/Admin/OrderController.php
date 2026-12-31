<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\EmailTemplate;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderTimeline;
use App\Models\UserNotification;
use App\Services\OrderService;
use App\Support\PaginatesCollection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class OrderController extends Controller
{
    use PaginatesCollection;

    /**
     * List all orders for admin with status counts, search filtering, and pagination.
     */
    public function index(Request $request): JsonResponse
    {
        $allOrders = Order::query()
            ->with($this->orderRelations())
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

        $paginated = $this->paginateCollection($filtered, $request, 12);

        return response()->json([
            'data' => $paginated['items']->map(fn (Order $order): array => $this->formatOrder($order))->all(),
            'meta' => $paginated['meta'],
            'counts' => $counts,
        ]);
    }

    /**
     * Show detailed order information for admin by numeric id or formatted code (GM-0001).
     */
    public function show(string $idOrCode): JsonResponse
    {
        $order = $this->findOrderByIdOrCode($idOrCode);
        if (! $order) {
            return response()->json([
                'message' => 'Không tìm thấy đơn hàng.',
            ], 404);
        }

        return response()->json([
            'data' => $this->formatOrder($order),
        ]);
    }

    /**
     * Update order status, synchronize timeline steps, and restore stock when cancelling.
     */
    public function updateStatus(Request $request, string $idOrCode, OrderService $orders): JsonResponse
    {
        $order = $this->findOrderByIdOrCode($idOrCode);
        if (! $order) {
            return response()->json([
                'message' => 'Không tìm thấy đơn hàng.',
            ], 404);
        }

        $validated = $request->validate([
            'status' => ['required', 'string', Rule::in(['pending', 'confirmed', 'shipping', 'completed', 'cancelled'])],
            'cancel_reason' => ['nullable', 'string', 'max:1000'],
        ], [
            'status.required' => 'Vui lòng chọn trạng thái đơn hàng.',
            'status.in' => 'Trạng thái đơn hàng không hợp lệ.',
        ]);

        $targetStatus = $validated['status'];
        $previousStatus = $order->status;

        $updatedOrder = DB::transaction(function () use ($order, $targetStatus, $validated, $orders): Order {
            $lockedOrder = Order::query()
                ->where('id', $order->id)
                ->lockForUpdate()
                ->with(['items.productVariant.product', 'latestPayment', 'coupon'])
                ->firstOrFail();

            if ($lockedOrder->status === 'cancelled') {
                if ($targetStatus !== 'cancelled') {
                    throw ValidationException::withMessages([
                        'status' => ['Đơn hàng đã hủy không thể chuyển sang trạng thái khác.'],
                    ]);
                }

                $updatedReason = trim((string) ($validated['cancel_reason'] ?? ''));
                if ($updatedReason !== '') {
                    $lockedOrder->update(['cancel_reason' => $updatedReason]);
                }

                return $lockedOrder;
            }

            $now = now();

            if ($targetStatus === 'cancelled' && $lockedOrder->status !== 'cancelled') {
                $orders->releaseStock($lockedOrder);

                $reason = trim((string) ($validated['cancel_reason'] ?? '')) ?: 'Quản trị viên hủy đơn';

                $lockedOrder->update([
                    'status' => 'cancelled',
                    'stock_reserved' => false,
                    'cancel_reason' => $reason,
                    'cancelled_at' => $now,
                ]);

                OrderTimeline::updateOrCreate(
                    ['order_id' => $lockedOrder->id, 'step_key' => 'cancelled'],
                    ['is_done' => true, 'occurred_at' => $now]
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
            }

            $updates = ['status' => $targetStatus];
            if ($targetStatus === 'completed' && ! $lockedOrder->delivered_at) {
                $updates['delivered_at'] = $now;
            }
            $lockedOrder->update($updates);

            $stepOrder = ['placed', 'confirmed', 'shipping', 'delivered'];
            $completedUpTo = match ($targetStatus) {
                'pending' => 0,
                'confirmed' => 1,
                'shipping' => 2,
                'completed' => 3,
                default => 0,
            };

            foreach ($stepOrder as $idx => $stepKey) {
                $shouldBeDone = $idx <= $completedUpTo;
                $existingStep = OrderTimeline::query()
                    ->where('order_id', $lockedOrder->id)
                    ->where('step_key', $stepKey)
                    ->first();

                OrderTimeline::updateOrCreate(
                    ['order_id' => $lockedOrder->id, 'step_key' => $stepKey],
                    [
                        'is_done' => $shouldBeDone,
                        'occurred_at' => $shouldBeDone
                            ? ($existingStep?->occurred_at ?? $now)
                            : null,
                    ]
                );
            }

            return $lockedOrder;
        });

        $updatedOrder->load($this->orderRelations());

        if ($updatedOrder->status !== $previousStatus) {
            $this->notifyCustomerStatusChange($updatedOrder);
        }

        return response()->json([
            'message' => 'Đã cập nhật trạng thái đơn hàng.',
            'data' => $this->formatOrder($updatedOrder),
        ]);
    }

    /**
     * Update carrier, tracking code, and estimated delivery date.
     */
    public function updateShipping(Request $request, string $idOrCode): JsonResponse
    {
        $order = $this->findOrderByIdOrCode($idOrCode);
        if (! $order) {
            return response()->json([
                'message' => 'Không tìm thấy đơn hàng.',
            ], 404);
        }

        $validated = $request->validate([
            'carrier' => ['nullable', 'string', 'max:100'],
            'tracking_code' => ['nullable', 'string', 'max:50'],
            'estimated_delivery_date' => ['nullable', 'date'],
        ]);

        $order->update([
            'carrier' => array_key_exists('carrier', $validated)
                ? (filled($validated['carrier']) ? trim((string) $validated['carrier']) : null)
                : $order->carrier,
            'tracking_code' => array_key_exists('tracking_code', $validated)
                ? (filled($validated['tracking_code']) ? Str::upper(trim((string) $validated['tracking_code'])) : null)
                : $order->tracking_code,
            'estimated_delivery_date' => array_key_exists('estimated_delivery_date', $validated)
                ? ($validated['estimated_delivery_date'] ?: null)
                : $order->estimated_delivery_date,
        ]);

        $order->load($this->orderRelations());

        if (filled($order->tracking_code)) {
            $carrierLabel = $order->carrier ?: 'đơn vị vận chuyển';
            UserNotification::notifyUser(
                $order->user_id,
                'orders',
                "Cập nhật mã vận đơn #{$order->code}",
                "Đơn hàng của bạn đã có mã vận đơn {$order->tracking_code} qua {$carrierLabel}.",
                $order->code,
            );

            EmailTemplate::dispatchIfEnabled(
                'stringing_done',
                $order->recipient_email,
                "[Goodminton] Cập nhật vận đơn #{$order->code}",
                "Xin chào {$order->recipient_name},\n\nĐơn hàng #{$order->code} của bạn đã được bàn giao cho {$carrierLabel} với mã vận đơn: {$order->tracking_code}.\nCảm ơn bạn đã mua sắm tại Goodminton!",
            );
        }

        return response()->json([
            'message' => 'Đã cập nhật thông tin vận chuyển.',
            'data' => $this->formatOrder($order),
        ]);
    }

    /**
     * Update full order customer/recipient/shipping details and notes.
     */
    public function update(Request $request, string $idOrCode): JsonResponse
    {
        $order = $this->findOrderByIdOrCode($idOrCode);
        if (! $order) {
            return response()->json([
                'message' => 'Không tìm thấy đơn hàng.',
            ], 404);
        }

        $validated = $request->validate([
            'recipient_name' => ['required', 'string', 'max:255'],
            'recipient_phone' => ['required', 'string', 'max:20'],
            'recipient_email' => ['required', 'string', 'email', 'max:255'],
            'shipping_address' => ['required', 'string', 'max:1000'],
            'customer_note' => ['nullable', 'string', 'max:1000'],
            'admin_note' => ['nullable', 'string', 'max:1000'],
            'carrier' => ['nullable', 'string', 'max:100'],
            'tracking_code' => ['nullable', 'string', 'max:50'],
            'estimated_delivery_date' => ['nullable', 'date'],
        ], [
            'recipient_name.required' => 'Vui lòng nhập họ tên người nhận.',
            'recipient_phone.required' => 'Vui lòng nhập số điện thoại.',
            'recipient_email.required' => 'Vui lòng nhập email.',
            'shipping_address.required' => 'Vui lòng nhập địa chỉ giao hàng.',
        ]);

        $order->update([
            'recipient_name' => trim($validated['recipient_name']),
            'recipient_phone' => trim($validated['recipient_phone']),
            'recipient_email' => Str::lower(trim($validated['recipient_email'])),
            'shipping_address' => trim($validated['shipping_address']),
            'customer_note' => filled($validated['customer_note'] ?? null) ? trim((string) $validated['customer_note']) : null,
            'admin_note' => filled($validated['admin_note'] ?? null) ? trim((string) $validated['admin_note']) : null,
            'carrier' => filled($validated['carrier'] ?? null) ? trim((string) $validated['carrier']) : $order->carrier,
            'tracking_code' => array_key_exists('tracking_code', $validated)
                ? (filled($validated['tracking_code']) ? Str::upper(trim((string) $validated['tracking_code'])) : null)
                : $order->tracking_code,
            'estimated_delivery_date' => array_key_exists('estimated_delivery_date', $validated)
                ? ($validated['estimated_delivery_date'] ?: null)
                : $order->estimated_delivery_date,
        ]);

        $order->load($this->orderRelations());

        return response()->json([
            'message' => 'Đã cập nhật thông tin đơn hàng.',
            'data' => $this->formatOrder($order),
        ]);
    }

    private function notifyCustomerStatusChange(Order $order): void
    {
        $title = match ($order->status) {
            'confirmed' => "Đơn hàng #{$order->code} đã được xác nhận",
            'shipping' => "Đơn hàng #{$order->code} đang được giao đến bạn",
            'completed' => "Đơn hàng #{$order->code} đã giao thành công",
            'cancelled' => "Đơn hàng #{$order->code} đã bị hủy",
            default => null,
        };

        if (! $title) {
            return;
        }

        $carrierText = $order->carrier ? " qua {$order->carrier}" : '';
        $trackingText = $order->tracking_code ? " (mã vận đơn: {$order->tracking_code})" : '';

        $body = match ($order->status) {
            'confirmed' => 'Cửa hàng đã xác nhận đơn hàng và đang chuẩn bị đóng gói / căng cước theo yêu cầu.',
            'shipping' => "Đơn hàng của bạn đã hoàn tất chuẩn bị và bàn giao vận chuyển{$carrierText}{$trackingText}.",
            'completed' => 'Cảm ơn bạn đã mua sắm tại Goodminton! Hãy để lại đánh giá sản phẩm để chia sẻ trải nghiệm nhé.',
            'cancelled' => 'Lý do hủy: '.($order->cancel_reason ?: 'Quản trị viên hủy đơn'),
            default => '',
        };

        UserNotification::notifyUser($order->user_id, 'orders', $title, $body, $order->code);

        if ($order->status === 'shipping') {
            EmailTemplate::dispatchIfEnabled(
                'stringing_done',
                $order->recipient_email,
                "[Goodminton] Đơn hàng #{$order->code} đang giao đến bạn",
                "Xin chào {$order->recipient_name},\n\n{$body}\n\nCảm ơn bạn đã tin tưởng Goodminton!",
            );
        }
    }

    private function findOrderByIdOrCode(string $idOrCode): ?Order
    {
        $orderId = $this->parseOrderId($idOrCode);
        if ($orderId === null) {
            return null;
        }

        return Order::query()
            ->with($this->orderRelations())
            ->find($orderId);
    }

    /**
     * @return list<mixed>
     */
    private function orderRelations(): array
    {
        return [
            'user',
            'items.productVariant',
            'timelines' => fn ($q) => $q->orderBy('id'),
            'payments' => fn ($q) => $q->orderByDesc('id'),
            'latestPayment',
            'coupon',
        ];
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
