<?php

namespace Tests\Feature;

use App\Models\Subcategory;
use App\Models\User;
use Database\Seeders\CatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CategoryCrudTest extends TestCase
{
    use RefreshDatabase;

    public function test_only_admins_can_manage_categories(): void
    {
        $this->getJson('/api/admin/categories')->assertUnauthorized();
        Sanctum::actingAs(User::factory()->create());
        $this->postJson('/api/admin/categories', ['name' => 'Vợt'])->assertForbidden();
        $this->putJson('/api/admin/subcategories/1', ['name' => 'Vợt'])->assertForbidden();
        $this->deleteJson('/api/admin/categories/1')->assertForbidden();
    }

    public function test_category_and_children_can_be_edited_hidden_and_deleted(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        $id = $this->postJson('/api/admin/categories', [
            'name' => 'Túi & Balo',
            'slug' => 'tui-balo',
            'description' => 'Phụ kiện',
        ])->assertCreated()->json('data.id');

        $url = "/api/admin/categories/{$id}";
        $this->putJson($url, ['name' => 'Túi & Balo', 'is_visible' => false])
            ->assertOk()->assertJsonPath('data.slug', 'tui-balo')
            ->assertJsonPath('data.description', 'Phụ kiện');
        $this->getJson('/api/categories')->assertJsonCount(0, 'data');
        $this->putJson($url, ['name' => 'Túi vợt', 'is_visible' => true])
            ->assertOk()->assertJsonPath('data.name', 'Túi vợt');

        $subId = $this->postJson("{$url}/subcategories", [
            'name' => 'Túi đơn', 'is_visible' => false,
        ])->assertCreated()->json('data.id');
        $child = "/api/admin/subcategories/{$subId}";
        $this->putJson($child, ['name' => 'Túi đôi'])
            ->assertOk()->assertJsonPath('data.is_visible', false);
        $this->getJson($url)->assertOk()->assertJsonPath('data.subcategories.0.name', 'Túi đôi');
        $this->getJson('/api/categories')->assertJsonCount(0, 'data.0.subcategories');
        $this->putJson($child, ['name' => 'Túi đôi', 'is_visible' => true])->assertOk();
        $this->getJson('/api/categories')->assertJsonPath('data.0.subcategories.0.name', 'Túi đôi');

        $this->deleteJson($child)->assertOk();
        $this->deleteJson($child)->assertNotFound();
        $this->deleteJson($url)->assertOk();
        $this->getJson($url)->assertNotFound();
    }

    public function test_invalid_input_is_rejected_and_slug_suffixes_fit_the_column(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        $url = '/api/admin/categories';
        $this->postJson($url, ['name' => '  ', 'image_url' => str_repeat('a', 256)])
            ->assertUnprocessable()->assertJsonValidationErrors(['name', 'image_url']);
        $this->postJson($url, [
            'name' => 'Ảnh lỗi', 'image' => UploadedFile::fake()->image('large.jpg')->size(4097),
        ])->assertUnprocessable()->assertJsonValidationErrors('image');

        $name = str_repeat('a', 255);
        $id = $this->postJson($url, ['name' => $name])->assertCreated()->json('data.id');
        $this->postJson($url, ['name' => $name])->assertCreated()
            ->assertJsonPath('data.slug', str_repeat('a', 253).'-1');
        $this->postJson("{$url}/{$id}/subcategories", ['name' => ' '])
            ->assertUnprocessable()->assertJsonValidationErrors('name');
    }

    public function test_upload_replacement_and_deletion_only_remove_unused_category_images(): void
    {
        Storage::fake('public');
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        $created = $this->postJson('/api/admin/categories', [
            'name' => 'Giày', 'image' => UploadedFile::fake()->image('giay.jpg'),
        ])->assertCreated()->json('data');
        $firstPath = substr($created['image_url'], strlen('/storage/'));
        Storage::disk('public')->assertExists($firstPath);
        $this->get($created['image_url'])->assertOk()->assertHeader('Content-Type', 'image/jpeg');

        $url = '/api/admin/categories/'.$created['id'];
        $updated = $this->putJson($url, [
            'name' => 'Giày nam', 'image' => UploadedFile::fake()->image('nam.png'),
        ])->assertOk()->json('data');
        $nextPath = substr($updated['image_url'], strlen('/storage/'));
        Storage::disk('public')->assertMissing($firstPath)->assertExists($nextPath);
        $this->get($created['image_url'])->assertNotFound();

        $sharedId = $this->postJson('/api/admin/categories', [
            'name' => 'Giày nữ', 'image_url' => $updated['image_url'],
        ])->assertCreated()->json('data.id');
        $this->deleteJson($url)->assertOk();
        Storage::disk('public')->assertExists($nextPath);
        $this->deleteJson("/api/admin/categories/{$sharedId}")->assertOk();
        Storage::disk('public')->assertMissing($nextPath);

        Storage::disk('public')->put('products/racket.jpg', 'product');
        $otherId = $this->postJson('/api/admin/categories', [
            'name' => 'Vợt', 'image_url' => '/storage/products/racket.jpg',
        ])->assertCreated()->json('data.id');
        $this->deleteJson("/api/admin/categories/{$otherId}")->assertOk();
        Storage::disk('public')->assertExists('products/racket.jpg');
    }

    public function test_public_image_route_does_not_serve_private_files(): void
    {
        Storage::fake('local');
        Storage::fake('public');
        Storage::disk('local')->put('categories/private.jpg', 'private');
        $this->get('/storage/categories/private.jpg')->assertNotFound();
        $this->get('/private-storage/categories/private.jpg')->assertForbidden();
    }

    public function test_hidden_children_are_excluded_from_public_counts_but_still_protect_against_deletion(): void
    {
        $this->seed(CatalogSeeder::class);
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        $sub = Subcategory::query()->has('products')->firstOrFail();
        $category = $sub->category;
        $total = $category->products()->where('products.is_active', true)->count();
        $hidden = $sub->products()->where('is_active', true)->count();
        $this->putJson("/api/admin/subcategories/{$sub->id}", [
            'name' => $sub->name, 'is_visible' => false,
        ])->assertOk();
        $public = collect($this->getJson('/api/categories')->assertOk()->json('data'))
            ->firstWhere('id', $category->id);
        $this->assertSame($total - $hidden, $public['products_count']);
        $this->deleteJson("/api/admin/subcategories/{$sub->id}")->assertUnprocessable();
        $this->deleteJson("/api/admin/categories/{$category->id}")->assertUnprocessable();
        $this->assertDatabaseHas('categories', ['id' => $category->id]);
    }
}
