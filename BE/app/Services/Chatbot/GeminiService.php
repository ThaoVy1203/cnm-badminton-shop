<?php

namespace App\Services\Chatbot;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class GeminiService
{
    /** @param list<array{question:string, answer:string}> $history */
    public function generateReply(string $instructions, string $message, array $history = [], ?UploadedFile $attachment = null): ?string
    {
        $key = config('services.gemini.key');
        $model = config('services.gemini.model');
        if (blank($key) || blank($model)) {
            return null;
        }

        $contents = [];
        foreach ($history as $turn) {
            $contents[] = ['role' => 'user', 'parts' => [['text' => $turn['question']]]];
            $contents[] = ['role' => 'model', 'parts' => [['text' => $turn['answer']]]];
        }
        $parts = [['text' => $message]];
        // Chỉ gửi nội dung tệp ở lượt hiện tại để không lặp lại dữ liệu nhị phân trong lịch sử.
        if ($attachment) {
            $parts[] = ['inlineData' => [
                'mimeType' => $attachment->getMimeType(),
                'data' => base64_encode($attachment->get()),
            ]];
        }
        $contents[] = ['role' => 'user', 'parts' => $parts];

        try {
            $response = Http::withHeaders(['x-goog-api-key' => $key])
                ->withoutRedirecting()->connectTimeout(5)->timeout(25)
                ->post("https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent", [
                    'systemInstruction' => ['parts' => [['text' => $instructions]]],
                    'contents' => $contents,
                    'generationConfig' => [
                        'responseMimeType' => 'application/json',
                        'responseSchema' => [
                            'type' => 'OBJECT',
                            'properties' => [
                                'reply' => ['type' => 'STRING'],
                                'product_ids' => ['type' => 'ARRAY', 'items' => ['type' => 'INTEGER']],
                            ],
                            'required' => ['reply', 'product_ids'],
                        ],
                    ],
                ]);
        } catch (ConnectionException) {
            Log::warning('Gemini connection failed');

            return null;
        }

        if (! $response->successful()) {
            Log::warning('Gemini request failed', ['status' => $response->status()]);

            return null;
        }

        $text = collect($response->json('candidates.0.content.parts', []))
            ->reject(fn ($part): bool => (bool) data_get($part, 'thought'))
            ->pluck('text')->implode('');

        return filled($text) ? trim($text) : null;
    }
}
