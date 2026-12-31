<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\StoreSetting;
use App\Support\PaginatesCollection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

class CatalogController extends Controller
{
    use PaginatesCollection;

    /**
     * Return public store settings (contact info & free-shipping threshold).
     */
    public function storeSettings(): JsonResponse
    {
        return response()->json([
            'data' => StoreSetting::publicConfig(),
        ]);
    }

    /**
     * List visible categories with their visible subcategories and active product counts.
     */
    public function categories(): JsonResponse
    {
        $categories = Category::query()
            ->where('is_visible', true)
            ->with([
                'subcategories' => fn ($query) => $query
                    ->where('is_visible', true)
                    ->orderBy('id'),
            ])
            ->withCount([
                'products' => fn ($query) => $query
                    ->where('products.is_active', true)
                    ->where('subcategories.is_visible', true),
            ])
            ->orderBy('id')
            ->get();

        return response()->json([
            'data' => $categories->map(fn (Category $category): array => [
                'id' => $category->id,
                'code' => $category->code,
                'name' => $category->name,
                'slug' => $category->slug,
                'description' => $category->description,
                'image_url' => $category->image_url,
                'is_visible' => (bool) $category->is_visible,
                'products_count' => (int) $category->products_count,
                'subcategories' => $category->subcategories->map(fn ($sub): array => [
                    'id' => $sub->id,
                    'name' => $sub->name,
                    'slug' => $sub->slug,
                ])->values()->all(),
            ])->values()->all(),
        ]);
    }

    /**
     * List active brands with active product counts.
     */
    public function brands(): JsonResponse
    {
        $brands = Brand::query()
            ->where('is_active', true)
            ->withCount([
                'products' => fn ($query) => $query->where('products.is_active', true),
            ])
            ->orderBy('id')
            ->get();

        return response()->json([
            'data' => $brands->map(fn (Brand $brand): array => [
                'id' => $brand->id,
                'name' => $brand->name,
                'slug' => $brand->slug,
                'products_count' => (int) $brand->products_count,
            ])->values()->all(),
        ]);
    }

    /**
     * List active products with category, brand, price, search, tab, and sorting filters.
     */
    public function products(Request $request): JsonResponse
    {
        $query = Product::query()
            ->where('is_active', true)
            ->whereHas('subcategory', fn ($sq) => $sq
                ->where('is_visible', true)
                ->whereHas('category', fn ($cq) => $cq->where('is_visible', true))
            )
            ->with([
                'brand',
                'subcategory.category',
                'primaryImage',
                'images' => fn ($q) => $q->orderByDesc('is_primary')->orderBy('id'),
                'variants' => fn ($q) => $q->where('is_active', true)->with(['color', 'size'])->orderBy('id'),
            ]);

        $categoryParam = trim((string) $request->query('category', ''));
        if ($categoryParam !== '' && $categoryParam !== 'all') {
            $query->whereHas('subcategory.category', function ($q) use ($categoryParam): void {
                if (ctype_digit($categoryParam)) {
                    $q->where('categories.id', (int) $categoryParam);
                } else {
                    $q->where('categories.slug', $categoryParam);
                }
            });
        }

        $subcategoryParam = trim((string) $request->query('subcategory', ''));
        if ($subcategoryParam !== '') {
            $query->whereHas('subcategory', function ($q) use ($subcategoryParam): void {
                if (ctype_digit($subcategoryParam)) {
                    $q->where('subcategories.id', (int) $subcategoryParam);
                } else {
                    $q->where('subcategories.slug', $subcategoryParam);
                }
            });
        }

        $brandParam = trim((string) $request->query('brand', ''));
        if ($brandParam !== '') {
            $brandTokens = array_values(array_filter(array_map(
                fn (string $item): string => Str::lower(trim($item)),
                explode(',', $brandParam),
            )));

            if ($brandTokens !== []) {
                $query->whereHas('brand', function ($q) use ($brandTokens): void {
                    $q->whereIn('slug', $brandTokens)
                        ->orWhere(function ($nameQuery) use ($brandTokens): void {
                            foreach ($brandTokens as $token) {
                                $nameQuery->orWhereRaw('LOWER(name) = ?', [$token]);
                            }
                        });
                });
            }
        }

        $search = Str::lower(trim((string) $request->query('search', '')));
        if ($search !== '') {
            $like = "%{$search}%";
            $query->where(function ($q) use ($like): void {
                $q->whereRaw('LOWER(name) LIKE ?', [$like])
                    ->orWhereRaw('LOWER(slug) LIKE ?', [$like])
                    ->orWhereHas('brand', fn ($bq) => $bq->whereRaw('LOWER(name) LIKE ?', [$like]))
                    ->orWhereHas('subcategory', fn ($sq) => $sq->whereRaw('LOWER(name) LIKE ?', [$like]))
                    ->orWhereHas('subcategory.category', fn ($cq) => $cq->whereRaw('LOWER(name) LIKE ?', [$like]));
            });
        }

        $tab = Str::lower(trim((string) $request->query('tab', '')));
        $saleOnly = filter_var($request->query('sale_only', false), FILTER_VALIDATE_BOOLEAN);

        if ($saleOnly || $tab === 'sale') {
            $query->whereNotNull('discount_percent')->where('discount_percent', '>', 0);
        }

        $products = $query->orderBy('id')->get();

        // Filter computed sale price in PHP so it works identically on PostgreSQL & SQLite.
        $minPrice = $request->query('min_price');
        if (is_numeric($minPrice)) {
            $minVal = (int) $minPrice;
            $products = $products->filter(fn (Product $p): bool => $p->sale_price >= $minVal);
        }

        $maxPrice = $request->query('max_price');
        if (is_numeric($maxPrice)) {
            $maxVal = (int) $maxPrice;
            $products = $products->filter(fn (Product $p): bool => $p->sale_price <= $maxVal);
        }

        $sort = Str::lower(trim((string) $request->query('sort', '')));
        if ($sort === '' && $tab === 'bestseller') {
            $sort = 'sold';
        } elseif ($sort === '' && $tab === 'new') {
            $sort = 'newest';
        }

        $products = match ($sort) {
            'price_asc' => $products->sortBy('sale_price'),
            'price_desc' => $products->sortByDesc('sale_price'),
            'rating' => $products->sortByDesc('rating_avg'),
            'sold' => $products->sortByDesc('sold_count'),
            'newest' => $products->sortByDesc('id'),
            default => $products->sortBy('id'),
        };

        $limit = $request->query('limit');
        if (is_numeric($limit) && (int) $limit > 0) {
            $limited = $products->take((int) $limit)->values();

            return response()->json([
                'data' => $limited->map(fn (Product $product): array => $this->formatProductSummary($product))->all(),
                'meta' => [
                    'current_page' => 1,
                    'last_page' => 1,
                    'per_page' => $limited->count(),
                    'total' => $products->count(),
                ],
            ]);
        }

        $paginated = $this->paginateCollection($products, $request, 12);

        return response()->json([
            'data' => $paginated['items']->map(fn (Product $product): array => $this->formatProductSummary($product))->all(),
            'meta' => $paginated['meta'],
        ]);
    }

