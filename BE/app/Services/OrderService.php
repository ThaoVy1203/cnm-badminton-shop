<?php

namespace App\Services;

use App\Models\AdminNotification;
use App\Models\CartItem;
use App\Models\Coupon;
use App\Models\EmailTemplate;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use App\Models\UserNotification;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OrderService
{
    public function __construct(private CartService $carts) {}

    public function place(User $user, array $data): Order
    {
        $order = DB::transaction(function () use ($user, $data) {
            $cart = match (true) {
                isset($data['buy_now']) => $this->carts->direct($data['buy_now']['product_variant_id'], $data['buy_now']['quantity'], true),
                isset($data['items']) => $this->carts->explicitItems($data['items'], $data['coupon_code'] ?? null),
                default => $this->carts->summary($user, $data['coupon_code'] ?? null, true),
            };
            $summary = $cart['summary'];
            if (! $cart['items'] || $summary['total'] <= 0) {
                throw ValidationException::withMessages(['items' => 'Vui lòng chọn sản phẩm có giá trị thanh toán lớn hơn 0.']);
            }
            abort_if(isset($data['cart_version']) && $cart['version'] !== $data['cart_version'], 409, 'Giỏ hàng hoặc giá đã thay đổi. Vui lòng kiểm tra lại giỏ hàng.');
            $order = $user->orders()->create([
                'recipient_name' => $data['recipient_name'],
                'recipient_phone' => $data['recipient_phone'],
                'recipient_email' => $data['recipient_email'],
                'shipping_address' => $data['shipping_address'],
                'customer_note' => $data['customer_note'] ?? null,
                'subtotal' => $summary['subtotal'],
                'shipping_fee' => $summary['shipping_fee'],
                'discount_amount' => $summary['discount'],
                'total_amount' => $summary['total'],
                'coupon_id' => $cart['coupon_id'],
                'placed_at' => now(),
                'stock_reserved' => true,
                'status' => 'pending',
            ]);

            foreach ($cart['items'] as $item) {
                $order->items()->create([
                    'product_variant_id' => $item['product_variant_id'],
                    'product_name' => $item['name'],
                    'product_image' => $item['image_url'],
                    'variant_summary' => $item['variant_label'],
                    'quantity' => $item['quantity'],
                    'unit_price' => $item['unit_price'],
                    'line_total' => $item['line_total'],
                ]);
                Product::whereKey($item['product_id'])->increment('sold_count', $item['quantity']);
                $updated = ProductVariant::whereKey($item['product_variant_id'])
                    ->where('stock_quantity', '>=', $item['quantity'])
                    ->decrement('stock_quantity', $item['quantity']);
                if ($updated !== 1) {
                    throw ValidationException::withMessages(['items' => 'Số lượng tồn kho không còn đủ.']);
                }
            }
            if ($cart['coupon_id']) {
                Coupon::whereKey($cart['coupon_id'])->increment('used_count');
            }
            foreach (['placed', 'confirmed', 'shipping', 'delivered'] as $step) {
                $order->timelines()->create([
                    'step_key' => $step, 'is_done' => $step === 'placed',
                    'occurred_at' => $step === 'placed' ? $order->placed_at : null,
                ]);
            }
            $order->payments()->create(['method' => 'cod', 'status' => 'pending', 'amount' => $order->total_amount]);
            if ($cart['id'] !== null) {
                CartItem::where('cart_id', $cart['id'])->whereKey(array_column($cart['items'], 'id'))->delete();
            }

            AdminNotification::notify(
                'order_new',
                "Đơn hàng mới #{$order->code}",
                "{$order->recipient_name} vừa đặt đơn trị giá ".number_format((int) $order->total_amount, 0, ',', '.').'₫.',
                'orders',
                $order->code,
            );

            UserNotification::notifyUser(
                $order->user_id,
                'orders',
                "Đặt hàng thành công #{$order->code}",
                'Đơn hàng trị giá '.number_format((int) $order->total_amount, 0, ',', '.').'₫ đã được ghi nhận và đang chờ cửa hàng xác nhận.',
                $order->code,
            );

            return $order;
        }, 3);

        EmailTemplate::dispatchIfEnabled(
            'order_confirm',
            $order->recipient_email,
            "[Goodminton] Xác nhận đơn hàng #{$order->code}",
            "Xin chào {$order->recipient_name},\n\nCảm ơn bạn đã đặt hàng tại Goodminton.\nMã đơn hàng: #{$order->code}\nTổng thanh toán: ".number_format((int) $order->total_amount, 0, ',', '.')."₫\nĐịa chỉ giao hàng: {$order->shipping_address}\n\nChúng tôi sẽ sớm liên hệ xác nhận và chuẩn bị đơn hàng cho bạn.",
        );

        return $order;
    }

    /** Call within the transaction holding the order lock. */
    public function releaseStock(Order $order): void
    {
        if ($order->stock_reserved) {
            foreach ($order->items()->with('productVariant')->orderBy('product_variant_id')->get() as $item) {
                if ($item->product_variant_id) {
                    Product::whereKey($item->productVariant?->product_id)->where('sold_count', '>=', $item->quantity)->decrement('sold_count', $item->quantity);
                    ProductVariant::whereKey($item->product_variant_id)->increment('stock_quantity', $item->quantity);
                }
            }
            if ($order->coupon_id) {
                Coupon::whereKey($order->coupon_id)->where('used_count', '>', 0)->decrement('used_count');
            }
        }
    }

    public function cancel(User $user, int $id, string $reason): void
    {
        DB::transaction(function () use ($user, $id, $reason) {
            $order = $user->orders()->lockForUpdate()->findOrFail($id);
            $payments = $order->payments()->lockForUpdate()->get();
            abort_if($order->status !== 'pending' || $payments->contains('status', 'succeeded')
                || $payments->contains('method', 'stripe'), 409, 'Đơn này không thể tự hủy. Vui lòng liên hệ cửa hàng.');

            $this->releaseStock($order);
            $order->update([
                'status' => 'cancelled', 'cancelled_at' => now(),
                'cancel_reason' => $reason, 'stock_reserved' => false,
            ]);
            $order->payments()->where('status', 'pending')->update(['status' => 'cancelled']);
            $order->timelines()->where('is_done', false)->delete();
            $order->timelines()->create(['step_key' => 'cancelled', 'is_done' => true, 'occurred_at' => $order->cancelled_at]);

            AdminNotification::notify(
                'order_cancelled',
                "Khách hủy đơn #{$order->code}",
                "{$order->recipient_name} đã hủy đơn với lý do: {$reason}",
                'orders',
                $order->code,
            );
        }, 3);
    }
}
