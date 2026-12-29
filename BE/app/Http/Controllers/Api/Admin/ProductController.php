<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\ProductVariant;
use App\Support\PaginatesCollection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class ProductController extends Controller
{
    use PaginatesCollection;

    /**
     * List all products with stock KPIs, category filter options, and pagination for admin.
     */
    public function index(Request $request): JsonResponse
    {
        $allProducts = Product::query()
            ->with($this->productRelations())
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

        $paginated = $this->paginateCollection($filtered, $request, 12);

        $categories = Category::query()
            ->orderBy('id')
            ->get(['id', 'name', 'slug']);

        return response()->json([
            'data' => $paginated['items']->all(),
            'meta' => $paginated['meta'],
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
            ->with($this->productRelations())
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
     * Create a new product with optional uploaded images and variants.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $this->validateProductPayload($request);

        $product = DB::transaction(function () use ($request, $validated): Product {
            $slug = $this->generateUniqueSlug(
                $validated['slug'] ?? $validated['name'],
            );

            $product = Product::create([
                'subcategory_id' => (int) $validated['subcategory_id'],
                'brand_id' => (int) $validated['brand_id'],
                'name' => trim($validated['name']),
                'slug' => $slug,
                'price' => (int) $validated['price'],
                'discount_percent' => $validated['discount_percent'],
                'warranty_months' => $validated['warranty_months'],
                'warranty_note' => $validated['warranty_note'],
                'description' => $validated['description'],
                'highlight_summary' => $validated['highlight_summary'],
                'highlights' => $validated['highlights'],
                'specs' => $validated['specs'],
                'is_active' => $validated['is_active'],
            ]);

            $this->attachUploadedOrProvidedImages($request, $product, $validated['image_url'] ?? null, true);

            $variantsInput = $validated['variants'] ?? [];
            if ($variantsInput === []) {
                $variantsInput = [[
                    'color_id' => $validated['color_id'] ?? null,
                    'size_id' => $validated['size_id'] ?? null,
                    'sku' => $validated['sku'] ?? sprintf('GM-PRD-%03d', $product->id),
                    'stock_quantity' => (int) ($validated['stock_quantity'] ?? 0),
                    'is_active' => true,
                ]];
            }

            $this->createVariantsForProduct($product, $variantsInput);

            return $product;
        });

        $product->load($this->productRelations());

        return response()->json([
            'message' => 'Đã thêm sản phẩm mới.',
            'data' => $this->formatProduct($product),
        ], 201);
    }

    /**
     * Update an existing product, optionally replacing primary image or syncing variants.
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $product = Product::query()->with(['images', 'variants'])->find($id);
        if (! $product) {
            return response()->json([
                'message' => 'Không tìm thấy sản phẩm.',
            ], 404);
        }

        $validated = $this->validateProductPayload($request, $product);

        DB::transaction(function () use ($request, $product, $validated): void {
            $slug = filled($validated['slug'] ?? null)
                ? $this->generateUniqueSlug($validated['slug'], $product->id)
                : $product->slug;

            $product->update([
                'subcategory_id' => (int) $validated['subcategory_id'],
                'brand_id' => (int) $validated['brand_id'],
                'name' => trim($validated['name']),
                'slug' => $slug,
                'price' => (int) $validated['price'],
                'discount_percent' => $validated['discount_percent'],
                'warranty_months' => $validated['warranty_months'],
                'warranty_note' => $validated['warranty_note'],
                'description' => $validated['description'],
                'highlight_summary' => $validated['highlight_summary'],
                'highlights' => $validated['highlights'],
                'specs' => $validated['specs'],
                'is_active' => $validated['is_active'],
            ]);

            $hasNewFiles = $request->hasFile('image') || $request->hasFile('images');
            $providedUrl = $validated['image_url'] ?? null;
            if ($hasNewFiles || filled($providedUrl)) {
                $this->attachUploadedOrProvidedImages($request, $product, $providedUrl, true);
            }

            if ($validated['variants'] !== null) {
                $this->syncVariantsForProduct($product, $validated['variants']);
            } elseif (
                array_key_exists('stock_quantity', $validated)
                || array_key_exists('sku', $validated)
            ) {
                $primaryVariant = $product->variants()->orderBy('id')->first();
                if ($primaryVariant) {
                    $primaryVariant->update([
                        'sku' => filled($validated['sku'] ?? null) ? Str::upper(trim((string) $validated['sku'])) : $primaryVariant->sku,
                        'stock_quantity' => array_key_exists('stock_quantity', $validated)
                            ? (int) $validated['stock_quantity']
                            : $primaryVariant->stock_quantity,
                    ]);
                } else {
                    $this->createVariantsForProduct($product, [[
                        'color_id' => $validated['color_id'] ?? null,
                        'size_id' => $validated['size_id'] ?? null,
                        'sku' => $validated['sku'] ?? sprintf('GM-PRD-%03d', $product->id),
                        'stock_quantity' => (int) ($validated['stock_quantity'] ?? 0),
                        'is_active' => true,
                    ]]);
                }
            }
        });

        $product->load($this->productRelations());

        return response()->json([
            'message' => 'Đã cập nhật sản phẩm.',
            'data' => $this->formatProduct($product),
        ]);
    }

    /**
     * Delete a product and any local storage images belonging to it.
     */
    public function destroy(int $id): JsonResponse
    {
        $product = Product::query()->with('images')->find($id);
        if (! $product) {
            return response()->json([
                'message' => 'Không tìm thấy sản phẩm.',
            ], 404);
        }

        $imageUrls = $product->images->pluck('image_url')->all();

        DB::transaction(function () use ($product): void {
            $product->delete();
        });

        foreach ($imageUrls as $url) {
            $this->deleteLocalStorageFile($url);
        }

        return response()->json([
            'message' => 'Đã xóa sản phẩm.',
        ]);
    }

    /**
     * Add a new variant to an existing product.
     */
    public function storeVariant(Request $request, int $id): JsonResponse
    {
        $product = Product::query()->find($id);
        if (! $product) {
            return response()->json([
                'message' => 'Không tìm thấy sản phẩm.',
            ], 404);
        }

        $validated = $request->validate([
            'color_id' => ['nullable', 'integer', 'exists:colors,id'],
            'size_id' => ['nullable', 'integer', 'exists:sizes,id'],
            'sku' => ['nullable', 'string', 'max:50', Rule::unique('product_variants', 'sku')],
            'stock_quantity' => ['required', 'integer', 'min:0'],
            'is_active' => ['sometimes', 'boolean'],
        ], [
            'sku.unique' => 'Mã SKU biến thể này đã tồn tại.',
            'stock_quantity.required' => 'Vui lòng nhập số lượng tồn kho.',
            'stock_quantity.min' => 'Số lượng tồn kho không được âm.',
        ]);

        $colorId = $validated['color_id'] ?? null;
        $sizeId = $validated['size_id'] ?? null;

        $duplicateCombo = ProductVariant::query()
            ->where('product_id', $product->id)
            ->when($colorId === null, fn ($q) => $q->whereNull('color_id'), fn ($q) => $q->where('color_id', $colorId))
            ->when($sizeId === null, fn ($q) => $q->whereNull('size_id'), fn ($q) => $q->where('size_id', $sizeId))
            ->exists();

        if ($duplicateCombo) {
            return response()->json([
                'message' => 'Biến thể màu sắc và kích cỡ này đã tồn tại cho sản phẩm.',
            ], 422);
        }

        $variant = $product->variants()->create([
            'color_id' => $colorId,
            'size_id' => $sizeId,
            'sku' => filled($validated['sku'] ?? null) ? Str::upper(trim((string) $validated['sku'])) : null,
            'stock_quantity' => (int) $validated['stock_quantity'],
            'is_active' => (bool) ($validated['is_active'] ?? true),
        ]);

        $variant->load(['color', 'size']);

        return response()->json([
            'message' => 'Đã thêm biến thể sản phẩm.',
            'data' => $this->formatVariant($variant),
        ], 201);
    }

    /**
     * Update an existing product variant's SKU, stock, or active state.
     */
    public function updateVariant(Request $request, int $variantId): JsonResponse
    {
        $variant = ProductVariant::query()->find($variantId);
        if (! $variant) {
            return response()->json([
                'message' => 'Không tìm thấy biến thể sản phẩm.',
            ], 404);
        }

        $validated = $request->validate([
            'color_id' => ['nullable', 'integer', 'exists:colors,id'],
            'size_id' => ['nullable', 'integer', 'exists:sizes,id'],
            'sku' => ['nullable', 'string', 'max:50', Rule::unique('product_variants', 'sku')->ignore($variant->id)],
            'stock_quantity' => ['required', 'integer', 'min:0'],
            'is_active' => ['sometimes', 'boolean'],
        ], [
            'sku.unique' => 'Mã SKU biến thể này đã tồn tại.',
            'stock_quantity.required' => 'Vui lòng nhập số lượng tồn kho.',
            'stock_quantity.min' => 'Số lượng tồn kho không được âm.',
        ]);

        $colorId = array_key_exists('color_id', $validated) ? $validated['color_id'] : $variant->color_id;
        $sizeId = array_key_exists('size_id', $validated) ? $validated['size_id'] : $variant->size_id;

        $duplicateCombo = ProductVariant::query()
            ->where('product_id', $variant->product_id)
            ->where('id', '!=', $variant->id)
            ->when($colorId === null, fn ($q) => $q->whereNull('color_id'), fn ($q) => $q->where('color_id', $colorId))
            ->when($sizeId === null, fn ($q) => $q->whereNull('size_id'), fn ($q) => $q->where('size_id', $sizeId))
            ->exists();

        if ($duplicateCombo) {
            return response()->json([
                'message' => 'Biến thể màu sắc và kích cỡ này đã tồn tại cho sản phẩm.',
            ], 422);
        }

        $variant->update([
            'color_id' => $colorId,
            'size_id' => $sizeId,
            'sku' => array_key_exists('sku', $validated)
                ? (filled($validated['sku']) ? Str::upper(trim((string) $validated['sku'])) : null)
                : $variant->sku,
            'stock_quantity' => (int) $validated['stock_quantity'],
            'is_active' => array_key_exists('is_active', $validated)
                ? (bool) $validated['is_active']
                : $variant->is_active,
        ]);

        $variant->load(['color', 'size']);

        return response()->json([
            'message' => 'Đã cập nhật biến thể sản phẩm.',
            'data' => $this->formatVariant($variant),
        ]);
    }

    /**
     * Delete a product variant.
     */
    public function destroyVariant(int $variantId): JsonResponse
    {
        $variant = ProductVariant::query()->find($variantId);
        if (! $variant) {
            return response()->json([
                'message' => 'Không tìm thấy biến thể sản phẩm.',
            ], 404);
        }

        $variant->delete();

        return response()->json([
            'message' => 'Đã xóa biến thể sản phẩm.',
        ]);
    }

    /**
     * Validate and normalize product payload for create and update requests.
     *
     * @return array<string, mixed>
     */
    private function validateProductPayload(Request $request, ?Product $existingProduct = null): array
    {
        $rawDiscount = $request->input('discount_percent');
        if ($rawDiscount === '' || $rawDiscount === null || (is_numeric($rawDiscount) && (int) $rawDiscount === 0)) {
            $request->merge(['discount_percent' => null]);
        }

        $rawWarranty = $request->input('warranty_months');
        if ($rawWarranty === '' || $rawWarranty === null || (is_numeric($rawWarranty) && (int) $rawWarranty <= 0)) {
            $request->merge(['warranty_months' => null]);
        }

        $highlights = $this->decodeJsonField($request->input('highlights'));
        $specs = $this->decodeJsonField($request->input('specs'));
        $variantsProvided = $request->has('variants');
        $variants = $variantsProvided ? $this->decodeJsonField($request->input('variants')) : null;

        $rules = [
            'name' => ['required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255'],
            'subcategory_id' => ['required', 'integer', 'exists:subcategories,id'],
            'brand_id' => ['required', 'integer', 'exists:brands,id'],
            'price' => ['required', 'integer', 'min:0'],
            'discount_percent' => ['nullable', 'integer', 'min:1', 'max:100'],
            'warranty_months' => ['nullable', 'integer', 'min:1', 'max:120'],
            'warranty_note' => ['nullable', 'string', 'max:2000'],
            'description' => ['nullable', 'string', 'max:10000'],
            'highlight_summary' => ['nullable', 'string', 'max:2000'],
            'is_active' => ['sometimes', 'boolean'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
            'images' => ['nullable', 'array'],
            'images.*' => ['image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
            'image_url' => ['nullable', 'string', 'max:500'],
            'sku' => [
                'nullable',
                'string',
                'max:50',
                Rule::unique('product_variants', 'sku')->ignore($existingProduct?->variants->first()?->id),
            ],
            'stock_quantity' => ['nullable', 'integer', 'min:0'],
            'color_id' => ['nullable', 'integer', 'exists:colors,id'],
            'size_id' => ['nullable', 'integer', 'exists:sizes,id'],
        ];

        $validated = $request->validate($rules, [
            'name.required' => 'Vui lòng nhập tên sản phẩm.',
            'subcategory_id.required' => 'Vui lòng chọn danh mục con.',
            'subcategory_id.exists' => 'Danh mục con không tồn tại.',
            'brand_id.required' => 'Vui lòng chọn thương hiệu.',
            'brand_id.exists' => 'Thương hiệu không tồn tại.',
            'price.required' => 'Vui lòng nhập giá bán.',
            'discount_percent.min' => 'Phần trăm giảm giá phải từ 1 đến 100.',
            'discount_percent.max' => 'Phần trăm giảm giá phải từ 1 đến 100.',
            'sku.unique' => 'Mã SKU này đã tồn tại trong hệ thống.',
            'image.image' => 'Tệp tải lên phải là hình ảnh.',
            'image.max' => 'Kích thước ảnh tối đa 4MB.',
        ]);

        return array_merge($validated, [
            'discount_percent' => $validated['discount_percent'] ?? null,
            'warranty_months' => $validated['warranty_months'] ?? null,
            'warranty_note' => filled($validated['warranty_note'] ?? null) ? trim((string) $validated['warranty_note']) : null,
            'description' => filled($validated['description'] ?? null) ? trim((string) $validated['description']) : null,
            'highlight_summary' => filled($validated['highlight_summary'] ?? null) ? trim((string) $validated['highlight_summary']) : null,
            'highlights' => is_array($highlights) ? $highlights : $existingProduct?->highlights,
            'specs' => is_array($specs) ? $specs : $existingProduct?->specs,
            'is_active' => array_key_exists('is_active', $validated)
                ? filter_var($validated['is_active'], FILTER_VALIDATE_BOOLEAN)
                : ($existingProduct?->is_active ?? true),
            'variants' => $variantsProvided ? (is_array($variants) ? $variants : []) : ($existingProduct ? null : []),
        ]);
    }

    /**
     * Store uploaded image files or image_url on a product.
     */
    private function attachUploadedOrProvidedImages(
        Request $request,
        Product $product,
        ?string $imageUrl,
        bool $makeFirstPrimary,
    ): void {
        $urls = [];

        $singleFile = $request->file('image');
        if ($singleFile instanceof UploadedFile) {
            $path = Storage::disk('public')->putFile('products', $singleFile);
            $urls[] = '/storage/'.$path;
        }

        $multipleFiles = $request->file('images');
        if (is_array($multipleFiles)) {
            foreach ($multipleFiles as $file) {
                if ($file instanceof UploadedFile) {
                    $path = Storage::disk('public')->putFile('products', $file);
                    $urls[] = '/storage/'.$path;
                }
            }
        }

        if ($urls === [] && filled($imageUrl)) {
            $urls[] = trim((string) $imageUrl);
        }

        if ($urls === []) {
            return;
        }

        if ($makeFirstPrimary) {
            $product->images()->update(['is_primary' => false]);
        }

        foreach ($urls as $index => $url) {
            ProductImage::create([
                'product_id' => $product->id,
                'image_url' => $url,
                'alt_text' => $product->name,
                'is_primary' => $makeFirstPrimary && $index === 0,
            ]);
        }
    }

    /**
     * @param  array<int, array<string, mixed>>  $variantsInput
     */
    private function createVariantsForProduct(Product $product, array $variantsInput): void
    {
        foreach ($variantsInput as $index => $variantData) {
            $sku = filled($variantData['sku'] ?? null)
                ? Str::upper(trim((string) $variantData['sku']))
                : sprintf('GM-%d-%d', $product->id, $index + 1);

            if (ProductVariant::query()->where('sku', $sku)->exists()) {
                throw ValidationException::withMessages([
                    'sku' => ["Mã SKU {$sku} đã tồn tại."],
                ]);
            }

            $product->variants()->create([
                'color_id' => ! empty($variantData['color_id']) ? (int) $variantData['color_id'] : null,
                'size_id' => ! empty($variantData['size_id']) ? (int) $variantData['size_id'] : null,
                'sku' => $sku,
                'stock_quantity' => max(0, (int) ($variantData['stock_quantity'] ?? 0)),
                'is_active' => array_key_exists('is_active', $variantData)
                    ? (bool) $variantData['is_active']
                    : true,
            ]);
        }
    }

    /**
     * @param  array<int, array<string, mixed>>  $variantsInput
     */
    private function syncVariantsForProduct(Product $product, array $variantsInput): void
    {
        $keptIds = [];

        foreach ($variantsInput as $index => $variantData) {
            $variantId = ! empty($variantData['id']) ? (int) $variantData['id'] : null;
            $sku = filled($variantData['sku'] ?? null)
                ? Str::upper(trim((string) $variantData['sku']))
                : sprintf('GM-%d-%d', $product->id, $index + 1);

            $skuConflict = ProductVariant::query()
                ->where('sku', $sku)
                ->when($variantId !== null, fn ($q) => $q->where('id', '!=', $variantId))
                ->exists();

            if ($skuConflict) {
                throw ValidationException::withMessages([
                    'sku' => ["Mã SKU {$sku} đã tồn tại."],
                ]);
            }

            $attributes = [
                'color_id' => ! empty($variantData['color_id']) ? (int) $variantData['color_id'] : null,
                'size_id' => ! empty($variantData['size_id']) ? (int) $variantData['size_id'] : null,
                'sku' => $sku,
                'stock_quantity' => max(0, (int) ($variantData['stock_quantity'] ?? 0)),
                'is_active' => array_key_exists('is_active', $variantData)
                    ? (bool) $variantData['is_active']
                    : true,
            ];

            if ($variantId !== null) {
                $existing = $product->variants()->where('id', $variantId)->first();
                if ($existing) {
                    $existing->update($attributes);
                    $keptIds[] = $existing->id;

                    continue;
                }
            }

            $created = $product->variants()->create($attributes);
            $keptIds[] = $created->id;
        }

        if ($keptIds !== []) {
            $product->variants()->whereNotIn('id', $keptIds)->delete();
        }
    }

    private function generateUniqueSlug(string $source, ?int $ignoreProductId = null): string
    {
        $base = Str::slug($source) ?: 'san-pham';
        $candidate = $base;
        $attempt = 0;

        while (
            Product::query()
                ->where('slug', $candidate)
                ->when($ignoreProductId !== null, fn ($q) => $q->where('id', '!=', $ignoreProductId))
                ->exists()
        ) {
            $attempt++;
            $candidate = "{$base}-{$attempt}";
        }

        return $candidate;
    }

    private function decodeJsonField(mixed $value): mixed
    {
        if (is_string($value) && trim($value) !== '') {
            $decoded = json_decode($value, true);

            return json_last_error() === JSON_ERROR_NONE ? $decoded : null;
        }

        return $value;
    }

    private function deleteLocalStorageFile(?string $url): void
    {
        if (! is_string($url) || ! str_starts_with($url, '/storage/')) {
            return;
        }

        $relativePath = Str::after($url, '/storage/');
        if ($relativePath !== '') {
            Storage::disk('public')->delete($relativePath);
        }
    }

    /**
     * @return list<mixed>
     */
    private function productRelations(): array
    {
        return [
            'brand',
            'subcategory.category',
            'primaryImage',
            'images' => fn ($q) => $q->orderByDesc('is_primary')->orderBy('id'),
            'variants' => fn ($q) => $q->with(['color', 'size'])->orderBy('id'),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function formatVariant(ProductVariant $v): array
    {
        return [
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
        ];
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
            'variants' => $variants->map(fn (ProductVariant $v): array => $this->formatVariant($v))->values()->all(),
        ];
    }
}
