<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\ProductVariant;
use App\Support\PaginatesCollection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Throwable;

class ProductController extends Controller
{
    use PaginatesCollection;

    private const PRODUCT_FIELDS = [
        'name', 'subcategory_id', 'brand_id', 'price', 'discount_percent', 'is_active',
        'description', 'highlight_summary', 'highlights', 'specs', 'warranty_months', 'warranty_note',
    ];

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
                $matchesSku = str_contains(Str::lower($item['sku']), $search)
                    || collect($item['variants'])->contains(fn ($variant) => str_contains(Str::lower((string) $variant['sku']), $search));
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
            $product = Product::create(Arr::only($validated, self::PRODUCT_FIELDS) + [
                'slug' => $this->generateUniqueSlug($validated['slug'] ?? $validated['name']),
                'is_active' => true,
            ]);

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
            $this->attachUploadedOrProvidedImages($request, $product, $validated['image_url'] ?? null);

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
        $product = Product::query()->with(['variants' => fn ($query) => $query->orderBy('id')])->find($id);
        if (! $product) {
            return response()->json([
                'message' => 'Không tìm thấy sản phẩm.',
            ], 404);
        }

        $validated = $this->validateProductPayload($request, $product);

        DB::transaction(function () use ($request, $product, $validated): void {
            $attributes = Arr::only($validated, self::PRODUCT_FIELDS);
            if (filled($validated['slug'] ?? null)) {
                $attributes['slug'] = $this->generateUniqueSlug($validated['slug'], $product->id);
            }
            $product->update($attributes);

            if (! empty($validated['variants'])) {
                $this->syncVariantsForProduct($product, $validated['variants']);
            } else {
                $this->updatePrimaryVariant($product, $validated);
            }

            $this->attachUploadedOrProvidedImages($request, $product, $validated['image_url'] ?? null);
        });

        $product->load($this->productRelations());

