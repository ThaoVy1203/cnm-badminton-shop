<?php

namespace Database\Seeders;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Coupon;
use App\Models\ProductVariant;
use App\Models\User;
use App\Models\UserAddress;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'admin@goodminton.vn'],
            [
                'name' => 'Quản trị viên',
                'username' => 'admin',
                'password' => 'password',
                'role' => 'admin',
                'status' => 'active',
                'email_verified_at' => now(),
            ]
        );

        $customer = User::updateOrCreate(
            ['email' => 'minhtuan@gmail.com'],
            [
                'name' => 'Nguyễn Minh Tuấn',
                'username' => 'minhtuan',
                'phone' => '0905 123 456',
                'dob' => '1998-05-14',
                'gender' => 'male',
                'password' => 'password',
                'role' => 'customer',
                'status' => 'active',
                'email_verified_at' => now(),
            ]
        );

        UserAddress::updateOrCreate(
            [
                'user_id' => $customer->id,
                'address_detail' => '120 Nguyễn Văn Linh, P.Nam Dương, Q.Hải Châu, TP.Đà Nẵng',
            ],
            [
                'recipient_name' => 'Nguyễn Minh Tuấn',
                'phone' => '0905 123 456',
                'is_default' => true,
            ]
        );

        UserAddress::updateOrCreate(
            [
                'user_id' => $customer->id,
                'address_detail' => '48 Cao Thắng, P.Thanh Bình, Q.Hải Châu, TP.Đà Nẵng',
            ],
            [
                'recipient_name' => 'Nguyễn Minh Tuấn',
                'phone' => '0905 123 456',
                'is_default' => false,
            ]
        );

        $this->call(CatalogSeeder::class);

        Coupon::updateOrCreate(
            ['code' => 'GOOD10'],
            [
                'discount_type' => 'percent',
                'discount_value' => 10,
                'min_order_amount' => 0,
                'usage_limit' => null,
                'is_active' => true,
            ]
        );

        $this->call(OrderSeeder::class);

        $cart = Cart::firstOrCreate([
            'user_id' => $customer->id,
        ]);

        $demoCartSkus = [
            'AX77P-XANH-4U' => 1,
            'CZ3-DBH-42' => 1,
        ];

        $cartVariants = ProductVariant::query()
            ->whereIn('sku', array_keys($demoCartSkus))
            ->get()
            ->keyBy('sku');

        foreach ($demoCartSkus as $sku => $quantity) {
            $variant = $cartVariants->get($sku);
            if (! $variant) {
                continue;
            }

            CartItem::updateOrCreate(
                [
                    'cart_id' => $cart->id,
                    'product_variant_id' => $variant->id,
                ],
                [
                    'quantity' => $quantity,
                ]
            );
        }

        $this->call(AdminModulesSeeder::class);
    }
}
