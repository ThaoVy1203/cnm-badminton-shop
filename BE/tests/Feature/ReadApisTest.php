<?php

namespace Tests\Feature;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Product;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ReadApisTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_database_seeder_cart_is_idempotent(): void
    {
        $this->seed(DatabaseSeeder::class);

        $this->assertSame(1, Cart::query()->count());
        $this->assertSame(2, CartItem::query()->count());
    }

    public function test_public_catalog_endpoints_return_seeded_data_and_support_filters(): void
    {
        $this->getJson('/api/categories')
            ->assertOk()
            ->assertJsonCount(5, 'data')
            ->assertJsonPath('data.0.slug', 'vot-cau-long');

        $this->getJson('/api/brands')
            ->assertOk()
            ->assertJsonCount(3, 'data');

        $this->getJson('/api/products')
            ->assertOk()
            ->assertJsonCount(8, 'data')
            ->assertJsonPath('meta.total', 8);

        $this->getJson('/api/products?category=vot-cau-long&brand=yonex&sale_only=1')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Vợt cầu lông Yonex Astrox 77 Pro');

        $firstProduct = Product::query()->orderBy('id')->firstOrFail();

        $this->getJson("/api/products/{$firstProduct->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $firstProduct->id)
            ->assertJsonStructure([
                'data' => [
                    'id',
                    'slug',
                    'name',
                    'price',
                    'images',
                    'variants',
                    'specs',
                    'highlights',
                    'related_products',
                ],
            ]);

        $this->getJson("/api/products/{$firstProduct->slug}")
            ->assertOk()
            ->assertJsonPath('data.id', $firstProduct->id);

        $this->getJson('/api/products/khong-ton-tai')
            ->assertStatus(404);
    }

    public function test_customer_get_endpoints_require_authentication(): void
    {
        $this->getJson('/api/cart')->assertStatus(401);
        $this->getJson('/api/orders')->assertStatus(401);
        $this->getJson('/api/orders/1')->assertStatus(401);
        $this->getJson('/api/addresses')->assertStatus(401);
    }

    public function test_customer_can_fetch_cart_orders_order_detail_and_addresses(): void
    {
        $customer = User::query()->where('email', 'minhtuan@gmail.com')->firstOrFail();
        Sanctum::actingAs($customer);

        $this->getJson('/api/cart')
            ->assertOk()
            ->assertJsonCount(2, 'data.items')
            ->assertJsonPath('data.summary.total_qty', 2);

        $this->getJson('/api/addresses')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.is_default', true);

        $ordersResponse = $this->getJson('/api/orders')
            ->assertOk()
            ->assertJsonCount(4, 'data')
            ->assertJsonPath('counts.all', 4);

        $firstOrderCode = $ordersResponse->json('data.0.code');

        $this->getJson("/api/orders/{$firstOrderCode}")
            ->assertOk()
            ->assertJsonPath('data.code', $firstOrderCode)
            ->assertJsonStructure([
                'data' => ['id', 'code', 'status', 'items', 'timelines', 'payment'],
            ]);
    }

    public function test_customer_cannot_view_another_customers_order(): void
    {
        $otherUser = User::create([
            'name' => 'Khách Khác',
            'username' => 'other_customer',
            'email' => 'other@gmail.com',
            'password' => 'password',
            'role' => 'customer',
            'status' => 'active',
        ]);

        $order = Order::query()->firstOrFail();
        Sanctum::actingAs($otherUser);

        $this->getJson("/api/orders/{$order->code}")
            ->assertStatus(403);
    }

    public function test_admin_get_endpoints_enforce_admin_authorization(): void
    {
        $customer = User::query()->where('email', 'minhtuan@gmail.com')->firstOrFail();

        $this->getJson('/api/admin/dashboard')->assertStatus(401);

        Sanctum::actingAs($customer);
        $this->getJson('/api/admin/dashboard')->assertStatus(403);
        $this->getJson('/api/admin/products')->assertStatus(403);
        $this->getJson('/api/admin/orders')->assertStatus(403);
    }

    public function test_admin_can_fetch_all_management_get_endpoints(): void
    {
        $admin = User::query()->where('email', 'admin@goodminton.vn')->firstOrFail();
        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/dashboard')
            ->assertOk()
            ->assertJsonPath('data.kpi.total_products', 8)
            ->assertJsonPath('data.kpi.total_customers', 1)
            ->assertJsonPath('data.kpi.total_orders', 4)
            ->assertJsonCount(12, 'data.monthly_revenue');

        $this->getJson('/api/admin/products')
            ->assertOk()
            ->assertJsonCount(8, 'data')
            ->assertJsonPath('kpi.total', 8);

        $product = Product::query()->firstOrFail();
        $this->getJson("/api/admin/products/{$product->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $product->id);

        $this->getJson('/api/admin/categories')
            ->assertOk()
            ->assertJsonCount(5, 'data');

        $this->getJson('/api/admin/warranties')
            ->assertOk()
            ->assertJsonCount(8, 'data')
            ->assertJsonPath('kpi.with_warranty', 4);

        $this->getJson('/api/admin/orders')
            ->assertOk()
            ->assertJsonCount(4, 'data')
            ->assertJsonPath('counts.all', 4);

        $order = Order::query()->firstOrFail();
        $this->getJson("/api/admin/orders/{$order->code}")
            ->assertOk()
            ->assertJsonPath('data.code', $order->code);

        $this->getJson('/api/admin/users')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.email', 'minhtuan@gmail.com')
            ->assertJsonPath('data.0.orders_count', 4);

        $this->getJson('/api/admin/payments')
            ->assertOk()
            ->assertJsonCount(4, 'data');

        $payment = Payment::query()->firstOrFail();
        $this->getJson("/api/admin/payments/{$payment->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $payment->id);
    }
}
