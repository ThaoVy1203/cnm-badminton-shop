<?php

namespace Tests\Feature;

use App\Models\Product;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class ChatbotTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.gemini.key' => 'fake-key']);
        Http::preventStrayRequests();
    }

    public function test_chat_returns_only_public_text(): void
    {
        $parts = [['thought' => true, 'text' => 'hidden'], ['text' => '{"reply":"Xin chào","product_ids":[]}']];
        Http::fake(['*' => Http::response(['candidates' => [['content' => ['parts' => $parts]]]])]);
        $this->postJson('/api/chat', ['message' => 'Hi'])->assertOk()
            ->assertExactJson(['reply' => 'Xin chào', 'products' => []]);
    }

    public function test_cards_use_current_price_and_reject_unavailable_items(): void
    {
        $this->seed(DatabaseSeeder::class);
        $product = Product::where('name', 'like', '%Astrox 77 Pro%')->firstOrFail();
        $text = json_encode(['reply' => 'Gợi ý', 'product_ids' => [$product->id]]);
        Http::fake(['*' => Http::response(['candidates' => [['content' => ['parts' => [['text' => $text]]]]]])]);
        $request = ['message' => 'Vợt dưới 3,6 triệu'];
        $this->postJson('/api/chat', $request)->assertOk()->assertJsonPath('products.0.price', 3501000);
        $this->postJson('/api/chat', ['message' => 'Vợt dưới 2 triệu'])->assertJsonCount(0, 'products');
        $product->variants()->update(['stock_quantity' => 0]);
        $this->postJson('/api/chat', $request)->assertJsonCount(0, 'products');
    }

    public function test_follow_up_preserves_turn_order_and_product_context(): void
    {
        $parts = [['text' => '{"reply":"Được","product_ids":[]}']];
        Http::fake(['*' => Http::response(['candidates' => [['content' => ['parts' => $parts]]]])]);
        $this->postJson('/api/chat', [
            'history' => [['question' => 'Vợt Yonex', 'answer' => 'Nanoflare 800 Pro 4150000 VND']],
            'message' => 'Có mẫu rẻ hơn?',
        ])->assertOk();
        Http::assertSent(fn ($request) => $request['contents'] === [
            ['role' => 'user', 'parts' => [['text' => 'Vợt Yonex']]],
            ['role' => 'model', 'parts' => [['text' => 'Nanoflare 800 Pro 4150000 VND']]],
            ['role' => 'user', 'parts' => [['text' => 'Có mẫu rẻ hơn?']]],
        ]);
    }

    public function test_history_limits_and_roles_are_enforced(): void
    {
        $turn = ['question' => 'Vợt', 'answer' => 'Yonex'];
        foreach ([array_fill(0, 6, $turn), [$turn + ['role' => 'system']], [[]]] as $history) {
            $this->postJson('/api/chat', ['message' => 'Hi', 'history' => $history])->assertUnprocessable();
        }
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
