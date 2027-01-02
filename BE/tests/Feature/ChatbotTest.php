<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Services\Chatbot\ProductSearchService;
use App\Services\Chatbot\SearchCriteria;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\ExtendedCatalogSeeder;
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

    public function test_price_ranges_and_vietnamese_shorthand(): void
    {
        foreach ([
            'vợt từ 1 đến 2 triệu' => [1000000, 2000000],
            'giày 750k - 1,5 triệu' => [750000, 1500000],
            'dưới 1tr5' => [0, 1499999],
            'giày size 42 ngân sách 900k' => [0, 900000],
            'vợt 4U 2 triệu' => [0, 2000000],
            'tối đa 3.501.000' => [0, 3501000],
            'trên 500 nghìn' => [500001, PHP_INT_MAX],
        ] as $query => $expected) {
            $filters = SearchCriteria::parse($query, []);
            $this->assertSame($expected, $filters['budget'], $query);
            $this->assertArrayNotHasKey('color', $filters);
        }
    }

    public function test_size_and_color_must_match_one_active_variant(): void
    {
        $this->seed(DatabaseSeeder::class);
        $search = app(ProductSearchService::class);
        $this->assertFalse($search->candidates('Vợt Yonex màu đen 3U')->has(2));
        $this->assertTrue($search->candidates('Tìm vợt Yonex màu đen 4U')->has(2));
        Product::findOrFail(2)->variants()->where('sku', 'NF800P-DEN-4U')->update(['is_active' => false]);
        $this->assertFalse($search->candidates('Vợt Yonex màu đen 4U')->has(2));
    }

    public function test_product_selection_and_follow_up_filters(): void
    {
        $this->seed(DatabaseSeeder::class);
        $this->seed(ExtendedCatalogSeeder::class);
        $search = app(ProductSearchService::class);
        $this->assertSame([17, 18], $search->candidates('Tìm giày Mizuno size 42')->keys()->sort()->values()->all());
        $this->assertSame('quan-can', $search->candidates('quấn cán vợt')->first()->subcategory->slug);
        $this->assertSame('vot-thien-thu', $search->candidates('vợt phòng thủ')->first()->subcategory->slug);
        $this->assertSame(11, $search->candidates('Yonex Astrox 100ZZ')->first()->id);
        $history = [['question' => 'Tìm vợt Yonex', 'answer' => "Thử mẫu này\nVợt cầu lông Yonex Astrox 77 Pro (1 VND)"]];
        $cheaper = $search->candidates('Mẫu nào rẻ hơn?', $history);
        $this->assertNotEmpty($cheaper);
        foreach ($cheaper as $product) {
            $this->assertSame('Yonex', $product->brand->name);
            $this->assertSame('vot-cau-long', $product->subcategory->category->slug);
            $this->assertLessThan(3501000, $product->sale_price);
        }
        $this->assertTrue($search->candidates('Giày Mizuno', $history)->has(17));
        $this->assertFalse($search->candidates('Có 4U không?', $history)->has(7));
        $comparison = $search->candidates('So sánh quần Beyono QPK01 Nam Đen và Beyono QPK01 Nam Trắng');
        $this->assertTrue($comparison->has(35) && $comparison->has(36));
        $this->assertLessThanOrEqual(8, $search->candidates('vợt')->count());
        $this->assertTrue($search->candidates('Tìm sản phẩm trong tệp này tại cửa hàng.', $history, true)->has(36));
    }

    public function test_impossible_size_avoids_gemini_request(): void
    {
        $this->seed(DatabaseSeeder::class);
        $this->postJson('/api/chat', ['message' => 'Giày size 99'])->assertOk()->assertJsonCount(0, 'products');
        Http::assertNothingSent();
    }

    public function test_provider_errors_are_private(): void
    {
        Http::fake(['*' => Http::response('private error', 429)]);
        $this->postJson('/api/chat', ['message' => 'Hi'])->assertStatus(503)->assertDontSee('private error');
    }
}
