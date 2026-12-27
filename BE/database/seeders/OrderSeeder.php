<?php

namespace Database\Seeders;

use App\Models\Coupon;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderTimeline;
use App\Models\Payment;
use App\Models\ProductVariant;
use App\Models\User;
use Illuminate\Database\Seeder;

class OrderSeeder extends Seeder
{
    /**
     * Seed demo orders, order items, timelines, and payments (no carts).
     */
    public function run(): void
    {
        $customer = User::where('email', 'minhtuan@gmail.com')->first();
        if (! $customer) {
            return;
        }

        $variants = ProductVariant::with(['product.primaryImage', 'color', 'size'])
            ->whereIn('sku', [
                'AX77P-XANH-4U',
                'CZ3-DBH-42',
                'NF800P-XANH-4U',
                'VPT-BAG-DXL',
                'AS30-S2',
                'LN-TEAM-XN-L',
            ])
            ->get()
            ->keyBy('sku');

        $good10 = Coupon::where('code', 'GOOD10')->first();

        $demoOrders = [
            [
                'placed_at' => '2026-12-24 10:15:00',
                'status' => 'pending',
                'carrier' => 'Giao Hàng Nhanh (GHN)',
                'tracking_code' => null,
                'estimated_delivery_date' => '2026-12-26',
                'shipping_address' => '120 Nguyễn Văn Linh, P.Nam Dương, Q.Hải Châu, TP.Đà Nẵng',
                'customer_note' => 'Giao hàng trong giờ hành chính, gọi trước khi giao 15 phút.',
                'admin_note' => 'Kiểm tra đúng size 42 và đóng gói hộp cứng.',
                'cancel_reason' => null,
                'delivered_at' => null,
                'cancelled_at' => null,
                'coupon_id' => null,
                'discount_rate' => 0,
                'payment' => ['method' => 'cod', 'status' => 'pending', 'paid_at' => null],
                'items' => [
                    ['sku' => 'AX77P-XANH-4U', 'quantity' => 1],
                    ['sku' => 'CZ3-DBH-42', 'quantity' => 1],
                ],
                'timelines' => [
                    ['step_key' => 'placed', 'is_done' => true, 'occurred_at' => '2026-12-24 10:15:00'],
                    ['step_key' => 'confirmed', 'is_done' => false, 'occurred_at' => null],
                    ['step_key' => 'shipping', 'is_done' => false, 'occurred_at' => null],
                    ['step_key' => 'delivered', 'is_done' => false, 'occurred_at' => null],
                ],
            ],
            [
                'placed_at' => '2026-12-18 14:40:00',
                'status' => 'shipping',
                'carrier' => 'Giao Hàng Nhanh (GHN)',
                'tracking_code' => 'GHN-884129',
                'estimated_delivery_date' => '2026-12-20',
                'shipping_address' => '120 Nguyễn Văn Linh, P.Nam Dương, Q.Hải Châu, TP.Đà Nẵng',
                'customer_note' => 'Gọi điện trước khi giao giúp mình 15 phút.',
                'admin_note' => 'Đã kiểm tra tem chống giả và đóng gói.',
                'cancel_reason' => null,
                'delivered_at' => null,
                'cancelled_at' => null,
                'coupon_id' => null,
                'discount_rate' => 0,
                'payment' => ['method' => 'stripe', 'status' => 'succeeded', 'paid_at' => '2026-12-18 14:41:12'],
                'items' => [
                    ['sku' => 'NF800P-XANH-4U', 'quantity' => 1],
                ],
                'timelines' => [
                    ['step_key' => 'placed', 'is_done' => true, 'occurred_at' => '2026-12-18 14:40:00'],
                    ['step_key' => 'confirmed', 'is_done' => true, 'occurred_at' => '2026-12-18 16:05:00'],
                    ['step_key' => 'shipping', 'is_done' => true, 'occurred_at' => '2026-12-19 08:30:00'],
                    ['step_key' => 'delivered', 'is_done' => false, 'occurred_at' => null],
                ],
            ],
            [
                'placed_at' => '2026-11-29 09:05:00',
                'status' => 'completed',
                'carrier' => 'Giao Hàng Nhanh (GHN)',
                'tracking_code' => 'GHN-771024',
                'estimated_delivery_date' => '2026-12-01',
                'shipping_address' => '48 Cao Thắng, P.Thanh Bình, Q.Hải Châu, TP.Đà Nẵng',
                'customer_note' => 'Đóng gói kỹ ống cầu lông giúp mình.',
                'admin_note' => 'Khách đã nhận hàng đầy đủ.',
                'cancel_reason' => null,
                'delivered_at' => '2026-12-01 15:10:00',
                'cancelled_at' => null,
                'coupon_id' => $good10?->id,
                'discount_rate' => $good10 ? 0.1 : 0,
                'payment' => ['method' => 'stripe', 'status' => 'succeeded', 'paid_at' => '2026-11-29 09:06:30'],
                'items' => [
                    ['sku' => 'VPT-BAG-DXL', 'quantity' => 1],
                    ['sku' => 'AS30-S2', 'quantity' => 2],
                ],
                'timelines' => [
                    ['step_key' => 'placed', 'is_done' => true, 'occurred_at' => '2026-11-29 09:05:00'],
                    ['step_key' => 'confirmed', 'is_done' => true, 'occurred_at' => '2026-11-29 11:20:00'],
                    ['step_key' => 'shipping', 'is_done' => true, 'occurred_at' => '2026-11-30 08:30:00'],
                    ['step_key' => 'delivered', 'is_done' => true, 'occurred_at' => '2026-12-01 15:10:00'],
                ],
            ],
            [
                'placed_at' => '2026-11-10 19:20:00',
                'status' => 'cancelled',
                'carrier' => 'Giao Hàng Nhanh (GHN)',
                'tracking_code' => null,
                'estimated_delivery_date' => null,
                'shipping_address' => '120 Nguyễn Văn Linh, P.Nam Dương, Q.Hải Châu, TP.Đà Nẵng',
                'customer_note' => 'Thay đổi kích cỡ sản phẩm.',
                'admin_note' => null,
                'cancel_reason' => 'Thay đổi kích cỡ sản phẩm.',
                'delivered_at' => null,
                'cancelled_at' => '2026-11-10 20:05:00',
                'coupon_id' => null,
                'discount_rate' => 0,
                'payment' => ['method' => 'cod', 'status' => 'cancelled', 'paid_at' => null],
                'items' => [
                    ['sku' => 'LN-TEAM-XN-L', 'quantity' => 1],
                ],
                'timelines' => [
                    ['step_key' => 'placed', 'is_done' => true, 'occurred_at' => '2026-11-10 19:20:00'],
                    ['step_key' => 'cancelled', 'is_done' => false, 'occurred_at' => '2026-11-10 20:05:00'],
                ],
            ],
        ];

        foreach ($demoOrders as $data) {
            $subtotal = 0;
            $preparedItems = [];

            foreach ($data['items'] as $itemData) {
                $variant = $variants->get($itemData['sku']);
                if (! $variant || ! $variant->product) {
                    continue;
                }

                $unitPrice = $variant->product->sale_price;
                $quantity = $itemData['quantity'];
                $lineTotal = $unitPrice * $quantity;
                $subtotal += $lineTotal;

                $summaryParts = array_filter([
                    $variant->color?->name,
                    $variant->size?->value,
                ]);

                $preparedItems[] = [
                    'product_variant_id' => $variant->id,
                    'product_name' => $variant->product->name,
                    'product_image' => $variant->product->primaryImage?->image_url,
                    'variant_summary' => implode(' · ', $summaryParts) ?: null,
                    'unit_price' => $unitPrice,
                    'quantity' => $quantity,
                    'line_total' => $lineTotal,
                ];
            }

            if (empty($preparedItems)) {
                continue;
            }

            $shippingFee = $subtotal >= 1000000 ? 0 : 30000;
            $discountAmount = (int) round($subtotal * $data['discount_rate']);
            $totalAmount = max(0, $subtotal + $shippingFee - $discountAmount);

            $order = Order::updateOrCreate(
                [
                    'user_id' => $customer->id,
                    'placed_at' => $data['placed_at'],
                ],
                [
                    'coupon_id' => $data['coupon_id'],
                    'recipient_name' => $customer->name,
                    'recipient_phone' => $customer->phone ?? '0905 123 456',
                    'recipient_email' => $customer->email,
                    'shipping_address' => $data['shipping_address'],
                    'subtotal' => $subtotal,
                    'shipping_fee' => $shippingFee,
                    'discount_amount' => $discountAmount,
                    'total_amount' => $totalAmount,
                    'status' => $data['status'],
                    'carrier' => $data['carrier'],
                    'tracking_code' => $data['tracking_code'],
                    'estimated_delivery_date' => $data['estimated_delivery_date'],
                    'customer_note' => $data['customer_note'],
                    'admin_note' => $data['admin_note'],
                    'cancel_reason' => $data['cancel_reason'],
                    'delivered_at' => $data['delivered_at'],
                    'cancelled_at' => $data['cancelled_at'],
                ]
            );

            foreach ($preparedItems as $item) {
                OrderItem::updateOrCreate(
                    [
                        'order_id' => $order->id,
                        'product_variant_id' => $item['product_variant_id'],
                    ],
                    $item
                );
            }

            foreach ($data['timelines'] as $step) {
                OrderTimeline::updateOrCreate(
                    [
                        'order_id' => $order->id,
                        'step_key' => $step['step_key'],
                    ],
                    [
                        'is_done' => $step['is_done'],
                        'occurred_at' => $step['occurred_at'],
                    ]
                );
            }

            Payment::updateOrCreate(
                [
                    'order_id' => $order->id,
                    'method' => $data['payment']['method'],
                ],
                [
                    'status' => $data['payment']['status'],
                    'amount' => $totalAmount,
                    'paid_at' => $data['payment']['paid_at'],
                ]
            );
        }
    }
}
