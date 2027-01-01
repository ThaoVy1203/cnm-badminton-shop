<?php

namespace Database\Seeders;

use App\Models\AdminNotification;
use App\Models\EmailTemplate;
use App\Models\Order;
use App\Models\Product;
use App\Models\Review;
use App\Models\StoreSetting;
use App\Models\User;
use App\Models\UserNotification;
use Illuminate\Database\Seeder;

class AdminModulesSeeder extends Seeder
{
    /**
     * Seed default reviews, email templates, and store settings idempotently.
     */
    public function run(): void
    {
        $customer = User::query()->where('email', 'minhtuan@gmail.com')->first();

        $products = Product::query()
            ->whereIn('slug', [
                'vot-cau-long-yonex-astrox-77-pro',
                'giay-yonex-comfort-z3-wide',
                'vot-cau-long-yonex-nanoflare-800-pro',
                'balo-cau-long-victor-pro-tour',
            ])
            ->get()
            ->keyBy('slug');

        $demoReviews = [
            [
                'slug' => 'vot-cau-long-yonex-astrox-77-pro',
                'user_id' => $customer?->id,
                'author_name' => 'Nguyễn Minh Tuấn',
                'rating' => 5,
                'comment' => 'Vợt đánh rất đầm tay, shop căng cước BG65 Ti 11kg chuẩn xác, giao hàng nhanh trong ngày.',
                'status' => 'approved',
                'admin_reply' => 'Cảm ơn anh Tuấn đã tin tưởng ủng hộ Goodminton! Chúc anh có nhiều trận cầu hay.',
                'replied_at' => '2026-12-20 09:30:00',
            ],
            [
                'slug' => 'giay-yonex-comfort-z3-wide',
                'user_id' => null,
                'author_name' => 'Lê Quốc Bảo',
                'rating' => 4,
                'comment' => 'Đế giày bám sân thảm cực tốt, form hơi ôm nên bạn nào chân bè nên tăng nửa size nhé.',
                'status' => 'pending',
                'admin_reply' => null,
                'replied_at' => null,
            ],
            [
                'slug' => 'vot-cau-long-yonex-nanoflare-800-pro',
                'user_id' => null,
                'author_name' => 'Phạm Gia Huy',
                'rating' => 5,
                'comment' => 'Vợt nhẹ, phản tạt cực nhanh trên lưới, đóng gói hộp cứng rất cẩn thận.',
                'status' => 'approved',
                'admin_reply' => null,
                'replied_at' => null,
            ],
            [
                'slug' => 'balo-cau-long-victor-pro-tour',
                'user_id' => null,
                'author_name' => 'Trần Thu Hà',
                'rating' => 3,
                'comment' => 'Balo rộng rãi đựng được nhiều đồ, tuy nhiên dây đeo vai hơi cứng lúc mới dùng.',
                'status' => 'pending',
                'admin_reply' => null,
                'replied_at' => null,
            ],
        ];

        foreach ($demoReviews as $row) {
            $product = $products->get($row['slug']);
            if (! $product) {
                continue;
            }

            Review::updateOrCreate(
                [
                    'product_id' => $product->id,
                    'author_name' => $row['author_name'],
                ],
                [
                    'user_id' => $row['user_id'],
                    'rating' => $row['rating'],
                    'comment' => $row['comment'],
                    'status' => $row['status'],
                    'admin_reply' => $row['admin_reply'],
                    'replied_at' => $row['replied_at'],
                ]
            );
        }

        $defaultTemplates = [
            [
                'key' => 'order_confirm',
                'title' => 'Xác nhận đơn hàng mới',
                'description' => 'Gửi ngay sau khi đặt hàng / thanh toán thành công',
                'is_enabled' => true,
            ],
            [
                'key' => 'stringing_done',
                'title' => 'Thông báo hoàn tất căng cước & giao hàng',
                'description' => 'Gửi kèm mã vận đơn khi bàn giao vận chuyển',
                'is_enabled' => true,
            ],
            [
                'key' => 'password_reset',
                'title' => 'Khôi phục mật khẩu',
                'description' => 'Mã xác nhận đặt lại mật khẩu hiệu lực 15 phút',
                'is_enabled' => true,
            ],
        ];

        foreach ($defaultTemplates as $tpl) {
            EmailTemplate::updateOrCreate(
                ['key' => $tpl['key']],
                [
                    'title' => $tpl['title'],
                    'description' => $tpl['description'],
                    'is_enabled' => $tpl['is_enabled'],
                ]
            );
        }

        $defaultSettings = [
            'store_name' => 'Goodminton — Badminton Store',
            'hotline' => '19000311',
            'email' => 'goodmintonshop@gmail.com',
            'free_ship_threshold' => '1000000',
            'address' => '48 Cao Thắng, P.Hải Châu, TP.Đà Nẵng',
        ];

        foreach ($defaultSettings as $key => $value) {
            StoreSetting::updateOrCreate(
                ['key' => $key],
                ['value' => $value]
            );
        }

        $defaultNotifications = [
            [
                'type' => 'order_new',
                'title' => 'Đơn hàng mới đang chờ xác nhận',
                'message' => 'Có đơn hàng mới từ khách hàng cần xác nhận thông số căng cước và giao vận.',
                'target_tab' => 'orders',
                'target_sub_path' => null,
                'is_read' => false,
            ],
            [
                'type' => 'review_new',
                'title' => 'Có đánh giá mới chờ kiểm duyệt',
                'message' => '2 đánh giá sản phẩm mới từ khách hàng đang chờ duyệt hiển thị.',
                'target_tab' => 'reviews',
                'target_sub_path' => null,
                'is_read' => false,
            ],
            [
                'type' => 'system',
                'title' => 'Hệ thống mã giảm giá sẵn sàng',
                'message' => 'Mã ưu đãi GOOD10 (giảm 10%) đang hoạt động cho đơn hàng trực tuyến.',
                'target_tab' => 'coupons',
                'target_sub_path' => null,
                'is_read' => true,
            ],
        ];

        foreach ($defaultNotifications as $item) {
            AdminNotification::updateOrCreate(
                [
                    'type' => $item['type'],
                    'title' => $item['title'],
                ],
                [
                    'message' => $item['message'],
                    'target_tab' => $item['target_tab'],
                    'target_sub_path' => $item['target_sub_path'],
                    'is_read' => $item['is_read'],
                    'read_at' => $item['is_read'] ? now() : null,
                ]
            );
        }

        if ($customer) {
            $customerOrders = Order::query()
                ->where('user_id', $customer->id)
                ->orderByDesc('placed_at')
                ->limit(2)
                ->get();

            $latestOrder = $customerOrders->first();
            if ($latestOrder) {
                UserNotification::updateOrCreate(
                    [
                        'user_id' => $customer->id,
                        'target_order_code' => $latestOrder->code,
                        'category' => 'orders',
                    ],
                    [
                        'title' => "Cập nhật đơn hàng #{$latestOrder->code}",
                        'body' => 'Đơn hàng của bạn đang được hệ thống Goodminton theo dõi và xử lý.',
                        'is_read' => false,
                        'read_at' => null,
                    ]
                );
            }

            $secondOrder = $customerOrders->skip(1)->first();
            if ($secondOrder) {
                UserNotification::updateOrCreate(
                    [
                        'user_id' => $customer->id,
                        'target_order_code' => $secondOrder->code,
                        'category' => 'payment',
                    ],
                    [
                        'title' => "Thông tin thanh toán đơn hàng #{$secondOrder->code}",
                        'body' => 'Cảm ơn bạn đã đặt hàng tại Goodminton. Xem chi tiết thanh toán và tiến trình vận đơn tại đây.',
                        'is_read' => true,
                        'read_at' => now(),
                    ]
                );
            }
        }
    }
}
