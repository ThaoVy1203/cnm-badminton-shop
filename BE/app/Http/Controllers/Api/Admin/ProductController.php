<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductVariant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class ProductController extends Controller
{
    /**
     * List all products with stock KPIs and category filter options for admin.
     */
    public function index(Request $request): JsonResponse
    {
        $allProducts = Product::query()
            ->with([
                'brand',
                'subcategory.category',
                'primaryImage',
                'images' => fn ($q) => $q->orderByDesc('is_primary')->orderBy('id'),
                'variants' => fn ($q) => $q->with(['color', 'size'])->orderBy('id'),
            ])
            ->orderBy('id')
            ->get();

        $formattedAll = $allProducts->map(fn (Product $product): array => $this->formatProduct($product));

        $kpi = [
            'total' => $formattedAll->count(),
            'active' => $formattedAll->where('is_active', true)->count(),
            'in_stock' => $formattedAll->where('stock_status', 'in_stock')->count(),
            'low_stock' => $formattedAll->where('stock_status', 'low_stock')->count(),
            'out_of_stock' => $formattedAll->where('stock_status', 'out_of_stock')->count(),
        ];

        $search = Str::lower(trim((string) $request->query('search', '')));
        $categoryFilter = trim((string) $request->query('category_id', ''));
        $stockStatus = Str::lower(trim((string) $request->query('stock_status', 'all')));

        $filtered = $formattedAll->filter(function (array $item) use ($search, $categoryFilter, $stockStatus): bool {
            if ($search !== '') {
                $matchesName = str_contains(Str::lower($item['name']), $search);
                $matchesSku = str_contains(Str::lower($item['sku']), $search);
                $matchesBrand = str_contains(Str::lower((string) ($item['brand']['name'] ?? '')), $search);
                if (! $matchesName && ! $matchesSku && ! $matchesBrand) {
                    return false;
                }
            }

            if ($categoryFilter !== '' && $categoryFilter !== 'all') {
                if (ctype_digit($categoryFilter)) {
                    if (($item['category']['id'] ?? null) !== (int) $categoryFilter) {
                        return false;
                    }
                } elseif (($item['category']['slug'] ?? null) !== $categoryFilter) {
                    return false;
                }
            }

            if ($stockStatus !== '' && $stockStatus !== 'all' && $item['stock_status'] !== $stockStatus) {
                return false;
            }

            return true;
        });

        $categories = Category::query()
            ->orderBy('id')
            ->get(['id', 'name', 'slug']);

        return response()->json([
            'data' => $filtered->values()->all(),
            'kpi' => $kpi,
            'categories' => $categories->map(fn (Category $cat): array => [
                'id' => $cat->id,
                'name' => $cat->name,
                'slug' => $cat->slug,
            ])->values()->all(),
        ]);
    }

    /**
     * Show detailed product record including gallery images and variants for admin.
     */
    public function show(int $id): JsonResponse
    {
        $product = Product::query()
            ->with([
                'brand',
                'subcategory.category',
                'primaryImage',
                'images' => fn ($q) => $q->orderByDesc('is_primary')->orderBy('id'),
                'variants' => fn ($q) => $q->with(['color', 'size'])->orderBy('id'),
            ])
            ->find($id);

        if (! $product) {
            return response()->json([
                'message' => 'Không tìm thấy sản phẩm.',
            ], 404);
        }

        return response()->json([
            'data' => $this->formatProduct($product),
        ]);
    }

    /**
     * Format product for admin management views.
     *
     * @return array<string, mixed>
     */
    private function formatProduct(Product $product): array
    {
        $primaryImage = $product->primaryImage ?? $product->images->first();
        $variants = $product->variants;
        $totalStock = (int) $variants->sum('stock_quantity');

        $stockStatus = $totalStock <= 0
            ? 'out_of_stock'
            : ($totalStock < 10 ? 'low_stock' : 'in_stock');

        $colors = $variants
            ->map(fn (ProductVariant $v): ?array => $v->color ? [
                'id' => $v->color->id,
                'name' => $v->color->name,
                'hex_code' => $v->color->hex_code,
            ] : null)
            ->filter()
            ->unique('id')
            ->values()
            ->all();

        $sizeValues = $variants
            ->map(fn (ProductVariant $v): ?string => $v->size?->value)
            ->filter()
            ->unique()
            ->values()
            ->all();

        $primarySku = $variants->first()?->sku ?: sprintf('PRD-%03d', $product->id);
        $category = $product->subcategory?->category;

        return [
            'id' => $product->id,
            'sku' => $primarySku,
            'name' => $product->name,
            'slug' => $product->slug,
            'brand' => $product->brand ? [
                'id' => $product->brand->id,
                'name' => $product->brand->name,
                'slug' => $product->brand->slug,
            ] : null,
            'category' => $category ? [
                'id' => $category->id,
                'name' => $category->name,
                'slug' => $category->slug,
            ] : null,
            'subcategory' => $product->subcategory ? [
                'id' => $product->subcategory->id,
                'name' => $product->subcategory->name,
                'slug' => $product->subcategory->slug,
            ] : null,
            'price' => (int) $product->price,
            'sale_price' => $product->sale_price,
            'discount_percent' => $product->discount_percent,
            'sold_count' => (int) $product->sold_count,
            'total_stock' => $totalStock,
            'stock_status' => $stockStatus,
            'colors' => $colors,
            'size_label' => $sizeValues !== [] ? implode(' / ', $sizeValues) : 'Tiêu chuẩn',
            'warranty_months' => $product->warranty_months,
            'warranty_note' => $product->warranty_note,
            'description' => $product->description,
            'highlight_summary' => $product->highlight_summary,
            'highlights' => $product->highlights ?? [],
            'specs' => $product->specs ?? [],
            'rating_avg' => (float) $product->rating_avg,
            'review_count' => (int) $product->review_count,
            'is_active' => (bool) $product->is_active,
            'primary_image' => $primaryImage?->image_url,
            'primary_image_name' => $primaryImage ? basename((string) $primaryImage->image_url) : null,
            'images' => $product->images->map(fn ($img): array => [
                'id' => $img->id,
                'image_url' => $img->image_url,
                'alt_text' => $img->alt_text ?? $product->name,
                'is_primary' => (bool) $img->is_primary,
            ])->values()->all(),
            'variants' => $variants->map(fn (ProductVariant $v): array => [
                'id' => $v->id,
                'sku' => $v->sku,
                'stock_quantity' => (int) $v->stock_quantity,
                'is_active' => (bool) $v->is_active,
                'color' => $v->color ? [
                    'id' => $v->color->id,
                    'name' => $v->color->name,
                    'hex_code' => $v->color->hex_code,
                ] : null,
                'size' => $v->size ? [
                    'id' => $v->size->id,
                    'group' => $v->size->group,
                    'value' => $v->size->value,
                ] : null,
            ])->values()->all(),
        ];
    }
}