        return response()->json([
            'message' => 'Đã cập nhật sản phẩm.',
            'data' => $this->formatProduct($product),
        ]);
    }

    private function updatePrimaryVariant(Product $product, array $validated): void
    {
        $changes = Arr::only($validated, ['sku', 'stock_quantity', 'color_id', 'size_id']);
        if ($changes === []) {
            return;
        }

        $primary = $product->variants->first();
        if (! $primary) {
            $this->createVariantsForProduct($product, [$changes]);

            return;
        }

        if (Arr::hasAny($changes, ['color_id', 'size_id'])) {
            $choice = $changes + $primary->only(['color_id', 'size_id']);
            $duplicate = $product->variants()->whereKeyNot($primary->id)
                ->where('color_id', $choice['color_id'])
                ->where('size_id', $choice['size_id'])
                ->exists();
            if ($duplicate) {
                throw ValidationException::withMessages(['color_id' => 'Biến thể màu sắc và kích cỡ này đã tồn tại.']);
            }
        }

        $primary->update($changes);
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

        $this->normalizeSku($request);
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

        $this->normalizeSku($request);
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
        foreach (['discount_percent', 'warranty_months'] as $key) {
            if (in_array($request->input($key), [0, '0'], true)) {
                $request->merge([$key => null]);
            }
        }

        foreach (['highlights', 'specs', 'variants'] as $key) {
            $value = $request->input($key);
            if (is_string($value)) {
                $decoded = json_decode($value, true);
                if (! is_array($decoded)) {
                    throw ValidationException::withMessages([$key => 'Danh sách không hợp lệ.']);
                }
                $request->merge([$key => $decoded]);
            }
        }

        $this->normalizeSku($request);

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
            'highlights' => ['nullable', 'list'],
            'highlights.*' => ['required', 'string', 'max:2000'],
            'specs' => ['nullable', 'list'],
            'specs.*' => ['array:label,value'],
            'specs.*.label' => ['required', 'string', 'distinct:ignore_case', 'max:255'],
            'specs.*.value' => ['required', 'string', 'max:2000'],
            'variants' => ['sometimes', 'list'],
            'variants.*' => ['array:id,sku,stock_quantity,color_id,size_id,is_active'],
            'variants.*.id' => ['nullable', 'integer', 'distinct', Rule::exists('product_variants', 'id')
                ->where('product_id', $existingProduct?->id)],
            'variants.*.color_id' => ['nullable', 'integer', 'exists:colors,id'],
            'variants.*.size_id' => ['nullable', 'integer', 'exists:sizes,id'],
            'variants.*.sku' => ['nullable', 'string', 'max:50', 'distinct:ignore_case'],
            'variants.*.stock_quantity' => ['required', 'integer', 'between:0,2147483647'],
            'variants.*.is_active' => ['sometimes', 'boolean'],
            'is_active' => ['sometimes', 'boolean'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
            'images' => ['nullable', 'array'],
            'images.*' => ['image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
            'image_url' => ['nullable', 'string', 'max:255'],
            'sku' => [
                'nullable',
                'string',
                'max:50',
                Rule::unique('product_variants', 'sku')->ignore($existingProduct?->variants->first()?->id),
            ],
            'stock_quantity' => ['sometimes', 'integer', 'between:0,2147483647'],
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
            'price.min' => 'Giá bán không được âm.',
            'stock_quantity.between' => 'Số lượng tồn kho phải từ 0 đến 2147483647.',
            'specs.*.label.distinct' => 'Tên thông số kỹ thuật bị trùng.',
            'specs.*.label.required' => 'Vui lòng nhập tên thông số.',
            'specs.*.value.required' => 'Vui lòng nhập giá trị thông số.',
            'discount_percent.min' => 'Phần trăm giảm giá phải từ 1 đến 100.',
            'discount_percent.max' => 'Phần trăm giảm giá phải từ 1 đến 100.',
            'sku.unique' => 'Mã SKU này đã tồn tại trong hệ thống.',
            'image.image' => 'Tệp tải lên phải là hình ảnh.',
            'image.max' => 'Kích thước ảnh tối đa 4MB.',
        ]);

        $combinations = [];
        foreach ($validated['variants'] ?? [] as $variant) {
            $key = (int) ($variant['color_id'] ?? 0).':'.(int) ($variant['size_id'] ?? 0);
            if (isset($combinations[$key])) {
                throw ValidationException::withMessages(['variants' => 'Trùng màu sắc và kích cỡ trong danh sách biến thể.']);
            }
            $combinations[$key] = true;
        }

        return $validated;
    }

    private function normalizeSku(Request $request): void
    {
        if (is_string($request->input('sku'))) {
            $request->merge(['sku' => Str::upper(trim($request->input('sku')))]);
        }
    }

    /**
     * Store uploaded image files or image_url on a product.
     */
    private function attachUploadedOrProvidedImages(
        Request $request,
        Product $product,
        ?string $imageUrl,
    ): void {
        $disk = Storage::disk('public');
        $paths = [];
        try {
            $files = $request->file('images') ?? [];
            if ($request->hasFile('image')) {
                array_unshift($files, $request->file('image'));
            }

            foreach ($files as $file) {
                $path = $disk->putFile('products', $file);
                abort_unless($path, 500, 'Không thể lưu ảnh sản phẩm.');
                $paths[] = $path;
            }

            $urls = array_map(fn ($path) => '/storage/'.$path, $paths);
            if ($urls === [] && filled($imageUrl)) {
                $urls[] = trim($imageUrl);
            }
            if ($urls === []) {
                return;
            }

            $product->images()->where('is_primary', true)->update(['is_primary' => false]);
            foreach ($urls as $index => $url) {
                $product->images()->updateOrCreate(['image_url' => $url], [
                    'alt_text' => $product->name,
                    'is_primary' => $index === 0,
                ]);
            }
        } catch (Throwable $exception) {
            if ($paths !== []) {
                $disk->delete($paths);
            }
            throw $exception;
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
        $candidate = substr($base, 0, 255);
        $attempt = 0;

        while (
            Product::query()
                ->where('slug', $candidate)
                ->when($ignoreProductId !== null, fn ($q) => $q->where('id', '!=', $ignoreProductId))
                ->exists()
        ) {
            $attempt++;
            $suffix = '-'.$attempt;
            $candidate = substr($base, 0, 255 - strlen($suffix)).$suffix;
        }

        return $candidate;
    }

    private function deleteLocalStorageFile(?string $url): void
    {
        if (! $url || ! preg_match('~^/storage/products/[a-zA-Z0-9]{40}\.(?:jpe?g|png|webp)$~D', $url)) {
            return;
        }

        if (! ProductImage::where('image_url', $url)->exists()
            && ! OrderItem::where('product_image', $url)->exists()
            && ! Category::where('image_url', $url)->exists()) {
            Storage::disk('public')->delete(Str::after($url, '/storage/'));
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
