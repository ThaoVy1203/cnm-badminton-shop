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
        $data = $request->validate(['message' => 'required|string|max:1000']);
        $result = $chatbot->reply($data['message']);

        return $result === null
            ? response()->json(['message' => 'Trợ lý đang bận. Bạn vui lòng thử lại sau.'], 503)
            : response()->json($result);
    }
}
