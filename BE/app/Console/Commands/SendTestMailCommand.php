<?php

namespace App\Console\Commands;

use App\Models\Order;
use App\Models\User;
use App\Services\MailService;
use Illuminate\Console\Command;

class SendTestMailCommand extends Command
{
    protected $signature = 'mail:test
        {to=test@goodminton.vn : Email người nhận test}
        {--type=all : Loại mail: all | verify | order | status | reset}';

    protected $description = 'Gửi email HTML mẫu qua Mailtrap Sandbox để kiểm thử và chụp ảnh báo cáo';

    public function handle(MailService $mail): int
    {
        $to = (string) $this->argument('to');
        $type = strtolower((string) $this->option('type'));
        $mailer = $mail->resolveMailer();

        $this->info("Mailer đang dùng: {$mailer} | Người nhận: {$to}");

        $fakeUser = new User([
            'name' => 'Nguyễn Minh Tuấn',
            'email' => $to,
        ]);
        $fakeUser->id = 999;

        $fakeOrder = new Order([
            'recipient_name' => 'Nguyễn Minh Tuấn',
            'recipient_email' => $to,
            'shipping_address' => '48 Cao Thắng, Hải Châu, Đà Nẵng',
            'subtotal' => 2850000,
            'shipping_fee' => 0,
            'discount_amount' => 150000,
            'total_amount' => 2700000,
            'status' => 'shipping',
            'carrier' => 'Giao Hàng Nhanh',
            'tracking_code' => 'GHN-GM2026',
            'customer_note' => 'Căng cước BG65 Ti 11kg',
        ]);
        $fakeOrder->id = 123;
        $fakeOrder->setRelation('items', collect([
            (object) [
                'product_name' => 'Vợt cầu lông Yonex Astrox 77 Pro',
                'variant_summary' => '4U · Xanh đen',
                'quantity' => 1,
                'unit_price' => 2850000,
                'line_total' => 2850000,
            ],
        ]));

        $jobs = [
            'verify' => fn (): bool => $mail->sendEmailVerification($fakeUser),
            'order' => fn (): bool => $mail->sendOrderConfirmation($fakeOrder),
            'status' => fn (): bool => $mail->sendOrderStatusChanged($fakeOrder, 'confirmed', 'Đơn hàng đã đóng gói xong và bàn giao cho đơn vị vận chuyển.'),
            'reset' => fn (): bool => $mail->sendPasswordReset($fakeUser, '482910', 15),
        ];

        $targets = $type === 'all' ? array_keys($jobs) : [$type];

        foreach ($targets as $idx => $key) {
            if (! isset($jobs[$key])) {
                $this->error("Loại mail không hợp lệ: {$key}");

                return self::FAILURE;
            }

            // Avoid Mailtrap Sandbox free-plan rate limit (emails/sec)
            if ($idx > 0) {
                sleep(3);
            }

            $ok = $jobs[$key]();
            $this->line($ok ? "  [OK]   {$key}" : "  [FAIL] {$key}");
        }

        return self::SUCCESS;
    }
}
