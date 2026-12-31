<?php

namespace Tests\Feature;

use App\Models\Coupon;
use App\Models\ProductVariant;
use App\Models\User;
use Database\Seeders\CatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CartOrderTest extends TestCase
{
    use RefreshDatabase;

    private ProductVariant $variant;

    private User $customer;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(CatalogSeeder::class);
        $this->customer = User::factory()->create();
        $this->variant = ProductVariant::where('is_active', true)->firstOrFail();
        $this->variant->update(['stock_quantity' => 5]);
        $this->variant->product->update(['price' => 200000, 'discount_percent' => 10]);
    }

    private function add(int $quantity = 1): array
    {
        return $this->postJson('/api/cart/items', ['items' => [
            ['product_variant_id' => $this->variant->id, 'quantity' => $quantity],
        ]])->assertOk()->json('data');
    }

    private function checkout(array $cart): array
    {
        return [
            'cart_version' => $cart['version'],
            'recipient_name' => 'Nguyễn Quang',
            'recipient_phone' => '0905123456',
            'recipient_email' => 'quang@example.com',
            'shipping_address' => '12 Nguyễn Văn Linh, Đà Nẵng',
            'payment_method' => 'cod',
            'total_amount' => 1,
        ];
    }

    public function test_explicit_order_preserves_cart_and_admin_cancellation_restores_stock_once(): void
    {
        Sanctum::actingAs($this->customer);
        $payload = $this->checkout($this->add());
        unset($payload['cart_version']);
        $payload['items'] = [['product_variant_id' => $this->variant->id, 'quantity' => 2]];
        $sold = $this->variant->product->sold_count;
        $order = $this->postJson('/api/orders', $payload)->assertCreated()->json('data');
        $code = $order['code'];
        $this->getJson('/api/cart')->assertJsonPath('data.summary.total_qty', 1);
        $this->assertSame(3, $this->variant->fresh()->stock_quantity);
        $this->assertSame($sold + 2, $this->variant->product->fresh()->sold_count);

        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        $url = "/api/admin/orders/{$code}/status";
        $this->patchJson($url, ['status' => 'cancelled'])->assertOk();
        $this->patchJson($url, ['status' => 'cancelled'])->assertOk();
        $this->assertSame(5, $this->variant->fresh()->stock_quantity);
        $this->assertSame($sold, $this->variant->product->fresh()->sold_count);
        $this->assertDatabaseHas('orders', ['id' => $order['id'], 'stock_reserved' => false]);
    }

    public function test_cart_merges_variants_validates_stock_and_restricts_access(): void
    {
        $this->getJson('/api/cart')->assertUnauthorized();
        Sanctum::actingAs($this->customer);
        $id = $this->add()['items'][0]['id'];
        $this->add(2);
        $this->getJson('/api/cart')->assertJsonCount(1, 'data.items')->assertJsonPath('data.summary.total_qty', 3);
        $url = "/api/cart/items/$id";
        $this->patchJson($url, ['quantity' => 6])->assertUnprocessable();
        $this->patchJson($url, ['quantity' => 0])->assertUnprocessable();
        $this->patchJson($url, ['quantity' => 2])->assertOk()->assertJsonPath('data.summary.total', 390000);
        Sanctum::actingAs(User::factory()->create());
        $this->add();
        $this->patchJson($url, ['quantity' => 1])->assertNotFound();
        $this->deleteJson($url)->assertNotFound();
        Sanctum::actingAs($this->customer);
        $this->deleteJson($url)->assertOk()->assertJsonCount(0, 'data.items');
    }

    public function test_checkout_and_cancel_preserve_prices_and_restore_stock_once(): void
    {
        Sanctum::actingAs($this->customer);
        $coupon = Coupon::create(['code' => 'GOOD10', 'discount_value' => 10, 'discount_type' => 'percent']);
        $this->add(2);
        $cart = $this->getJson('/api/cart?coupon_code=GOOD10')->assertOk()->json('data');
        $payload = $this->checkout($cart) + ['coupon_code' => 'GOOD10'];
        $order = $this->postJson('/api/orders', $payload)->assertCreated()
            ->assertJsonPath('data.total_amount', 354000)->assertJsonPath('data.payment.amount', 354000)
            ->assertJsonPath('data.timelines.0.step_key', 'placed')->json('data');
        $url = '/api/orders/'.$order['code'];
        $this->assertSame(3, $this->variant->refresh()->stock_quantity);
        $this->assertSame(1, $coupon->refresh()->used_count);
        $this->postJson('/api/orders', $payload)->assertUnprocessable();
        $this->assertDatabaseCount('orders', 1);
        $this->assertDatabaseCount('cart_items', 0);
        $this->variant->product->update(['price' => 900000]);
        $this->getJson($url)->assertOk()->assertJsonPath('data.items.0.unit_price', 180000);
        Sanctum::actingAs(User::factory()->create());
        $this->getJson('/api/orders')->assertJsonCount(0, 'data');
        $this->getJson($url)->assertForbidden();
        $this->postJson($url.'/cancel')->assertNotFound();
        Sanctum::actingAs($this->customer);
        $this->postJson($url.'/cancel')->assertOk()->assertJsonPath('data.payment.status', 'cancelled')
            ->assertJsonPath('data.timelines.1.step_key', 'cancelled');
        $this->postJson($url.'/cancel')->assertConflict();
        $this->getJson('/api/orders?status=cancelled')->assertJsonCount(1, 'data');
        $this->assertSame(5, $this->variant->refresh()->stock_quantity);
        $this->assertSame(0, $coupon->refresh()->used_count);
    }

    public function test_invalid_orders_leave_cart_and_inventory_intact(): void
    {
        Sanctum::actingAs($this->customer);
        $payload = $this->checkout($this->add(2));
        $this->postJson('/api/orders', $payload + ['coupon_code' => 'EXPIRED'])->assertUnprocessable();
        $this->postJson('/api/orders', ['payment_method' => 'stripe'] + $payload)->assertUnprocessable();
        $this->variant->product->update(['price' => 800000]);
        $this->postJson('/api/orders', $payload)->assertConflict();
        $this->variant->update(['stock_quantity' => 1]);
        $this->postJson('/api/orders', $payload)->assertUnprocessable();
        $this->assertDatabaseCount('orders', 0);
        $this->assertDatabaseCount('cart_items', 1);
        $this->assertSame(1, $this->variant->refresh()->stock_quantity);
    }

    public function test_confirmed_order_cannot_be_cancelled(): void
    {
        Sanctum::actingAs($this->customer);
        $this->variant->product->update(['price' => 2000000]);
        $order = $this->postJson('/api/orders', $this->checkout($this->add()))
            ->assertCreated()->assertJsonPath('data.shipping_fee', 0)->json('data');
        $this->customer->orders()->update(['status' => 'confirmed']);
        $this->postJson('/api/orders/'.$order['id'].'/cancel')->assertConflict();
        $this->assertSame(4, $this->variant->refresh()->stock_quantity);
    }

    public function test_batch_add_rolls_back_if_one_variant_is_unavailable(): void
    {
        Sanctum::actingAs($this->customer);
        $other = ProductVariant::where('id', '>', $this->variant->id)->firstOrFail();
        $other->update(['is_active' => false]);
        $this->postJson('/api/cart/items', ['items' => [
            ['product_variant_id' => $this->variant->id, 'quantity' => 1],
            ['product_variant_id' => $other->id, 'quantity' => 1],
        ]])->assertUnprocessable();
        $this->assertDatabaseCount('cart_items', 0);
    }

    public function test_paid_order_cannot_be_cancelled_by_customer(): void
    {
        Sanctum::actingAs($this->customer);
        $order = $this->postJson('/api/orders', $this->checkout($this->add()))->assertCreated()->json('data');
        $this->customer->orders()->firstOrFail()->payments()->update(['status' => 'succeeded']);
        $this->postJson('/api/orders/'.$order['id'].'/cancel')->assertConflict();
        $this->assertDatabaseHas('orders', ['id' => $order['id'], 'status' => 'pending']);
        $this->assertSame(4, $this->variant->refresh()->stock_quantity);
    }

    public function test_only_selected_lines_are_priced_ordered_and_removed(): void
    {
        Sanctum::actingAs($this->customer);
        Coupon::create(['code' => 'GOOD10', 'discount_type' => 'percent', 'discount_value' => 10]);
        $id = $this->add(2)['items'][0]['id'];
        $other = ProductVariant::where('id', '!=', $this->variant->id)
            ->where('product_id', '!=', $this->variant->product_id)->where('is_active', true)->firstOrFail();
        $other->update(['stock_quantity' => 4]);
        $other->product->update(['price' => 2000000, 'discount_percent' => null]);
        $full = $this->postJson('/api/cart/items', ['items' => [
            ['product_variant_id' => $other->id, 'quantity' => 1],
        ]])->assertOk()->assertJsonPath('data.summary.shipping_fee', 0)->json('data');
        $this->patchJson('/api/cart/selection', ['item_ids' => [$id], 'coupon_code' => 'GOOD10'])->assertOk()
            ->assertJsonPath('data.pricing.coupon.discount_value', 10)
            ->assertJsonPath('data.pricing.free_shipping_threshold', 1000000)
            ->assertJsonPath('data.summary.total', 354000)
            ->assertJsonPath('data.summary.total_qty', 2)->assertJsonPath('data.summary.shipping_fee', 30000)
            ->assertJsonPath('data.items.1.is_selected', false);
        $this->postJson('/api/orders', $this->checkout($full))->assertConflict();
        $other->update(['stock_quantity' => 0]);
        $selected = $this->getJson('/api/cart?coupon_code=GOOD10')->assertOk()
            ->assertJsonPath('data.summary.discount', 36000)->assertJsonPath('data.summary.total', 354000)->json('data');
        $this->postJson('/api/orders', $this->checkout($selected) + ['coupon_code' => 'GOOD10'])
            ->assertCreated()->assertJsonCount(1, 'data.items')->assertJsonPath('data.total_amount', 354000)
            ->assertJsonPath('data.items.0.product_variant_id', $this->variant->id);
        $this->getJson('/api/cart')->assertJsonCount(1, 'data.items')
            ->assertJsonPath('data.items.0.product_variant_id', $other->id)->assertJsonPath('data.summary.total', 0);
        $this->assertSame(0, $other->refresh()->stock_quantity);
        $this->assertSame(3, $this->variant->refresh()->stock_quantity);
    }

    public function test_selection_cannot_include_foreign_lines_or_checkout_an_empty_selection(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $foreignId = $this->add()['items'][0]['id'];
        Sanctum::actingAs($this->customer);
        $id = $this->add()['items'][0]['id'];
        $this->patchJson('/api/cart/selection', ['item_ids' => [$foreignId]])->assertConflict();
        $this->patchJson('/api/cart/selection', ['item_ids' => [$id, $id]])->assertUnprocessable();
        $empty = $this->patchJson('/api/cart/selection', ['item_ids' => []])->assertOk()
            ->assertJsonPath('data.summary.total_qty', 0)->assertJsonPath('data.summary.total', 0)->json('data');
        $this->postJson('/api/orders', $this->checkout($empty))->assertUnprocessable();
        $this->assertDatabaseHas('cart_items', ['id' => $foreignId, 'is_selected' => true]);
        $this->patchJson('/api/cart/selection', ['item_ids' => [$id], 'coupon_code' => 'INVALID'])->assertOk()
            ->assertJsonPath('data.pricing.coupon', null)
            ->assertJsonPath('data.summary.total_qty', 1);
    }

    public function test_buy_now_uses_only_the_requested_variant_and_preserves_the_entire_cart(): void
    {
        Sanctum::actingAs($this->customer);
        $this->add(3);
        $other = ProductVariant::where('id', '!=', $this->variant->id)->where('is_active', true)->firstOrFail();
        $other->update(['stock_quantity' => 5]);
        $before = $this->postJson('/api/cart/items', ['items' => [
            ['product_variant_id' => $other->id, 'quantity' => 1],
        ]])->assertOk()->json('data');
        $item = ['product_variant_id' => $this->variant->id, 'quantity' => 2];
        $quote = $this->getJson('/api/orders/preview?'.http_build_query($item))->assertOk()
            ->assertJsonCount(1, 'data.items')->assertJsonPath('data.summary.total', 390000)->json('data');
        $payload = $this->checkout($quote) + ['buy_now' => $item];
        $order = $this->postJson('/api/orders', $payload)->assertCreated()->assertJsonCount(1, 'data.items')
            ->assertJsonPath('data.items.0.quantity', 2)->assertJsonPath('data.items.0.product_variant_id', $this->variant->id)
            ->assertJsonPath('data.total_amount', 390000)->json('data');
        $this->getJson('/api/cart')->assertJsonPath('data.version', $before['version'])
            ->assertJsonCount(2, 'data.items')->assertJsonPath('data.summary.total_qty', 4);
        $this->assertSame(3, $this->variant->refresh()->stock_quantity);
        $this->assertSame(5, $other->refresh()->stock_quantity);
        $url = '/api/orders/'.$order['id'].'/cancel';
        $this->postJson($url, ['reason' => str_repeat('a', 501)])->assertUnprocessable();
        $this->postJson($url, ['reason' => 'Đổi màu'])->assertOk()->assertJsonPath('data.cancel_reason', 'Đổi màu');
        $this->assertDatabaseHas('orders', ['id' => $order['id'], 'cancel_reason' => 'Đổi màu']);
        $this->assertSame(5, $this->variant->refresh()->stock_quantity);
    }

    public function test_direct_purchase_rechecks_quantity_and_price_without_creating_a_cart(): void
    {
        Sanctum::actingAs($this->customer);
        $url = '/api/orders/preview?product_variant_id='.$this->variant->id.'&quantity=';
        $this->getJson($url.'0')->assertUnprocessable();
        $this->getJson($url.'6')->assertUnprocessable();
        $quote = $this->getJson($url.'1')->assertOk()->json('data');
        $payload = $this->checkout($quote) + ['buy_now' => ['product_variant_id' => $this->variant->id, 'quantity' => 1]];
        $this->variant->product->update(['price' => 300000]);
        $this->postJson('/api/orders', $payload)->assertConflict();
        $this->variant->update(['stock_quantity' => 0]);
        $this->postJson('/api/orders', $payload)->assertUnprocessable();
        $this->assertDatabaseCount('carts', 0);
        $this->assertDatabaseCount('orders', 0);
    }
}
