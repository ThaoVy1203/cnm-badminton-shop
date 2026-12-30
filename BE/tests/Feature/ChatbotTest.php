<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class ChatbotTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        config(['services.gemini.key' => 'fake-key']);
        Http::preventStrayRequests();
    }

    public function test_chat_returns_only_public_text(): void
    {
        $parts = [['thought' => true, 'text' => 'hidden'], ['text' => 'Xin chào']];
        Http::fake(['*' => Http::response(['candidates' => [['content' => ['parts' => $parts]]]])]);
        $this->postJson('/api/chat', ['message' => 'Hi'])->assertOk()
            ->assertExactJson(['reply' => 'Xin chào', 'products' => []]);
    }

    public function test_invalid_messages_are_rejected(): void
    {
        foreach ([' ', str_repeat('a', 1001)] as $message) {
            $this->postJson('/api/chat', compact('message'))->assertUnprocessable();
        }
    }

    public function test_provider_errors_are_private(): void
    {
        Http::fake(['*' => Http::response('private error', 429)]);
        $this->postJson('/api/chat', ['message' => 'Hi'])->assertStatus(503)->assertDontSee('private error');
    }
}
