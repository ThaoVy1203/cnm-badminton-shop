<?php

namespace App\Services\Chatbot;

class ChatbotService
{
    public function __construct(private GeminiService $gemini) {}

    /** @return array{reply: string, products: array}|null */
    public function reply(string $message): ?array
    {
        $instructions = 'Bạn là trợ lý Badminton Shop. Trả lời ngắn gọn bằng tiếng Việt về cầu lông và cách chọn dụng cụ. '
            .'Hỏi thêm về ngân sách, trình độ hoặc lối chơi khi cần. Hiện chưa có dữ liệu cửa hàng, '
            .'không khẳng định giá, tồn kho, chính sách hay thông tin đơn hàng. Không hỏi thông tin nhạy cảm.';
        $text = $this->gemini->generateReply($instructions, $message);

        return $text === null ? null : ['reply' => $text, 'products' => []];
    }
}