    /**
     * Show full product details with gallery images, variants, specs, warranty, and related products.
     */
    public function productDetail(string $idOrSlug): JsonResponse
    {
        $product = Product::query()
            ->where('is_active', true)
            ->whereHas('subcategory', fn ($sq) => $sq
                ->where('is_visible', true)
                ->whereHas('category', fn ($cq) => $cq->where('is_visible', true))
            )
            ->when(
                ctype_digit($idOrSlug),
                fn ($q) => $q->where('id', (int) $idOrSlug),
                fn ($q) => $q->where('slug', $idOrSlug),
            )
            ->with([
                'brand',
                'subcategory.category',
                'primaryImage',
                'images' => fn ($q) => $q->orderByDesc('is_primary')->orderBy('id'),
                'variants' => fn ($q) => $q->where('is_active', true)->with(['color', 'size'])->orderBy('id'),
            ])
            ->first();

        if (! $product) {
            return response()->json([
                'message' => 'Không tìm thấy sản phẩm.',
            ], 404);
        }

        $categoryId = $product->subcategory?->category_id;

        $related = Product::query()
            ->where('is_active', true)
            ->where('id', '!=', $product->id)
            ->with([
                'brand',
                'subcategory.category',
                'primaryImage',
                'images' => fn ($q) => $q->orderByDesc('is_primary')->orderBy('id'),
                'variants' => fn ($q) => $q->where('is_active', true)->with(['color', 'size'])->orderBy('id'),
            ])
            ->orderByRaw(
                $categoryId
                    ? 'CASE WHEN EXISTS (SELECT 1 FROM subcategories WHERE subcategories.id = products.subcategory_id AND subcategories.category_id = ?) THEN 0 ELSE 1 END'
                    : 'id',
                $categoryId ? [$categoryId] : [],
            )
            ->orderByDesc('sold_count')
            ->limit(4)
            ->get();

        $summary = $this->formatProductSummary($product);

        return response()->json([
            'data' => array_merge($summary, [
                'highlight_summary' => $product->highlight_summary,
                'highlights' => $product->highlights ?? [],
                'specs' => $product->specs ?? [],
                'images' => $product->images->map(fn ($img): array => [
                    'id' => $img->id,
                    'image_url' => $img->image_url,
                    'alt_text' => $img->alt_text ?? $product->name,
                    'is_primary' => (bool) $img->is_primary,
                ])->values()->all(),
                'variants' => $product->variants->map(fn (ProductVariant $variant): array => $this->formatVariant($variant))->values()->all(),
                'related_products' => $related->map(fn (Product $item): array => $this->formatProductSummary($item))->values()->all(),
            ]),
        ]);
    }

