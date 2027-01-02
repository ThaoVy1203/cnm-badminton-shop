<?php

namespace Tests\Feature;

use App\Models\Product;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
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

    public function test_comparison_uses_catalog_data_in_requested_order(): void
    {
        $this->seed(DatabaseSeeder::class);
        $ids = Product::whereIn('id', [1, 2])->orderByDesc('id')->pluck('id');
        $text = json_encode(['reply' => 'So sánh', 'product_ids' => $ids]);
        Http::fake(['*' => Http::response(['candidates' => [['content' => ['parts' => [['text' => $text]]]]]])]);
        $this->postJson('/api/chat', ['message' => 'So sánh Nanoflare 800 Pro và Astrox 77 Pro'])
            ->assertOk()->assertJsonCount(2, 'comparison')
            ->assertJsonPath('comparison.1.Giá bán', '3.501.000 ₫')
            ->assertJsonPath('products.1.id', 1);
    }

    public function test_attachment_only_search_forwards_bytes_to_gemini(): void
    {
        $parts = [['text' => '{"reply":"Tìm kiếm","product_ids":[]}']];
        Http::fake(['*' => Http::response(['candidates' => [['content' => ['parts' => $parts]]]])]);
        foreach (['image/png' => 'photo.png', 'application/pdf' => 'catalog.pdf'] as $mime => $name) {
            $file = UploadedFile::fake()->create($name, 100, $mime);
            $this->post('/api/chat', ['attachment' => $file], ['Accept' => 'application/json'])->assertOk();
            Http::assertSent(fn ($request) => $request['contents'][0]['parts'][1]['inlineData'] === [
                'mimeType' => $mime, 'data' => base64_encode($file->get()),
            ]);
        }
    }

    public function test_invalid_uploads_never_reach_gemini(): void
    {
        foreach ([UploadedFile::fake()->create('large.jpg', 2049), UploadedFile::fake()->create('bad.txt', 2)] as $file) {
            $this->post('/api/chat', ['attachment' => $file], ['Accept' => 'application/json'])->assertUnprocessable();
        }
        Http::assertNothingSent();
    }

    public function test_provider_errors_are_private(): void
    {
        Http::fake(['*' => Http::response('private error', 429)]);
        $this->postJson('/api/chat', ['message' => 'Hi'])->assertStatus(503)->assertDontSee('private error');
    }
}
