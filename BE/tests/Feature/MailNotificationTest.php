<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\User;
use App\Services\MailService;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class MailNotificationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_verify_email_token_valid_already_verified_tampered_and_expired(): void
    {
        $mail = app(MailService::class);
        $user = User::create([
            'name' => 'Verify User',
            'username' => 'verify_user_test',
            'email' => 'verify@example.com',
            'password' => 'secret1234',
            'role' => 'customer',
            'status' => 'active',
        ]);

        // Valid token marks email verified
        $token = $mail->makeVerificationToken($user);
        $this->postJson('/api/verify-email', ['token' => $token])
            ->assertOk()
            ->assertJsonPath('status', 'verified');
        $this->assertNotNull($user->fresh()->email_verified_at);

        // Re-using same valid token returns already_verified
        $this->getJson('/api/verify-email?token='.urlencode($token))
            ->assertOk()
            ->assertJsonPath('status', 'already_verified');

        // Tampered token rejected
        $this->postJson('/api/verify-email', ['token' => $token.'x'])
            ->assertStatus(422)
            ->assertJsonPath('status', 'invalid');

        // Expired token rejected
        $expired = $mail->makeVerificationToken($user, -5);
        $this->postJson('/api/verify-email', ['token' => $expired])
            ->assertStatus(422)
            ->assertJsonPath('status', 'expired');
    }

    public function test_missing_smtp_credentials_fall_back_to_log_mailer(): void
    {
        config([
            'mail.default' => 'smtp',
            'mail.mailers.smtp.host' => 'sandbox.smtp.mailtrap.io',
            'mail.mailers.smtp.username' => '',
            'mail.mailers.smtp.password' => '',
        ]);

        Log::shouldReceive('warning')->once();

        $mailer = app(MailService::class)->resolveMailer();
        $this->assertSame('log', $mailer);
    }

    public function test_all_four_html_templates_render_and_escape_xss(): void
    {
        Mail::fake();
        $mail = app(MailService::class);

        $user = User::query()->where('email', 'minhtuan@gmail.com')->firstOrFail();
        $user->name = '<script>alert(1)</script>';

        $order = Order::query()->with('items')->firstOrFail();
        $order->customer_note = '<b>note</b>';

        $verifyHtml = view('emails.verify-email', [
            'name' => $user->name,
            'verifyUrl' => 'http://localhost:5173/#/verify-email?token=abc',
            'ttlHours' => 24,
        ])->render();
        $this->assertStringNotContainsString('<script>', $verifyHtml);
        $this->assertStringContainsString('&lt;script&gt;', $verifyHtml);

        $this->assertTrue($mail->sendEmailVerification($user));
        $this->assertTrue($mail->sendOrderConfirmation($order));
        $this->assertTrue($mail->sendOrderStatusChanged($order, 'pending', 'Đang chuẩn bị hàng'));
        $this->assertTrue($mail->sendPasswordReset($user, '123456', 15));
    }
}
