<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Color;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Size;
use App\Models\Subcategory;
use App\Models\User;
use App\Models\UserAddress;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class WriteApisTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_user_can_register_and_reset_password_with_otp(): void
    {
        $registerResponse = $this->postJson('/api/register', [
            'name' => 'Trần Quốc Bảo',
            'username' => 'quocbao99',
            'email' => 'QuocBao@gmail.com',
            'gender' => 'male',
            'password' => 'secret1234',
            'password_confirmation' => 'secret1234',
        ]);

        $registerResponse
            ->assertStatus(201)
            ->assertJsonPath('token_type', 'Bearer')
            ->assertJsonPath('user.email', 'quocbao@gmail.com')
            ->assertJsonPath('user.username', 'quocbao99')
            ->assertJsonPath('user.has_password', true);

        $this->postJson('/api/forgot-password', [
            'email' => 'quocbao@gmail.com',
        ])->assertOk();

        // Replace stored token hash with a known 6-digit OTP to test verification end-to-end
        DB::table('password_reset_tokens')
            ->where('email', 'quocbao@gmail.com')
            ->update(['token' => Hash::make('654321'), 'created_at' => now()]);

        $this->postJson('/api/reset-password', [
            'email' => 'quocbao@gmail.com',
            'otp' => '654321',
            'password' => 'newpass1234',
            'password_confirmation' => 'newpass1234',
        ])->assertOk();

        $this->postJson('/api/login', [
            'login' => 'quocbao99',
            'password' => 'newpass1234',
        ])->assertOk();
    }

    public function test_customer_and_social_users_can_update_profile_and_password(): void
    {
        $customer = User::query()->where('email', 'minhtuan@gmail.com')->firstOrFail();
        Sanctum::actingAs($customer);

        $this->putJson('/api/me', [
            'name' => 'Nguyễn Minh Tuấn Updated',
            'phone' => '0911 222 333',
            'email' => 'minhtuan@gmail.com',
            'dob' => '1998-05-14',
            'gender' => 'male',
        ])
            ->assertOk()
            ->assertJsonPath('user.name', 'Nguyễn Minh Tuấn Updated')
            ->assertJsonPath('user.phone', '0911 222 333');

        // Wrong current password rejected
        $this->putJson('/api/me/password', [
            'current_password' => 'wrong-pass',
            'password' => 'newsecret123',
            'password_confirmation' => 'newsecret123',
        ])->assertStatus(422);

        // Correct current password succeeds
        $this->putJson('/api/me/password', [
            'current_password' => 'password',
            'password' => 'newsecret123',
            'password_confirmation' => 'newsecret123',
        ])
            ->assertOk()
            ->assertJsonPath('user.has_password', true);

        // Social user without existing password can set initial password without current_password
        $socialUser = User::create([
            'name' => 'Social Player',
            'username' => 'social_player',
            'email' => null,
            'password' => null,
            'role' => 'customer',
            'status' => 'active',
            'provider' => 'facebook',
            'provider_id' => 'fb-test-999',
        ]);
        Sanctum::actingAs($socialUser);

        $this->putJson('/api/me/password', [
            'password' => 'initialpass123',
            'password_confirmation' => 'initialpass123',
        ])
            ->assertOk()
            ->assertJsonPath('user.has_password', true);

        $this->assertTrue(Hash::check('initialpass123', $socialUser->fresh()->password));
    }

    public function test_customer_address_crud_and_default_promotion(): void
    {
        $customer = User::query()->where('email', 'minhtuan@gmail.com')->firstOrFail();
        Sanctum::actingAs($customer);

        $createRes = $this->postJson('/api/addresses', [
            'recipient_name' => 'Minh Tuấn Văn Phòng',
            'phone' => '0905 999 888',
            'address_detail' => '99 Lê Duẩn, Hải Châu, Đà Nẵng',
            'is_default' => true,
        ]);

        $createRes->assertStatus(201)->assertJsonPath('data.is_default', true);
        $newId = $createRes->json('data.id');

        $this->putJson("/api/addresses/{$newId}", [
            'recipient_name' => 'Minh Tuấn Công Ty',
            'phone' => '0905 999 777',
            'address_detail' => '100 Lê Duẩn, Hải Châu, Đà Nẵng',
            'is_default' => true,
        ])
            ->assertOk()
            ->assertJsonPath('data.recipient_name', 'Minh Tuấn Công Ty');

        $firstAddress = UserAddress::query()->where('user_id', $customer->id)->where('id', '!=', $newId)->firstOrFail();
        $this->patchJson("/api/addresses/{$firstAddress->id}/default")
            ->assertOk()
            ->assertJsonPath('data.is_default', true);

        $this->deleteJson("/api/addresses/{$firstAddress->id}")->assertOk();
        $this->assertTrue((bool) UserAddress::query()->where('user_id', $customer->id)->where('is_default', true)->exists());
    }

    public function test_customer_cart_coupon_checkout_and_cancel_order_flow(): void
    {
        $customer = User::query()->where('email', 'minhtuan@gmail.com')->firstOrFail();
        Sanctum::actingAs($customer);

        // Clear seeded cart first
        $this->deleteJson('/api/cart')
            ->assertOk()
            ->assertJsonPath('data.summary.total_qty', 0);

        $variant = ProductVariant::query()->where('sku', 'AX77P-XANH-4U')->firstOrFail();
        $initialStock = $variant->stock_quantity;
        $initialSold = $variant->product->sold_count;

        // Add to cart
        $addRes = $this->postJson('/api/cart/items', [
            'product_variant_id' => $variant->id,
            'quantity' => 2,
        ]);
        $addRes->assertStatus(201)->assertJsonPath('data.summary.total_qty', 2);
        $cartItemId = $addRes->json('data.items.0.id');

        // Exceeding stock fails with 422
        $this->patchJson("/api/cart/items/{$cartItemId}", [
            'quantity' => $initialStock + 5,
        ])->assertStatus(422);

        // Valid quantity update succeeds
        $this->patchJson("/api/cart/items/{$cartItemId}", [
            'quantity' => 1,
        ])->assertOk()->assertJsonPath('data.summary.total_qty', 1);

        // Apply seeded GOOD10 coupon
        $this->postJson('/api/coupons/apply', [
            'code' => 'good10',
        ])
            ->assertOk()
            ->assertJsonPath('data.code', 'GOOD10')
            ->assertJsonPath('data.discount_value', 10);

        // Invalid coupon rejected
        $this->postJson('/api/coupons/apply', [
            'code' => 'KHONGTONTAI',
        ])->assertStatus(422);

        // Checkout order from cart
        $orderRes = $this->postJson('/api/orders', [
            'recipient_name' => 'Nguyễn Minh Tuấn',
            'recipient_phone' => '0905 123 456',
            'recipient_email' => 'minhtuan@gmail.com',
            'shipping_address' => '120 Nguyễn Văn Linh, Đà Nẵng',
            'payment_method' => 'cod',
            'coupon_code' => 'GOOD10',
            'customer_note' => 'Giao giờ hành chính',
        ]);

        $orderRes
            ->assertStatus(201)
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.coupon.code', 'GOOD10');

        $orderCode = $orderRes->json('data.code');

        // Stock decremented, sold_count & coupon used_count incremented, cart emptied
        $this->assertSame($initialStock - 1, $variant->fresh()->stock_quantity);
        $this->assertSame($initialSold + 1, $variant->product->fresh()->sold_count);
        $this->getJson('/api/cart')->assertJsonPath('data.summary.total_qty', 0);

        $coupon = Coupon::query()->where('code', 'GOOD10')->firstOrFail();
        $this->assertSame(1, $coupon->used_count);

        // Cancel pending order restores stock and decrements sold_count / coupon used_count
        $this->postJson("/api/orders/{$orderCode}/cancel", [
            'cancel_reason' => 'Đặt nhầm thông số',
        ])
            ->assertOk()
            ->assertJsonPath('data.status', 'cancelled')
            ->assertJsonPath('data.cancel_reason', 'Đặt nhầm thông số');

        $this->assertSame($initialStock, $variant->fresh()->stock_quantity);
        $this->assertSame($initialSold, $variant->product->fresh()->sold_count);
        $this->assertSame(0, $coupon->fresh()->used_count);
    }

    public function test_pagination_and_admin_metadata_endpoints_work(): void
    {
        $this->getJson('/api/products?per_page=3&page=2')
            ->assertOk()
            ->assertJsonCount(3, 'data')
            ->assertJsonPath('meta.current_page', 2)
            ->assertJsonPath('meta.last_page', 3)
            ->assertJsonPath('meta.total', 8);

        $admin = User::query()->where('email', 'admin@goodminton.vn')->firstOrFail();
        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/products?per_page=4&page=2')
            ->assertOk()
            ->assertJsonCount(4, 'data')
            ->assertJsonPath('meta.current_page', 2)
            ->assertJsonPath('meta.total', 8);

        $this->getJson('/api/admin/brands')->assertOk()->assertJsonCount(3, 'data');
        $this->getJson('/api/admin/colors')->assertOk();
        $this->getJson('/api/admin/sizes')->assertOk();
    }

    public function test_admin_can_crud_products_with_image_upload_categories_and_warranties(): void
    {
        Storage::fake('public');

        $admin = User::query()->where('email', 'admin@goodminton.vn')->firstOrFail();
        Sanctum::actingAs($admin);

        $brand = Brand::query()->firstOrFail();
        $subcategory = Subcategory::query()->firstOrFail();
        $color = Color::query()->firstOrFail();
        $size = Size::query()->firstOrFail();

        $pngBytes = base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
        );
        $file = UploadedFile::fake()->createWithContent('racket-new.png', $pngBytes);

        $createProduct = $this->post('/api/admin/products', [
            'name' => 'Vợt Test Pro 2026',
            'subcategory_id' => $subcategory->id,
            'brand_id' => $brand->id,
            'price' => 2500000,
            'discount_percent' => 10,
            'warranty_months' => 6,
            'warranty_note' => 'Bảo hành khung 6 tháng',
            'sku' => 'TEST-PRO-2026',
            'stock_quantity' => 15,
            'color_id' => $color->id,
            'size_id' => $size->id,
            'image' => $file,
        ]);

        $createProduct
            ->assertStatus(201)
            ->assertJsonPath('data.name', 'Vợt Test Pro 2026')
            ->assertJsonPath('data.total_stock', 15);

        $productId = $createProduct->json('data.id');
        $storedUrl = $createProduct->json('data.primary_image');
        $this->assertStringStartsWith('/storage/products/', (string) $storedUrl);
        Storage::disk('public')->assertExists(str_replace('/storage/', '', (string) $storedUrl));

        // Update warranty
        $this->putJson("/api/admin/warranties/{$productId}", [
            'warranty_months' => 12,
            'warranty_note' => 'Đổi mới trong 12 tháng',
        ])
            ->assertOk()
            ->assertJsonPath('data.warranty_months', 12);

        // Update product
        $this->putJson("/api/admin/products/{$productId}", [
            'name' => 'Vợt Test Pro Updated',
            'subcategory_id' => $subcategory->id,
            'brand_id' => $brand->id,
            'price' => 2600000,
            'stock_quantity' => 20,
        ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Vợt Test Pro Updated')
            ->assertJsonPath('data.total_stock', 20);

        // Delete product & verify uploaded image deleted
        $this->deleteJson("/api/admin/products/{$productId}")->assertOk();
        $this->assertDatabaseMissing('products', ['id' => $productId]);
        Storage::disk('public')->assertMissing(str_replace('/storage/', '', (string) $storedUrl));

        // Category + subcategory CRUD and delete protection
        $catRes = $this->postJson('/api/admin/categories', [
            'name' => 'Danh mục test',
            'description' => 'Mô tả test',
            'is_visible' => true,
        ])->assertStatus(201);
        $catId = $catRes->json('data.id');

        $this->patchJson("/api/admin/categories/{$catId}/visibility", ['is_visible' => false])
            ->assertOk()
            ->assertJsonPath('data.is_visible', false);

        $subRes = $this->postJson("/api/admin/categories/{$catId}/subcategories", [
            'name' => 'Sub test',
        ])->assertStatus(201);
        $subId = $subRes->json('data.id');

        $this->putJson("/api/admin/subcategories/{$subId}", ['name' => 'Sub test updated'])
            ->assertOk()
            ->assertJsonPath('data.name', 'Sub test updated');

        $this->deleteJson("/api/admin/subcategories/{$subId}")->assertOk();
        $this->deleteJson("/api/admin/categories/{$catId}")->assertOk();

        // Deleting a category that still has products returns 422
        $seededCategory = Category::query()->firstOrFail();
        $this->deleteJson("/api/admin/categories/{$seededCategory->id}")->assertStatus(422);
    }

    public function test_admin_can_manage_orders_users_lock_and_payments(): void
    {
        $admin = User::query()->where('email', 'admin@goodminton.vn')->firstOrFail();
        Sanctum::actingAs($admin);

        // Order shipping, edit, status update
        $order = Order::query()->where('status', 'pending')->firstOrFail();

        $this->patchJson("/api/admin/orders/{$order->code}/shipping", [
            'carrier' => 'Viettel Post',
            'tracking_code' => 'vtp-999111',
            'estimated_delivery_date' => '2026-12-31',
        ])
            ->assertOk()
            ->assertJsonPath('data.carrier', 'Viettel Post')
            ->assertJsonPath('data.tracking_code', 'VTP-999111');

        $this->putJson("/api/admin/orders/{$order->code}", [
            'recipient_name' => $order->recipient_name,
            'recipient_phone' => $order->recipient_phone,
            'recipient_email' => $order->recipient_email,
            'shipping_address' => '200 Bạch Đằng, Hải Châu, Đà Nẵng',
            'admin_note' => 'Ưu tiên giao sáng',
        ])
            ->assertOk()
            ->assertJsonPath('data.admin_note', 'Ưu tiên giao sáng');

        $this->patchJson("/api/admin/orders/{$order->code}/status", [
            'status' => 'confirmed',
        ])
            ->assertOk()
            ->assertJsonPath('data.status', 'confirmed');

        // User create, edit, lock revokes Sanctum tokens
        $newCustomerRes = $this->postJson('/api/admin/users', [
            'name' => 'Lê Hoàng Nam',
            'email' => 'hoangnam@gmail.com',
            'phone' => '0909 111 222',
            'default_address' => '15 Hùng Vương, Đà Nẵng',
        ])->assertStatus(201);
        $newUserId = $newCustomerRes->json('data.id');

        $createdUser = User::query()->findOrFail($newUserId);
        $createdUser->createToken('test_session');
        $this->assertSame(1, $createdUser->tokens()->count());

        $this->patchJson("/api/admin/users/{$newUserId}/status", ['status' => 'locked'])
            ->assertOk()
            ->assertJsonPath('data.status', 'locked');
        $this->assertSame(0, $createdUser->tokens()->count());

        // Payment reconciliation update
        $codPayment = Payment::query()->where('method', 'cod')->where('status', 'pending')->firstOrFail();
        $this->patchJson("/api/admin/payments/{$codPayment->id}", [
            'status' => 'succeeded',
        ])
            ->assertOk()
            ->assertJsonPath('data.status', 'succeeded');
    }
}
