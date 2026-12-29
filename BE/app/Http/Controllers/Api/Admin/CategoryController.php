<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Subcategory;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class CategoryController extends Controller
{
    /**
     * List all categories (visible and hidden) with subcategories and product counts.
     */
    public function index(): JsonResponse
    {
        $categories = Category::query()
            ->with([
                'subcategories' => fn ($q) => $q->withCount('products')->orderBy('id'),
                'products.variants',
            ])
            ->withCount('products')
            ->orderBy('id')
            ->get();

        return response()->json([
            'data' => $categories->map(fn (Category $category): array => $this->formatCategory($category))->values()->all(),
        ]);
    }

    /**
     * Show a single category with its subcategories and product statistics.
     */
    public function show(int $id): JsonResponse
    {
        $category = Category::query()
            ->with([
                'subcategories' => fn ($q) => $q->withCount('products')->orderBy('id'),
                'products.variants',
            ])
            ->withCount('products')
            ->find($id);

        if (! $category) {
            return response()->json([
                'message' => 'Không tìm thấy danh mục.',
            ], 404);
        }

        return response()->json([
            'data' => $this->formatCategory($category),
        ]);
    }

    /**
     * Create a new category with optional uploaded image.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:5000'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
            'image_url' => ['nullable', 'string', 'max:500'],
            'is_visible' => ['sometimes', 'boolean'],
        ], [
            'name.required' => 'Vui lòng nhập tên danh mục.',
            'image.image' => 'Tệp tải lên phải là hình ảnh.',
        ]);

        $imageUrl = $this->resolveCategoryImage($request, $validated['image_url'] ?? null);
        $slug = $this->generateUniqueCategorySlug($validated['slug'] ?? $validated['name']);

        $category = Category::create([
            'name' => trim($validated['name']),
            'slug' => $slug,
            'description' => filled($validated['description'] ?? null) ? trim((string) $validated['description']) : null,
            'image_url' => $imageUrl,
            'is_visible' => array_key_exists('is_visible', $validated)
                ? filter_var($validated['is_visible'], FILTER_VALIDATE_BOOLEAN)
                : true,
        ]);

        $category->load([
            'subcategories' => fn ($q) => $q->withCount('products')->orderBy('id'),
            'products.variants',
        ])->loadCount('products');

        return response()->json([
            'message' => 'Đã thêm danh mục mới.',
            'data' => $this->formatCategory($category),
        ], 201);
    }

    /**
     * Update an existing category.
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $category = Category::query()->find($id);
        if (! $category) {
            return response()->json([
                'message' => 'Không tìm thấy danh mục.',
            ], 404);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:5000'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
            'image_url' => ['nullable', 'string', 'max:500'],
            'is_visible' => ['sometimes', 'boolean'],
        ], [
            'name.required' => 'Vui lòng nhập tên danh mục.',
            'image.image' => 'Tệp tải lên phải là hình ảnh.',
        ]);

        $nextImage = $this->resolveCategoryImage($request, $validated['image_url'] ?? null);
        $slug = filled($validated['slug'] ?? null)
            ? $this->generateUniqueCategorySlug($validated['slug'], $category->id)
            : $this->generateUniqueCategorySlug($validated['name'], $category->id);

        $category->update([
            'name' => trim($validated['name']),
            'slug' => $slug,
            'description' => filled($validated['description'] ?? null) ? trim((string) $validated['description']) : null,
            'image_url' => $nextImage ?? $category->image_url,
            'is_visible' => array_key_exists('is_visible', $validated)
                ? filter_var($validated['is_visible'], FILTER_VALIDATE_BOOLEAN)
                : $category->is_visible,
        ]);

        $category->load([
            'subcategories' => fn ($q) => $q->withCount('products')->orderBy('id'),
            'products.variants',
        ])->loadCount('products');

        return response()->json([
            'message' => 'Đã cập nhật danh mục.',
            'data' => $this->formatCategory($category),
        ]);
    }

    /**
     * Toggle or set category visibility on storefront.
     */
    public function toggleVisibility(Request $request, int $id): JsonResponse
    {
        $category = Category::query()->find($id);
        if (! $category) {
            return response()->json([
                'message' => 'Không tìm thấy danh mục.',
            ], 404);
        }

        $validated = $request->validate([
            'is_visible' => ['sometimes', 'boolean'],
        ]);

        $nextVisible = array_key_exists('is_visible', $validated)
            ? (bool) $validated['is_visible']
            : ! $category->is_visible;

        $category->update(['is_visible' => $nextVisible]);

        $category->load([
            'subcategories' => fn ($q) => $q->withCount('products')->orderBy('id'),
            'products.variants',
        ])->loadCount('products');

        return response()->json([
            'message' => $nextVisible ? 'Đã hiển thị danh mục.' : 'Đã ẩn danh mục khỏi cửa hàng.',
            'data' => $this->formatCategory($category),
        ]);
    }

    /**
     * Delete a category if it contains no products.
     */
    public function destroy(int $id): JsonResponse
    {
        $category = Category::query()->withCount('products')->find($id);
        if (! $category) {
            return response()->json([
                'message' => 'Không tìm thấy danh mục.',
            ], 404);
        }

        if ($category->products_count > 0) {
            return response()->json([
                'message' => 'Không thể xóa danh mục đang có sản phẩm.',
            ], 422);
        }

        $imageUrl = $category->image_url;

        DB::transaction(function () use ($category): void {
            $category->subcategories()->delete();
            $category->delete();
        });

        if (is_string($imageUrl) && str_starts_with($imageUrl, '/storage/')) {
            Storage::disk('public')->delete(Str::after($imageUrl, '/storage/'));
        }

        return response()->json([
            'message' => 'Đã xóa danh mục.',
        ]);
    }

    /**
     * Create a new subcategory inside a parent category.
     */
    public function storeSubcategory(Request $request, int $id): JsonResponse
    {
        $category = Category::query()->find($id);
        if (! $category) {
            return response()->json([
                'message' => 'Không tìm thấy danh mục.',
            ], 404);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255'],
            'is_visible' => ['sometimes', 'boolean'],
        ], [
            'name.required' => 'Vui lòng nhập tên danh mục con.',
        ]);

        $sub = $category->subcategories()->create([
            'name' => trim($validated['name']),
            'slug' => $this->generateUniqueSubcategorySlug($validated['slug'] ?? $validated['name']),
            'is_visible' => array_key_exists('is_visible', $validated)
                ? (bool) $validated['is_visible']
                : true,
        ]);

        return response()->json([
            'message' => 'Đã thêm danh mục con.',
            'data' => [
                'id' => $sub->id,
                'category_id' => $sub->category_id,
                'name' => $sub->name,
                'slug' => $sub->slug,
                'is_visible' => (bool) $sub->is_visible,
                'products_count' => 0,
            ],
        ], 201);
    }

    /**
     * Update an existing subcategory.
     */
    public function updateSubcategory(Request $request, int $id): JsonResponse
    {
        $sub = Subcategory::query()->withCount('products')->find($id);
        if (! $sub) {
            return response()->json([
                'message' => 'Không tìm thấy danh mục con.',
            ], 404);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255'],
            'is_visible' => ['sometimes', 'boolean'],
        ], [
            'name.required' => 'Vui lòng nhập tên danh mục con.',
        ]);

        $sub->update([
            'name' => trim($validated['name']),
            'slug' => filled($validated['slug'] ?? null)
                ? $this->generateUniqueSubcategorySlug($validated['slug'], $sub->id)
                : $this->generateUniqueSubcategorySlug($validated['name'], $sub->id),
            'is_visible' => array_key_exists('is_visible', $validated)
                ? (bool) $validated['is_visible']
                : $sub->is_visible,
        ]);

        return response()->json([
            'message' => 'Đã cập nhật danh mục con.',
            'data' => [
                'id' => $sub->id,
                'category_id' => $sub->category_id,
                'name' => $sub->name,
                'slug' => $sub->slug,
                'is_visible' => (bool) $sub->is_visible,
                'products_count' => (int) $sub->products_count,
            ],
        ]);
    }

    /**
     * Delete a subcategory if it contains no products.
     */
    public function destroySubcategory(int $id): JsonResponse
    {
        $sub = Subcategory::query()->withCount('products')->find($id);
        if (! $sub) {
            return response()->json([
                'message' => 'Không tìm thấy danh mục con.',
            ], 404);
        }

        if ($sub->products_count > 0) {
            return response()->json([
                'message' => 'Không thể xóa danh mục con đang có sản phẩm.',
            ], 422);
        }

        $sub->delete();

        return response()->json([
            'message' => 'Đã xóa danh mục con.',
        ]);
    }

    private function resolveCategoryImage(Request $request, ?string $imageUrl): ?string
    {
        $file = $request->file('image');
        if ($file instanceof UploadedFile) {
            $path = Storage::disk('public')->putFile('categories', $file);

            return '/storage/'.$path;
        }

        return filled($imageUrl) ? trim((string) $imageUrl) : null;
    }

    private function generateUniqueCategorySlug(string $source, ?int $ignoreId = null): string
    {
        $base = Str::slug($source) ?: 'danh-muc';
        $candidate = $base;
        $attempt = 0;

        while (
            Category::query()
                ->where('slug', $candidate)
                ->when($ignoreId !== null, fn ($q) => $q->where('id', '!=', $ignoreId))
                ->exists()
        ) {
            $attempt++;
            $candidate = "{$base}-{$attempt}";
        }

        return $candidate;
    }

    private function generateUniqueSubcategorySlug(string $source, ?int $ignoreId = null): string
    {
        $base = Str::slug($source) ?: 'danh-muc-con';
        $candidate = $base;
        $attempt = 0;

        while (
            Subcategory::query()
                ->where('slug', $candidate)
                ->when($ignoreId !== null, fn ($q) => $q->where('id', '!=', $ignoreId))
                ->exists()
        ) {
            $attempt++;
            $candidate = "{$base}-{$attempt}";
        }

        return $candidate;
    }

    /**
     * Format category payload for admin views.
     *
     * @return array<string, mixed>
     */
    private function formatCategory(Category $category): array
    {
        $warrantyValues = $category->products
            ->pluck('warranty_months')
            ->filter(fn ($months): bool => is_numeric($months) && (int) $months > 0)
            ->values();

        $commonWarrantyMonths = $warrantyValues->isNotEmpty()
            ? (int) $warrantyValues->countBy()->sortDesc()->keys()->first()
            : null;

        return [
            'id' => $category->id,
            'code' => $category->code,
            'name' => $category->name,
            'slug' => $category->slug,
            'description' => $category->description,
            'image_url' => $category->image_url,
            'image_name' => $category->image_url ? basename($category->image_url) : null,
            'is_visible' => (bool) $category->is_visible,
            'products_count' => (int) $category->products_count,
            'common_warranty_months' => $commonWarrantyMonths,
            'subcategories' => $category->subcategories->map(fn ($sub): array => [
                'id' => $sub->id,
                'name' => $sub->name,
                'slug' => $sub->slug,
                'is_visible' => (bool) $sub->is_visible,
                'products_count' => (int) $sub->products_count,
            ])->values()->all(),
        ];
    }
}
