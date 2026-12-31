<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\Color;
use App\Models\Product;
use App\Models\Subcategory;
use App\Models\User;
use Database\Seeders\CatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProductCrudTest extends TestCase
{
    use RefreshDatabase;

    private const PRODUCTS = '/api/admin/products';

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
        $this->seed(CatalogSeeder::class);
    }

    private function adminPayload(): array
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));

        return [
            'name' => 'Vợt cầu lông thử nghiệm',
            'brand_id' => Brand::firstOrFail()->id,
            'subcategory_id' => Subcategory::firstOrFail()->id,
            'price' => 1200000,
        ];
    }

    public function test_admin_endpoints_require_an_admin(): void
    {
        $this->getJson(self::PRODUCTS)->assertUnauthorized();
        Sanctum::actingAs(User::factory()->create());
        $this->postJson(self::PRODUCTS)->assertForbidden();
        $this->putJson(self::PRODUCTS.'/1')->assertForbidden();
        $this->deleteJson(self::PRODUCTS.'/1')->assertForbidden();
    }

    public function test_product_can_be_created_edited_hidden_and_deleted_with_its_images(): void
    {
        $fields = $this->adminPayload();
        $created = $this->postJson(self::PRODUCTS, $fields + [
            'image' => UploadedFile::fake()->image('main.jpg'),
            'stock_quantity' => 7,
            'sku' => 'test-vot',
            'discount_percent' => 15,
            'warranty_months' => 12,
            'warranty_note' => 'Bảo hành chính hãng',
            'description' => 'Vợt đôi',
            'highlight_summary' => 'Vung vợt nhanh',
            'highlights' => '["Trọng lượng nhẹ"]',
            'specs' => '[{"label":"Trọng lượng","value":"4U"}]',
        ])->assertCreated()
            ->assertJsonPath('data.sale_price', 1020000)
            ->assertJsonPath('data.sku', 'TEST-VOT')
            ->assertJsonPath('data.total_stock', 7)
            ->json('data');

        $url = self::PRODUCTS.'/'.$created['id'];
        $public = '/api/products/'.$created['id'];
        $this->getJson($url)->assertOk()->assertJsonPath('data.specs.0.value', '4U');
        $this->getJson($public)->assertOk();
        $fields['name'] = 'Vợt đôi mới';
        $fields['price'] = 1000000;
        $this->putJson($url, $fields + ['is_active' => false])->assertOk()
            ->assertJsonPath('data.sale_price', 850000)
            ->assertJsonPath('data.description', 'Vợt đôi')
            ->assertJsonPath('data.warranty_note', 'Bảo hành chính hãng')
            ->assertJsonPath('data.warranty_months', 12)
            ->assertJsonPath('data.highlight_summary', 'Vung vợt nhanh')
            ->assertJsonPath('data.highlights.0', 'Trọng lượng nhẹ')
            ->assertJsonPath('data.total_stock', 7);
        $this->getJson($public)->assertNotFound();

        $this->putJson($url, $fields + [
            'is_active' => true, 'discount_percent' => null, 'specs' => [], 'highlights' => [],
            'image_url' => $created['primary_image'],
        ])->assertOk()->assertJsonCount(1, 'data.images')->assertJsonPath('data.sale_price', 1000000)
            ->assertJsonCount(0, 'data.specs')->assertJsonCount(0, 'data.highlights');
        $this->getJson($public)->assertOk();
        $this->get($created['primary_image'])->assertOk();
        $this->deleteJson($url)->assertOk();
        $this->getJson($url)->assertNotFound();
        $this->getJson($public)->assertNotFound();
        $this->assertDatabaseMissing('product_variants', ['product_id' => $created['id']]);
        $this->assertDatabaseMissing('product_images', ['product_id' => $created['id']]);
        Storage::disk('public')->assertMissing(substr($created['primary_image'], strlen('/storage/')));
    }

    public function test_filters_and_edits_match_secondary_skus_without_overwriting_other_variants(): void
    {
        $fields = $this->adminPayload();
        $color = Color::firstOrFail()->id;
        $created = $this->postJson(self::PRODUCTS, $fields + [
            'variants' => [
                ['sku' => 'TEST-DEFAULT', 'stock_quantity' => 2],
                ['sku' => 'TEST-COLOR', 'color_id' => $color, 'stock_quantity' => 5],
            ],
        ])->assertCreated()->json('data');

        $url = self::PRODUCTS.'/'.$created['id'];
        $this->getJson(self::PRODUCTS.'?search=test-color&stock_status=low_stock')
            ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $created['id']);
        $this->putJson($url, ['color_id' => $color, 'price' => 1] + $fields)
            ->assertUnprocessable()->assertJsonValidationErrors('color_id');
        $this->getJson($url)->assertJsonPath('data.price', $fields['price']);
        $this->putJson($url, $fields + ['sku' => 'test-color'])
            ->assertUnprocessable()->assertJsonValidationErrors('sku');
        $this->putJson($url, $fields + ['stock_quantity' => 11, 'sku' => 'test-edit'])
            ->assertOk()->assertJsonPath('data.total_stock', 16)
            ->assertJsonPath('data.variants.0.sku', 'TEST-EDIT')
            ->assertJsonPath('data.variants.1.stock_quantity', 5);
    }

    public function test_invalid_input_does_not_leave_partial_products_or_files(): void
    {
        $fields = $this->adminPayload();
        $initial = Product::count();
        $this->postJson(self::PRODUCTS, [
            'price' => -1, 'stock_quantity' => -2, 'discount_percent' => 101,
            'brand_id' => -1, 'subcategory_id' => -1,
        ] + $fields)->assertUnprocessable()
            ->assertJsonValidationErrors(['price', 'stock_quantity', 'discount_percent', 'brand_id', 'subcategory_id']);
        $this->postJson(self::PRODUCTS, $fields + ['specs' => 'bad json'])
            ->assertUnprocessable()->assertJsonValidationErrors('specs');
        $this->postJson(self::PRODUCTS, $fields + [
            'variants' => [['stock_quantity' => 1], ['stock_quantity' => 2]],
        ])->assertUnprocessable()->assertJsonValidationErrors('variants');
        $this->postJson(self::PRODUCTS, $fields + [
            'image' => UploadedFile::fake()->image('invalid.jpg'),
            'variants' => [['sku' => 'AX77P-XANH-4U', 'stock_quantity' => 3]],
        ])->assertUnprocessable()->assertJsonValidationErrors('sku');
        $this->assertDatabaseCount('products', $initial);
        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_deleting_a_product_preserves_shared_and_unrelated_files(): void
    {
        $fields = $this->adminPayload();
        $first = $this->postJson(self::PRODUCTS, $fields + [
            'image' => UploadedFile::fake()->image('original.png'),
        ])->assertCreated()->json('data');
        $shared = $this->postJson(self::PRODUCTS, $fields + [
            'image_url' => $first['primary_image'],
        ])->assertCreated()->json('data');
        $this->assertNotSame($first['slug'], $shared['slug']);
        $this->deleteJson(self::PRODUCTS.'/'.$first['id'])->assertOk();
        $this->get($first['primary_image'])->assertOk();

        Storage::disk('public')->put('categories/demo.jpg', 'category');
        $this->putJson(self::PRODUCTS.'/'.$shared['id'], $fields + [
            'image_url' => '/storage/categories/demo.jpg',
        ])->assertOk();
        $this->deleteJson(self::PRODUCTS.'/'.$shared['id'])->assertOk();
        Storage::disk('public')->assertExists('categories/demo.jpg');
        $this->get($first['primary_image'])->assertNotFound();
    }
}
