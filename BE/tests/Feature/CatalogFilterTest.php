<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\Subcategory;
use App\Models\User;
use Database\Seeders\CatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CatalogFilterTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(CatalogSeeder::class);
    }

    public function test_search_matches_vietnamese_with_or_without_accents_and_active_skus_only(): void
    {
        foreach (['  VỢT   YONEX ', 'yonex vot', 'Vot cau long yonex'] as $search) {
            $this->getJson('/api/products?'.http_build_query(['search' => $search]))
                ->assertOk()->assertJsonCount(2, 'data');
        }

        $product = Product::where('slug', 'vot-cau-long-yonex-astrox-77-pro')->firstOrFail();
        $this->getJson('/api/products?search=ax77p-xanh-3u')->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $product->id);
        $product->variants()->where('sku', 'AX77P-XANH-3U')->update(['is_active' => false]);
        $this->getJson('/api/products?search=ax77p-xanh-3u')->assertJsonCount(0, 'data');
        $this->getJson('/api/products?search=%25')->assertJsonCount(0, 'data');
        $this->getJson('/api/products?search=Astrox&limit=1')
            ->assertJsonPath('data.0.default_variant.sku', 'AX77P-XANH-4U')
            ->assertJsonPath('data.0.default_variant.size.value', '4U');
        $this->getJson('/api/products?limit=1')->assertJsonPath('data.0.total_stock', 30);
    }

    public function test_combined_filters_use_sale_price_inclusive_and_paginate_sorted_results(): void
    {
        $filters = '/api/products?category=vot-cau-long&brand=yonex,victor&play_style=attack&sale_only=1&sort=price_asc';
        $this->getJson($filters.'&per_page=1&page=2')
            ->assertOk()->assertJsonPath('meta.total', 2)->assertJsonPath('meta.last_page', 2)
            ->assertJsonPath('data.0.price', 3501000)->assertJsonPath('data.0.brand.slug', 'yonex');
        $this->getJson($filters.'&min_price=2860000&max_price=2860000&search=ryuga')
            ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.play_style', 'attack')
            ->assertJsonPath('data.0.brand.slug', 'victor');
        $this->getJson($filters.'&max_price=2859999')->assertJsonCount(0, 'data');
        $this->getJson('/api/products?play_style=defense')->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.subcategory.slug', 'vot-thien-thu');
        $this->getJson('/api/products?play_style=balanced')->assertJsonCount(0, 'data');
        $this->getJson('/api/products?play_style=other')->assertUnprocessable();
        $this->getJson('/api/products?min_price=10&max_price=5')->assertUnprocessable();
        $this->getJson('/api/products?min_price=-1')->assertUnprocessable();
    }

    public function test_admin_can_assign_rename_and_clear_a_style_for_an_entire_subcategory(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        $sub = Subcategory::where('slug', 'vot-thien-cong')->firstOrFail();
        $product = $sub->products()->firstOrFail();
        $url = '/api/admin/subcategories/'.$sub->id;
        $this->putJson($url, ['name' => $sub->name, 'play_style' => 'bad'])->assertUnprocessable();
        $this->putJson($url, ['name' => $sub->name, 'play_style' => 'balanced'])
            ->assertOk()->assertJsonPath('data.play_style', 'balanced');
        $this->putJson($url, ['name' => 'Vợt đa năng'])->assertOk()->assertJsonPath('data.play_style', 'balanced');
        $this->getJson('/api/products?play_style=balanced&subcategory=vot-da-nang')->assertJsonCount(2, 'data');
        $this->getJson('/api/products/'.$product->slug)->assertOk()->assertJsonPath('data.play_style', 'balanced');
        $this->putJson($url, ['name' => 'Vợt đa năng', 'play_style' => null])->assertJsonPath('data.play_style', null);
        $this->getJson('/api/products?play_style=balanced')->assertJsonCount(0, 'data');
    }

    public function test_hidden_categories_are_excluded_from_filters_details_related_and_brand_counts(): void
    {
        $sub = Subcategory::where('slug', 'vot-thien-cong')->firstOrFail();
        $sub->update(['is_visible' => false]);
        $sub->category->update(['is_visible' => false]);
        $this->getJson('/api/products?play_style=attack')->assertJsonCount(0, 'data');
        $this->getJson('/api/products/'.$sub->products()->firstOrFail()->id)->assertNotFound();
        $other = Product::where('slug', 'giay-yonex-comfort-z3-wide')->firstOrFail();
        $related = $this->getJson('/api/products/'.$other->id)->assertOk()->json('data.related_products');
        $this->assertNotContains('vot-cau-long', array_column(array_column($related, 'category'), 'slug'));
        $brands = collect($this->getJson('/api/brands')->assertOk()->json('data'));
        $this->assertSame(2, $brands->firstWhere('slug', 'yonex')['products_count']);
    }
}
