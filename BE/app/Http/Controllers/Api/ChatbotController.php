<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\Chatbot\ChatbotService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ChatbotController extends Controller
{
    public function send(Request $request, ChatbotService $chatbot): JsonResponse
    {
        $data = $request->validate([
            'message' => 'required_without:attachment|nullable|string|max:1000',
            'attachment' => 'sometimes|file|max:2048|mimetypes:image/jpeg,image/png,image/webp,application/pdf',
            'history' => 'sometimes|array|list|max:5',
            'history.*' => 'array:question,answer',
            'history.*.question' => 'required|string|max:1000',
            'history.*.answer' => 'required|string|max:2500',
        ]);
        $result = $chatbot->reply(
            $data['message'] ?? 'Tìm sản phẩm trong tệp này tại cửa hàng.',
            $data['history'] ?? [],
            $request->file('attachment'),
        );

        return $result === null
            ? response()->json(['message' => 'Trợ lý đang bận. Bạn vui lòng thử lại sau.'], 503)
            : response()->json($result);
    }
}
