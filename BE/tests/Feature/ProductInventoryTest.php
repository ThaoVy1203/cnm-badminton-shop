<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\Color;
use App\Models\Product;
use App\Models\Size;
use App\Models\Subcategory;
use App\Models\User;
use Database\Seeders\CatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProductInventoryTest extends TestCase
{
    use RefreshDatabase;

    private array $fields;

    private string $url;

    private string $publicUrl;

    private array $product;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
        $this->seed(CatalogSeeder::class);
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        $this->fields = [
            'name' => 'Vợt thi đấu',
            'brand_id' => Brand::firstOrFail()->id,
            'subcategory_id' => Subcategory::firstOrFail()->id,
            'price' => 1600000,
        ];
        $this->product = $this->postJson('/api/admin/products', $this->fields + [
            'stock_quantity' => 0,
            'images' => [UploadedFile::fake()->image('front.jpg'), UploadedFile::fake()->image('side.png')],
        ])->assertCreated()->assertJsonCount(2, 'data.images')->json('data');
        $this->url = '/api/admin/products/'.$this->product['id'];
        $this->publicUrl = '/api/products/'.$this->product['id'];
    }

    public function test_variant_stock_visibility_and_deletion_are_reflected_in_the_store(): void
    {
        $color = Color::firstOrFail();
        $size = Size::firstOrFail();
        $choice = ['color_id' => $color->id, 'size_id' => $size->id, 'stock_quantity' => 12];
        $added = $this->postJson($this->url.'/variants', $choice)->assertCreated()->json('data');
        $this->assertNotEmpty($added['sku']);
        $variantUrl = '/api/admin/variants/'.$added['id'];

        $this->getJson($this->publicUrl)->assertOk()
            ->assertJsonPath('data.default_variant.id', $added['id'])
            ->assertJsonPath('data.total_stock', 12)
            ->assertJsonPath('data.option_groups.0.options', ['Mặc định', $color->name])
            ->assertJsonPath('data.option_groups.1.options', ['Tiêu chuẩn', $size->value]);
        $this->putJson($variantUrl, [
            'sku' => 'sku-edited', 'stock_quantity' => 8, 'expected_stock_quantity' => 12,
            'is_active' => false, 'size_id' => null,
        ])->assertOk()->assertJsonPath('data.sku', 'SKU-EDITED')->assertJsonPath('data.size', null);
        $this->getJson($this->url)->assertJsonPath('data.total_stock', 8)
            ->assertJsonPath('data.available_stock', 0)->assertJsonPath('data.stock_status', 'out_of_stock');
        $this->getJson($this->publicUrl)->assertJsonCount(1, 'data.variants')
            ->assertJsonPath('data.in_stock', false);
        $this->putJson($variantUrl, ['is_active' => true])->assertOk();
        $this->getJson($this->publicUrl)->assertJsonPath('data.total_stock', 8);
        $this->deleteJson($variantUrl)->assertOk();
        $this->getJson($this->url)->assertJsonCount(1, 'data.variants')->assertJsonPath('data.total_stock', 0);
    }

    public function test_duplicate_invalid_and_outdated_changes_are_rejected(): void
    {
        $url = $this->url.'/variants';
        $this->postJson($url, ['stock_quantity' => 2])->assertUnprocessable();
        $this->postJson($url, ['sku' => strtolower($this->product['sku']), 'stock_quantity' => 3])
            ->assertUnprocessable()->assertJsonValidationErrors('sku');
        $this->postJson($url, ['stock_quantity' => -1])->assertUnprocessable();
        $this->postJson($url, ['stock_quantity' => 2147483648])->assertUnprocessable();
        $variant = $this->product['variants'][0]['id'];
        $this->putJson('/api/admin/variants/'.$variant, ['stock_quantity' => 9, 'expected_stock_quantity' => 0])->assertOk();
        $this->putJson('/api/admin/variants/'.$variant, ['stock_quantity' => 8, 'expected_stock_quantity' => 0])->assertConflict();
        $this->putJson($this->url, ['stock_quantity' => 8, 'expected_stock_quantity' => 0, 'name' => 'Stale'] + $this->fields)
            ->assertConflict();
        $this->getJson($this->url)->assertJsonPath('data.total_stock', 9)->assertJsonPath('data.name', $this->fields['name']);
    }

    public function test_gallery_append_change_primary_delete_and_fallback(): void
    {
        $url = $this->url.'/images';
        $front = $this->product['images'][0];
        $side = $this->product['images'][1];
        $this->postJson($url, ['images' => [
            UploadedFile::fake()->image('extra.jpg'), UploadedFile::fake()->image('extra2.png'),
        ]])->assertCreated();
        $this->getJson($this->publicUrl)->assertJsonPath('data.primary_image', $front['image_url'])->assertJsonCount(4, 'data.images');
        $this->patchJson($url.'/'.$side['id'].'/primary')->assertOk();
        $this->getJson($this->publicUrl)->assertJsonPath('data.primary_image', $side['image_url'])
            ->assertJsonPath('data.images.0.id', $side['id']);
        $this->deleteJson($url.'/'.$side['id'])->assertOk();
        $this->get($side['image_url'])->assertNotFound();
        $images = $this->getJson($this->publicUrl)->assertJsonPath('data.primary_image', $front['image_url'])
            ->assertJsonCount(3, 'data.images')->json('data.images');
        $this->assertCount(1, array_filter($images, fn ($image) => $image['is_primary']));
        foreach ($images as $image) {
            $this->deleteJson($url.'/'.$image['id'])->assertOk();
        }
        $this->getJson($this->publicUrl)->assertJsonPath('data.primary_image', null)->assertJsonCount(0, 'data.images');
        $this->assertSame([], Storage::disk('public')->allFiles());
        $this->postJson($url, ['images' => [UploadedFile::fake()->image('new.jpg')]])->assertCreated();
        $this->getJson($this->publicUrl)->assertJsonPath('data.images.0.is_primary', true);
    }

    public function test_invalid_batches_and_wrong_product_ids_cannot_modify_the_gallery(): void
    {
        $url = $this->url.'/images';
        $this->postJson($url, ['images' => []])->assertUnprocessable();
        $this->postJson($url, ['images' => [
            UploadedFile::fake()->image('valid.jpg'), UploadedFile::fake()->create('file.pdf', 20),
        ]])->assertUnprocessable();
        $this->postJson($url, ['images' => [UploadedFile::fake()->image('large.jpg')->size(4097)]])
            ->assertUnprocessable();
        $this->postJson($url, ['images' => array_fill(0, 11, UploadedFile::fake()->image('many.jpg'))])
            ->assertUnprocessable();
        $other = Product::whereKeyNot($this->product['id'])->firstOrFail();
        $wrong = '/api/admin/products/'.$other->id.'/images/'.$this->product['images'][1]['id'];
        $this->patchJson($wrong.'/primary')->assertNotFound();
        $this->deleteJson($wrong)->assertNotFound();
        $this->getJson($this->url)->assertJsonCount(2, 'data.images');
        $this->assertCount(2, Storage::disk('public')->allFiles());
    }

    public function test_customers_cannot_manage_stock_or_gallery_images(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $variant = '/api/admin/variants/'.$this->product['variants'][0]['id'];
        $image = $this->url.'/images/'.$this->product['images'][0]['id'];
        $this->postJson($this->url.'/variants')->assertForbidden();
        $this->putJson($variant, ['stock_quantity' => 9])->assertForbidden();
        $this->deleteJson($variant)->assertForbidden();
        $this->postJson($this->url.'/images')->assertForbidden();
        $this->patchJson($image.'/primary')->assertForbidden();
        $this->deleteJson($image)->assertForbidden();
    }
}
