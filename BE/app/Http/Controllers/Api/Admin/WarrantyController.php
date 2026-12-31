<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class WarrantyController extends Controller
{
    /**
     * List product warranty policies with summary KPIs and filter support.
     */
    public function index(Request $request): JsonResponse
    {
        $allProducts = Product::query()
            ->with([
                'brand',
                'subcategory.category',
                'primaryImage',
                'images' => fn ($q) => $q->orderByDesc('is_primary')->orderBy('id'),
            ])
            ->orderBy('id')
            ->get();

        $withWarranty = $allProducts->filter(
            fn (Product $p): bool => $p->warranty_months !== null && (int) $p->warranty_months > 0
        );
        $mostCommonMonths = $withWarranty->isNotEmpty()
            ? (int) $withWarranty->pluck('warranty_months')->countBy()->sortDesc()->keys()->first()
            : null;

        $kpi = [
            'total' => $allProducts->count(),
            'with_warranty' => $withWarranty->count(),
            'without_warranty' => $allProducts->count() - $withWarranty->count(),
            'most_common_months' => $mostCommonMonths,
        ];

        $search = Str::lower(trim((string) $request->query('search', '')));
        $categoryFilter = trim((string) $request->query('category_id', ''));
        $statusFilter = Str::lower(trim((string) $request->query('status', 'all')));

        $filtered = $allProducts->filter(function (Product $product) use ($search, $categoryFilter, $statusFilter): bool {
            $hasWarranty = $product->warranty_months !== null && (int) $product->warranty_months > 0;

            if ($statusFilter === 'active' && ! $hasWarranty) {
                return false;
            }
            if ($statusFilter === 'none' && $hasWarranty) {
                return false;
            }

            if ($categoryFilter !== '' && $categoryFilter !== 'all') {
                $cat = $product->subcategory?->category;
                if (ctype_digit($categoryFilter)) {
                    if ($cat?->id !== (int) $categoryFilter) {
                        return false;
                    }
                } elseif ($cat?->slug !== $categoryFilter) {
                    return false;
                }
            }

            if ($search !== '') {
                $haystack = Str::lower(implode(' ', array_filter([
                    $product->name,
                    $product->brand?->name,
                    $product->subcategory?->name,
                    $product->warranty_note,
                    $hasWarranty ? "{$product->warranty_months} tháng" : '',
                ])));

                if (! str_contains($haystack, $search)) {
                    return false;
                }
            }

            return true;
        });

        $categories = Category::query()->orderBy('id')->get(['id', 'name', 'slug']);

        return response()->json([
            'data' => $filtered->values()->map(fn (Product $product): array => $this->formatWarranty($product))->all(),
            'kpi' => $kpi,
            'categories' => $categories->map(fn (Category $cat): array => [
                'id' => $cat->id,
                'name' => $cat->name,
                'slug' => $cat->slug,
            ])->values()->all(),
        ]);
    }

    /**
     * Show warranty policy for a single product.
     */
    public function show(int $productId): JsonResponse
    {
        $product = Product::query()
            ->with([
                'brand',
                'subcategory.category',
                'primaryImage',
                'images' => fn ($q) => $q->orderByDesc('is_primary')->orderBy('id'),
            ])
            ->find($productId);

        if (! $product) {
            return response()->json([
                'message' => 'Không tìm thấy sản phẩm.',
            ], 404);
        }

        return response()->json([
            'data' => $this->formatWarranty($product),
        ]);
    }

    /**
     * Update warranty duration and policy note for a product.
     */
    public function update(Request $request, int $productId): JsonResponse
    {
        $product = Product::query()
            ->with([
                'brand',
                'subcategory.category',
                'primaryImage',
                'images' => fn ($q) => $q->orderByDesc('is_primary')->orderBy('id'),
            ])
            ->find($productId);

        if (! $product) {
            return response()->json([
                'message' => 'Không tìm thấy sản phẩm.',
            ], 404);
        }

        $validated = $request->validate([
            'warranty_months' => ['nullable', 'integer', 'min:0', 'max:120'],
            'warranty_note' => ['nullable', 'string', 'max:2000'],
        ], [
            'warranty_months.integer' => 'Thời hạn bảo hành phải là số nguyên.',
            'warranty_months.min' => 'Thời hạn bảo hành không hợp lệ.',
        ]);

        $months = $validated['warranty_months'] ?? null;
        $normalizedMonths = ($months !== null && (int) $months > 0) ? (int) $months : null;

        $product->update([
            'warranty_months' => $normalizedMonths,
            'warranty_note' => $normalizedMonths !== null && filled($validated['warranty_note'] ?? null)
                ? trim((string) $validated['warranty_note'])
                : null,
        ]);

        return response()->json([
            'message' => 'Đã cập nhật chính sách bảo hành.',
            'data' => $this->formatWarranty($product->fresh([
                'brand',
                'subcategory.category',
                'primaryImage',
                'images' => fn ($q) => $q->orderByDesc('is_primary')->orderBy('id'),
            ])),
        ]);
    }

    /**
     * Format product warranty payload.
     *
     * @return array<string, mixed>
     */
    private function formatWarranty(Product $product): array
    {
        $category = $product->subcategory?->category;
        $primaryImage = $product->primaryImage ?? $product->images->first();

        return [
            'id' => $product->id,
            'name' => $product->name,
            'brand' => $product->brand?->name ?? '',
            'category' => $category ? [
                'id' => $category->id,
                'name' => $category->name,
                'slug' => $category->slug,
            ] : null,
            'subcategory' => $product->subcategory?->name ?? '',
            'image_url' => $primaryImage?->image_url,
            'warranty_months' => $product->warranty_months,
            'warranty_note' => $product->warranty_note ?? '',
            'has_warranty' => $product->warranty_months !== null && (int) $product->warranty_months > 0,
        ];
    }
}
