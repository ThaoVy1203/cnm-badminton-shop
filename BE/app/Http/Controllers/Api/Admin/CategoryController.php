<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\JsonResponse;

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
