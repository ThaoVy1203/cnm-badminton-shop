<?php

namespace App\Services;

use App\Models\EmailTemplate;
use App\Models\Order;
use App\Models\User;
use Illuminate\Mail\Message;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class MailService
{
    public const VERIFY_TTL_MINUTES = 1440; // 24 giờ

    private const STATUS_LABELS = [
        'pending' => 'Chờ xác nhận',
        'confirmed' => 'Đã xác nhận',
        'shipping' => 'Đang giao hàng',
        'completed' => 'Hoàn thành',
        'cancelled' => 'Đã hủy',
    ];

    /**
     * Send HTML email safely with dev fallback when SMTP credentials are missing.
     *
     * @param  array<string, mixed>  $data
     */
    public function sendHtml(
        ?string $toEmail,
        string $subject,
        string $view,
        array $data = [],
        ?string $templateKey = null,
    ): bool {
        $recipient = trim((string) $toEmail);
        if ($recipient === '') {
            return false;
        }

        if ($templateKey !== null && ! $this->isTemplateEnabled($templateKey)) {
            Log::info("Email [{$templateKey}] skipped (disabled in Admin settings).", ['to' => $recipient]);

            return false;
        }

        $mailer = $this->resolveMailer();

        try {
            Mail::mailer($mailer)->send($view, $data, function (Message $message) use ($recipient, $subject): void {
                $message->to($recipient)->subject($subject);
            });

            return true;
        } catch (Throwable $e) {
            Log::warning('Email dispatch failed.', [
                'template' => $templateKey ?? $view,
                'mailer' => $mailer,
                'to' => $recipient,
                'error' => $e->getMessage(),
            ]);

            return false;
        }
    }

    /**
     * Fallback to 'log' mailer when SMTP is selected but host/credentials are missing or placeholder.
     */
    public function resolveMailer(): string
    {
        $default = (string) config('mail.default', 'log');
        if ($default !== 'smtp') {
            return $default;
        }

        $host = trim((string) config('mail.mailers.smtp.host'));
        $username = trim((string) config('mail.mailers.smtp.username'));
        $password = trim((string) config('mail.mailers.smtp.password'));

        $missing = $host === '' || $username === '' || $password === ''
            || str_starts_with($username, 'your_')
            || str_starts_with($password, 'your_');

        if ($missing) {
            Log::warning('SMTP config incomplete; falling back to [log] mailer.');

            return 'log';
        }

        return 'smtp';
    }

    /**
     * 1) Send account verification email with signed stateless token (no migration required).
     */
    public function sendEmailVerification(User $user): bool
    {
        if (! filled($user->email)) {
            return false;
        }

        $token = $this->makeVerificationToken($user);
        $verifyUrl = $this->frontendUrl('#/verify-email?token='.urlencode($token));

        return $this->sendHtml(
            $user->email,
            '[Goodminton] Xác nhận địa chỉ email của bạn',
            'emails.verify-email',
            [
                'name' => $user->name,
                'verifyUrl' => $verifyUrl,
                'ttlHours' => (int) (self::VERIFY_TTL_MINUTES / 60),
            ],
            'email_verify',
        );
    }

    /**
     * Build an HMAC-SHA256 signed verification token bound to user id, email, and expiry.
     */
    public function makeVerificationToken(User $user, int $ttlMinutes = self::VERIFY_TTL_MINUTES): string
    {
        $payload = json_encode([
            'id' => $user->id,
            'email' => strtolower(trim((string) $user->email)),
            'exp' => now()->addMinutes($ttlMinutes)->timestamp,
        ], JSON_THROW_ON_ERROR);

        $encoded = $this->base64UrlEncode($payload);
        $signature = $this->base64UrlEncode(hash_hmac('sha256', $encoded, $this->signingKey(), true));

        return $encoded.'.'.$signature;
    }

    /**
     * Validate verification token and mark user email as verified.
     *
     * @return array{ok: bool, status: string, message: string, user: ?User}
     */
    public function verifyEmailToken(string $token): array
    {
        $parts = explode('.', trim($token));
        if (count($parts) !== 2) {
            return $this->verifyResult(false, 'invalid', 'Liên kết xác thực không hợp lệ.');
        }

        [$encoded, $signature] = $parts;
        $expected = $this->base64UrlEncode(hash_hmac('sha256', $encoded, $this->signingKey(), true));
        if (! hash_equals($expected, $signature)) {
            return $this->verifyResult(false, 'invalid', 'Liên kết xác thực không hợp lệ hoặc đã bị thay đổi.');
        }

        $data = json_decode($this->base64UrlDecode($encoded), true);
        if (! is_array($data) || empty($data['id']) || empty($data['email']) || empty($data['exp'])) {
            return $this->verifyResult(false, 'invalid', 'Dữ liệu xác thực không hợp lệ.');
        }

        if ((int) $data['exp'] < now()->timestamp) {
            return $this->verifyResult(false, 'expired', 'Liên kết xác thực đã hết hạn. Vui lòng yêu cầu gửi lại email.');
        }

        $user = User::query()->find((int) $data['id']);
        if (! $user || strtolower(trim((string) $user->email)) !== strtolower(trim((string) $data['email']))) {
            return $this->verifyResult(false, 'invalid', 'Không tìm thấy tài khoản tương ứng với liên kết này.');
        }

        if ($user->email_verified_at !== null) {
            return $this->verifyResult(true, 'already_verified', 'Email của bạn đã được xác nhận trước đó.', $user);
        }

        $user->forceFill(['email_verified_at' => now()])->save();

        return $this->verifyResult(true, 'verified', 'Xác nhận email thành công! Bạn có thể đăng nhập ngay.', $user);
    }

    /**
     * 2) Send order confirmation email.
     */
    public function sendOrderConfirmation(Order $order): bool
    {
        $order->loadMissing('items');

        $items = $order->items->map(fn ($item): array => [
            'name' => $item->product_name,
            'variant' => $item->variant_summary,
            'quantity' => (int) $item->quantity,
            'unit_price' => (int) $item->unit_price,
            'line_total' => (int) $item->line_total,
        ])->all();

        return $this->sendHtml(
            $order->recipient_email,
            "[Goodminton] Xác nhận đơn hàng #{$order->code}",
            'emails.order-confirmation',
            [
                'recipientName' => $order->recipient_name,
                'orderCode' => $order->code,
                'shippingAddress' => $order->shipping_address,
                'subtotal' => (int) $order->subtotal,
                'shippingFee' => (int) $order->shipping_fee,
                'discountAmount' => (int) $order->discount_amount,
                'totalAmount' => (int) $order->total_amount,
                'customerNote' => $order->customer_note,
                'items' => $items,
                'orderUrl' => $this->frontendUrl('#/orders/'.$order->code),
            ],
            'order_confirm',
        );
    }

    /**
     * 3) Send order status changed email (including optional note / tracking info).
     */
    public function sendOrderStatusChanged(Order $order, ?string $oldStatus = null, ?string $note = null): bool
    {
        $oldLabel = $oldStatus ? (self::STATUS_LABELS[$oldStatus] ?? $oldStatus) : null;
        $newLabel = self::STATUS_LABELS[$order->status] ?? $order->status;

        $resolvedNote = trim((string) ($note ?? ''));
        if ($resolvedNote === '' && $order->status === 'cancelled' && filled($order->cancel_reason)) {
            $resolvedNote = 'Lý do hủy: '.$order->cancel_reason;
        }

        return $this->sendHtml(
            $order->recipient_email,
            "[Goodminton] Cập nhật đơn hàng #{$order->code}: {$newLabel}",
            'emails.order-status',
            [
                'recipientName' => $order->recipient_name,
                'orderCode' => $order->code,
                'oldStatusLabel' => $oldLabel,
                'newStatusLabel' => $newLabel,
                'carrier' => $order->carrier,
                'trackingCode' => $order->tracking_code,
                'note' => $resolvedNote !== '' ? $resolvedNote : null,
                'orderUrl' => $this->frontendUrl('#/orders/'.$order->code),
            ],
            'stringing_done',
        );
    }

    /**
     * 4) Send password reset email with 6-digit OTP and direct reset link.
     */
    public function sendPasswordReset(User $user, string $otp, int $ttlMinutes = 15): bool
    {
        $resetUrl = $this->frontendUrl(
            '#/reset-password?email='.urlencode((string) $user->email).'&otp='.urlencode($otp)
        );

        return $this->sendHtml(
            $user->email,
            '[Goodminton] Đặt lại mật khẩu tài khoản',
            'emails.password-reset',
            [
                'name' => $user->name,
                'otp' => $otp,
                'ttlMinutes' => $ttlMinutes,
                'resetUrl' => $resetUrl,
            ],
            'password_reset',
        );
    }

    private function isTemplateEnabled(string $templateKey): bool
    {
        try {
            return EmailTemplate::isEnabled($templateKey);
        } catch (Throwable $e) {
            Log::warning("Could not check email template [{$templateKey}] flag; defaulting to enabled.", [
                'error' => $e->getMessage(),
            ]);

            return true;
        }
    }

    private function frontendUrl(string $path): string
    {
        $base = rtrim((string) config('app.frontend_url', 'http://localhost:5173'), '/');

        return $base.'/'.ltrim($path, '/');
    }

    private function signingKey(): string
    {
        $key = (string) config('app.key', '');

        return $key !== '' ? $key : hash('sha256', (string) config('app.name', 'Goodminton').'|fallback-dev-key');
    }

    private function base64UrlEncode(string $value): string
    {
        return rtrim(strtr(base64_encode($value), '+/', '-_'), '=');
    }

    private function base64UrlDecode(string $value): string
    {
        $remainder = strlen($value) % 4;
        if ($remainder > 0) {
            $value .= str_repeat('=', 4 - $remainder);
        }

        return (string) base64_decode(strtr($value, '-_', '+/'));
    }

    /**
     * @return array{ok: bool, status: string, message: string, user: ?User}
     */
    private function verifyResult(bool $ok, string $status, string $message, ?User $user = null): array
    {
        return compact('ok', 'status', 'message', 'user');
    }
}
