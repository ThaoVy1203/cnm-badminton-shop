<?php

namespace App\Services\Chatbot;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class GeminiService
{
    public function generateReply(string $instructions, string $message): ?string
    {
        $key = config('services.gemini.key');
        $model = config('services.gemini.model');
        if (blank($key) || blank($model)) {
            return null;
        }

        try {
            $response = Http::withHeaders(['x-goog-api-key' => $key])
                ->withoutRedirecting()->connectTimeout(5)->timeout(25)
                ->post("https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent", [
                    'systemInstruction' => ['parts' => [['text' => $instructions]]],
                    'contents' => [['role' => 'user', 'parts' => [['text' => $message]]]],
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
