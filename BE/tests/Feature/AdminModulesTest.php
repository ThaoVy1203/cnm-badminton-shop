<?php

namespace Tests\Feature;

use App\Models\AdminNotification;
use App\Models\Category;
use App\Models\Coupon;
use App\Models\EmailTemplate;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Product;
use App\Models\Review;
use App\Models\User;
use App\Models\UserNotification;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminModulesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_admin_modules_enforce_authentication_and_admin_role(): void
    {
        $this->getJson('/api/admin/reviews')->assertStatus(401);
        $this->getJson('/api/admin/emails')->assertStatus(401);
        $this->getJson('/api/admin/settings')->assertStatus(401);
        $this->getJson('/api/admin/coupons')->assertStatus(401);
        $this->getJson('/api/admin/notifications')->assertStatus(401);

        $customer = User::query()->where('email', 'minhtuan@gmail.com')->firstOrFail();
        Sanctum::actingAs($customer);

        $this->getJson('/api/admin/reviews')->assertStatus(403);
        $this->getJson('/api/admin/emails')->assertStatus(403);
        $this->getJson('/api/admin/settings')->assertStatus(403);
        $this->getJson('/api/admin/coupons')->assertStatus(403);
        $this->getJson('/api/admin/notifications')->assertStatus(403);
    }

    public function test_admin_can_cancel_order_with_reason_and_update_cancel_reason(): void
    {
        $admin = User::query()->where('email', 'admin@goodminton.vn')->firstOrFail();
        Sanctum::actingAs($admin);

        $pendingOrder = Order::query()->where('status', 'pending')->firstOrFail();

        $this->patchJson("/api/admin/orders/{$pendingOrder->code}/status", [
            'status' => 'cancelled',
            'cancel_reason' => 'Hết hàng trong kho',
        ])
            ->assertOk()
            ->assertJsonPath('data.status', 'cancelled')
            ->assertJsonPath('data.cancel_reason', 'Hết hàng trong kho');

        $this->assertDatabaseHas('orders', [
            'id' => $pendingOrder->id,
            'status' => 'cancelled',
            'cancel_reason' => 'Hết hàng trong kho',
        ]);

        // Updating reason on an already cancelled order must keep cancelled status & timelines intact
        $this->patchJson("/api/admin/orders/{$pendingOrder->code}/status", [
            'status' => 'cancelled',
            'cancel_reason' => 'Khách xác nhận hủy qua điện thoại',
        ])
            ->assertOk()
            ->assertJsonPath('data.status', 'cancelled')
            ->assertJsonPath('data.cancel_reason', 'Khách xác nhận hủy qua điện thoại');

        // Reverting a cancelled order back to shipping must fail validation
        $this->patchJson("/api/admin/orders/{$pendingOrder->code}/status", [
            'status' => 'shipping',
        ])->assertStatus(422);
    }

    public function test_admin_reviews_list_approve_reply_and_delete_syncs_product_rating(): void
    {
        $admin = User::query()->where('email', 'admin@goodminton.vn')->firstOrFail();
        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/reviews')
            ->assertOk()
            ->assertJsonCount(4, 'data')
            ->assertJsonPath('summary.total_count', 4)
            ->assertJsonPath('summary.approved_count', 2)
            ->assertJsonPath('summary.pending_count', 2);

        $this->getJson('/api/admin/reviews?rating=5&status=approved')
            ->assertOk()
            ->assertJsonCount(2, 'data');

        $pendingReview = Review::query()->where('status', 'pending')->firstOrFail();

        $this->patchJson("/api/admin/reviews/{$pendingReview->id}/status", [
            'status' => 'approved',
        ])
            ->assertOk()
            ->assertJsonPath('data.status', 'approved');

        $product = Product::query()->findOrFail($pendingReview->product_id);
        $this->assertSame(1, $product->review_count);
        $this->assertSame((float) $pendingReview->rating, (float) $product->rating_avg);

        $this->postJson("/api/admin/reviews/{$pendingReview->id}/reply", [
            'reply' => 'Cảm ơn bạn đã góp ý, Goodminton sẽ hỗ trợ đổi size miễn phí!',
        ])
            ->assertOk()
            ->assertJsonPath('data.admin_reply', 'Cảm ơn bạn đã góp ý, Goodminton sẽ hỗ trợ đổi size miễn phí!');

        $this->deleteJson("/api/admin/reviews/{$pendingReview->id}")
            ->assertOk();

        $this->assertDatabaseMissing('reviews', ['id' => $pendingReview->id]);
        $this->assertSame(0, $product->fresh()->review_count);
    }

    public function test_admin_email_templates_toggle_and_campaign_sending(): void
    {
        Mail::fake();

        $admin = User::query()->where('email', 'admin@goodminton.vn')->firstOrFail();
        Sanctum::actingAs($admin);

        // Add a social customer without email to ensure campaigns skip null emails cleanly
        User::create([
            'name' => 'Facebook No Email',
            'username' => 'fb_no_email_test',
            'email' => null,
            'password' => null,
            'role' => 'customer',
            'status' => 'active',
            'provider' => 'facebook',
            'provider_id' => 'fb-test-no-email',
        ]);

        $this->getJson('/api/admin/emails')
            ->assertOk()
            ->assertJsonCount(3, 'data.templates')
            ->assertJsonPath('data.target_groups.0.count', 1);

        $template = EmailTemplate::query()->firstOrFail();

        $this->patchJson("/api/admin/emails/templates/{$template->id}", [
            'is_enabled' => false,
        ])
            ->assertOk()
            ->assertJsonPath('data.is_enabled', false);

        $this->postJson('/api/admin/emails/campaigns', [
            'target_group' => 'all_customers',
            'subject' => '[Goodminton] Khuyến mãi cuối năm',
            'body' => 'Giảm 10% cho toàn bộ vợt Yonex tuần này.',
        ])
            ->assertCreated()
            ->assertJsonPath('data.recipients_count', 1)
            ->assertJsonPath('data.subject', '[Goodminton] Khuyến mãi cuối năm');

        $this->assertDatabaseHas('email_campaigns', [
            'subject' => '[Goodminton] Khuyến mãi cuối năm',
            'recipients_count' => 1,
            'sent_by' => $admin->id,
        ]);
    }

    public function test_admin_store_settings_can_be_viewed_and_updated(): void
    {
        $admin = User::query()->where('email', 'admin@goodminton.vn')->firstOrFail();
        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/settings')
            ->assertOk()
            ->assertJsonPath('data.hotline', '19000311')
            ->assertJsonPath('data.free_ship_threshold', 1000000);

        $this->putJson('/api/admin/settings', [
            'store_name' => 'Goodminton Pro Shop',
            'hotline' => '1900 8888',
            'email' => 'support@goodminton.vn',
            'free_ship_threshold' => '1.500.000',
            'address' => '120 Nguyễn Văn Linh, Đà Nẵng',
        ])
            ->assertOk()
            ->assertJsonPath('data.store_name', 'Goodminton Pro Shop')
            ->assertJsonPath('data.free_ship_threshold', 1500000);

        $this->assertDatabaseHas('store_settings', [
            'key' => 'free_ship_threshold',
            'value' => '1500000',
        ]);

        // Public settings endpoint reflects updated threshold
        $this->getJson('/api/settings/public')
            ->assertOk()
            ->assertJsonPath('data.free_ship_threshold', 1500000);

        // Cart pricing uses dynamic free_ship_threshold from store_settings
        $customer = User::query()->where('email', 'minhtuan@gmail.com')->firstOrFail();
        Sanctum::actingAs($customer);

        $this->getJson('/api/cart')
            ->assertOk()
            ->assertJsonPath('data.pricing.free_shipping_threshold', 1500000);
    }

    public function test_admin_coupons_full_crud_lifecycle(): void
    {
        $admin = User::query()->where('email', 'admin@goodminton.vn')->firstOrFail();
        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/coupons')
            ->assertOk()
            ->assertJsonPath('kpi.total_coupons', 1);

        $created = $this->postJson('/api/admin/coupons', [
            'code' => 'summer25',
            'discount_type' => 'fixed',
            'discount_value' => 150000,
            'min_order_amount' => 1000000,
            'usage_limit' => 50,
            'is_active' => true,
        ])
            ->assertCreated()
            ->assertJsonPath('data.code', 'SUMMER25')
            ->assertJsonPath('data.discount_value', 150000);

        $couponId = (int) $created->json('data.id');

        $this->getJson("/api/admin/coupons/{$couponId}")
            ->assertOk()
            ->assertJsonPath('data.code', 'SUMMER25');

        $this->putJson("/api/admin/coupons/{$couponId}", [
            'code' => 'SUMMER25',
            'discount_type' => 'percent',
            'discount_value' => 15,
            'min_order_amount' => 500000,
            'usage_limit' => 100,
            'is_active' => true,
        ])
            ->assertOk()
            ->assertJsonPath('data.discount_type', 'percent')
            ->assertJsonPath('data.discount_value', 15);

        $this->patchJson("/api/admin/coupons/{$couponId}/status", [
            'is_active' => false,
        ])
            ->assertOk()
            ->assertJsonPath('data.is_active', false);

        $this->deleteJson("/api/admin/coupons/{$couponId}")
            ->assertOk();

        $this->assertDatabaseMissing('coupons', ['id' => $couponId]);
        $this->assertNotNull(Coupon::query()->where('code', 'GOOD10')->first());
    }

    public function test_admin_notifications_and_customer_reviews_cross_flow(): void
    {
        $product = Product::query()->where('slug', 'vot-cau-long-yonex-astrox-77-pro')->firstOrFail();

        // Featured reviews returns only approved reviews
        $this->getJson('/api/reviews/featured')
            ->assertOk()
            ->assertJsonCount(2, 'data');

        // Guest cannot submit a review
        $this->postJson("/api/products/{$product->id}/reviews", [
            'rating' => 5,
            'comment' => 'Rất tốt!',
        ])->assertStatus(401);

        // Customer submits a new review -> starts as pending & notifies admin
        $customer = User::query()->where('email', 'minhtuan@gmail.com')->firstOrFail();
        Sanctum::actingAs($customer);

        $createdReview = $this->postJson("/api/products/{$product->id}/reviews", [
            'rating' => 4,
            'comment' => 'Vợt đánh ổn định, giao hàng nhanh và tư vấn nhiệt tình.',
        ])
            ->assertCreated()
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.is_own_pending', true);

        $reviewId = (int) $createdReview->json('data.id');

        // Customer sees their own pending review on product detail
        $this->getJson("/api/products/{$product->id}/reviews")
            ->assertOk()
            ->assertJsonFragment(['id' => $reviewId, 'is_own_pending' => true]);

        // Admin receives notification, marks read, marks all read, deletes one
        $admin = User::query()->where('email', 'admin@goodminton.vn')->firstOrFail();
        Sanctum::actingAs($admin);

        $notifRes = $this->getJson('/api/admin/notifications')
            ->assertOk();
        $this->assertGreaterThanOrEqual(3, (int) $notifRes->json('unread_count'));

        $latestNotification = AdminNotification::query()->latest('id')->firstOrFail();
        $this->assertSame('review_new', $latestNotification->type);

        $this->patchJson("/api/admin/notifications/{$latestNotification->id}/read")
            ->assertOk()
            ->assertJsonPath('data.is_read', true);

        $this->patchJson('/api/admin/notifications/read-all')
            ->assertOk()
            ->assertJsonPath('unread_count', 0);

        $this->deleteJson("/api/admin/notifications/{$latestNotification->id}")
            ->assertOk();

        // Dashboard returns available_years and handles ?year=
        $this->getJson('/api/admin/dashboard?year=2025')
            ->assertOk()
            ->assertJsonPath('data.year', 2025)
            ->assertJsonStructure(['data' => ['available_years']]);
    }

    public function test_admin_user_sync_hidden_category_notifications_and_email_templates(): void
    {
        Mail::fake();

        $admin = User::query()->where('email', 'admin@goodminton.vn')->firstOrFail();
        $customer = User::query()->where('email', 'minhtuan@gmail.com')->firstOrFail();

        // 1. Hiding a category in Admin hides its products on public catalog endpoints
        $category = Category::query()->whereHas('products')->firstOrFail();
        $productInCategory = $category->products()->firstOrFail();

        Sanctum::actingAs($admin);
        $this->patchJson("/api/admin/categories/{$category->id}/visibility", [
            'is_visible' => false,
        ])->assertOk();

        $this->getJson("/api/products/{$productInCategory->id}")->assertStatus(404);

        // Re-enable category restores public visibility
        $this->patchJson("/api/admin/categories/{$category->id}/visibility", [
            'is_visible' => true,
        ])->assertOk();
        $this->getJson("/api/products/{$productInCategory->id}")->assertOk();

        // 2. Admin order status -> shipping & payment confirm notify customer and respect email_templates
        $order = Order::query()
            ->where('user_id', $customer->id)
            ->where('status', 'pending')
            ->firstOrFail();

        $this->patchJson("/api/admin/orders/{$order->code}/status", [
            'status' => 'shipping',
        ])->assertOk();

        $this->assertDatabaseHas('user_notifications', [
            'user_id' => $customer->id,
            'category' => 'orders',
            'target_order_code' => $order->code,
        ]);

        $payment = Payment::query()->where('order_id', $order->id)->first();
        if ($payment && $payment->status !== 'succeeded') {
            $this->patchJson("/api/admin/payments/{$payment->id}", [
                'status' => 'succeeded',
            ])->assertOk();

            $this->assertDatabaseHas('user_notifications', [
                'user_id' => $customer->id,
                'category' => 'payment',
                'target_order_code' => $order->code,
            ]);
        }

        // 3. Customer notifications API + preferences
        Sanctum::actingAs($customer);
        $notifList = $this->getJson('/api/notifications')
            ->assertOk()
            ->assertJsonStructure(['data', 'unread_count', 'preferences' => ['order_status', 'payment_confirm']]);

        $firstNotifId = (int) $notifList->json('data.0.id');
        $this->patchJson("/api/notifications/{$firstNotifId}/read")
            ->assertOk()
            ->assertJsonPath('data.is_read', true);

        $this->patchJson('/api/notifications/read-all')
            ->assertOk()
            ->assertJsonPath('unread_count', 0);

        $this->putJson('/api/notifications/preferences', [
            'order_status' => false,
            'payment_confirm' => true,
        ])
            ->assertOk()
            ->assertJsonPath('preferences.order_status', false);

        // With order_status disabled, subsequent order notifications are skipped for this user
        $beforeCount = UserNotification::query()->where('user_id', $customer->id)->count();
        UserNotification::notifyUser($customer->id, 'orders', 'Skipped', 'Should not be created', $order->code);
        $this->assertSame($beforeCount, UserNotification::query()->where('user_id', $customer->id)->count());
    }
}