    /**
     * Format product summary shared across listing and detail responses.
     *
     * @return array<string, mixed>
     */
    private function formatProductSummary(Product $product): array
    {
        $primaryImage = $product->primaryImage ?? $product->images->first();
        $variants = $product->variants;
        $totalStock = (int) $variants->sum('stock_quantity');
        $defaultVariant = $variants->first(fn (ProductVariant $v): bool => $v->stock_quantity > 0)
            ?? $variants->first();

        $subcategory = $product->subcategory;
        $category = $subcategory?->category;

        return [
            'id' => $product->id,
            'slug' => $product->slug,
            'code' => $defaultVariant?->sku ?: Str::upper($product->slug),
            'name' => $product->name,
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
            'subcategory' => $subcategory ? [
                'id' => $subcategory->id,
                'name' => $subcategory->name,
                'slug' => $subcategory->slug,
            ] : null,
            'price' => $product->sale_price,
            'original_price' => $product->discount_percent ? (int) $product->price : null,
            'base_price' => (int) $product->price,
            'discount_percent' => $product->discount_percent,
            'is_sale' => (bool) ($product->discount_percent && $product->discount_percent > 0),
            'sold_count' => (int) $product->sold_count,
            'rating_avg' => (float) $product->rating_avg,
            'review_count' => (int) $product->review_count,
            'warranty_months' => $product->warranty_months,
            'warranty_note' => $product->warranty_note,
            'description' => $product->description,
            'primary_image' => $primaryImage?->image_url,
            'primary_image_alt' => $primaryImage?->alt_text ?? $product->name,
            'total_stock' => $totalStock,
            'in_stock' => $totalStock > 0,
            'default_variant' => $defaultVariant ? $this->formatVariant($defaultVariant) : null,
            'option_groups' => $this->buildOptionGroups($variants),
        ];
    }

    /**
     * Format a product variant with color and size metadata.
     *
     * @return array<string, mixed>
     */
    private function formatVariant(ProductVariant $variant): array
    {
        $parts = array_filter([
            $variant->color?->name,
            $variant->size?->value,
        ]);

        return [
            'id' => $variant->id,
            'sku' => $variant->sku,
            'stock_quantity' => (int) $variant->stock_quantity,
            'is_active' => (bool) $variant->is_active,
            'color' => $variant->color ? [
                'id' => $variant->color->id,
                'name' => $variant->color->name,
                'hex_code' => $variant->color->hex_code,
            ] : null,
            'size' => $variant->size ? [
                'id' => $variant->size->id,
                'group' => $variant->size->group,
                'value' => $variant->size->value,
            ] : null,
            'label' => $parts !== [] ? implode(' · ', $parts) : 'Tiêu chuẩn',
        ];
    }

    /**
     * Derive UI option groups (color, weight/size/speed) from active product variants.
     *
     * @param  Collection<int, ProductVariant>  $variants
     * @return list<array{id: string, label: string, options: list<string>}>
     */
    private function buildOptionGroups(Collection $variants): array
    {
        $groups = [];

        if ($variants->contains(fn (ProductVariant $v): bool => $v->color !== null)) {
            $colors = $variants
                ->map(fn (ProductVariant $v): string => $v->color?->name ?? 'Mặc định')
                ->unique()->values()->all();

            $groups[] = [
                'id' => 'color',
                'label' => 'Màu sắc',
                'options' => $colors,
            ];
        }

        $firstSize = $variants->first(fn (ProductVariant $v): bool => $v->size !== null)?->size;
        if ($firstSize) {
            $sizes = $variants
                ->map(fn (ProductVariant $v): string => $v->size?->value ?? 'Tiêu chuẩn')
                ->unique()
                ->values()
                ->all();

            $sizeLabel = match ($firstSize->group) {
                'weight' => 'Trọng lượng',
                'shoe_size', 'apparel_size' => 'Kích cỡ',
                'speed' => 'Tốc độ cầu',
                default => 'Phân loại',
            };

            $groups[] = [
                'id' => $firstSize->group,
                'label' => $sizeLabel,
                'options' => $sizes,
            ];
        }

        return $groups;
    }
}
