<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Product;
use App\Models\Review;
use App\Models\UserNotification;
use App\Support\PaginatesCollection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ReviewController extends Controller
{
    use PaginatesCollection;

    /**
     * List customer reviews with summary metrics, filters, and pagination.
     */
    public function index(Request $request): JsonResponse
    {
        $allReviews = Review::query()
            ->with(['product.subcategory.category', 'user'])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get();

        $totalCount = $allReviews->count();
        $approvedReviews = $allReviews->where('status', 'approved');
        $avgSource = $approvedReviews->isNotEmpty() ? $approvedReviews : $allReviews;
        $avgRating = $avgSource->isNotEmpty()
            ? round((float) $avgSource->avg('rating'), 1)
            : 0.0;

        $summary = [
            'total_count' => $totalCount,
            'approved_count' => $approvedReviews->count(),
            'pending_count' => $allReviews->where('status', 'pending')->count(),
            'hidden_count' => $allReviews->where('status', 'hidden')->count(),
            'avg_rating' => $avgRating,
        ];

        $ratingFilter = trim((string) $request->query('rating', 'all'));
        $categoryFilter = trim((string) $request->query('category_id', 'all'));
        $productFilter = trim((string) $request->query('product_id', 'all'));
        $statusFilter = Str::lower(trim((string) $request->query('status', 'all')));
        $search = Str::lower(trim((string) $request->query('search', '')));

        $filtered = $allReviews->filter(function (Review $review) use (
            $ratingFilter,
            $categoryFilter,
            $productFilter,
            $statusFilter,
            $search,
        ): bool {
            if ($ratingFilter !== '' && $ratingFilter !== 'all' && (string) $review->rating !== $ratingFilter) {
                return false;
            }

            if ($categoryFilter !== '' && $categoryFilter !== 'all') {
                $cat = $review->product?->subcategory?->category;
                if (ctype_digit($categoryFilter)) {
                    if ($cat?->id !== (int) $categoryFilter) {
                        return false;
                    }
                } elseif ($cat?->name !== $categoryFilter && $cat?->slug !== $categoryFilter) {
                    return false;
                }
            }

            if ($productFilter !== '' && $productFilter !== 'all') {
                if (ctype_digit($productFilter)) {
                    if ($review->product_id !== (int) $productFilter) {
                        return false;
                    }
                } elseif ($review->product?->name !== $productFilter) {
                    return false;
                }
            }

            if ($statusFilter !== '' && $statusFilter !== 'all' && $review->status !== $statusFilter) {
                return false;
            }

            if ($search !== '') {
                $haystack = Str::lower(implode(' ', array_filter([
                    $review->author_name,
                    $review->comment,
                    $review->admin_reply,
                    $review->product?->name,
                ])));

                if (! str_contains($haystack, $search)) {
                    return false;
                }
            }

            return true;
        });

        $paginated = $this->paginateCollection($filtered, $request, 12);

        $categories = Category::query()->orderBy('id')->get(['id', 'name', 'slug']);
        $products = Product::query()->orderBy('id')->get(['id', 'name', 'slug']);

        return response()->json([
            'data' => $paginated['items']->map(fn (Review $review): array => $this->formatReview($review))->all(),
            'meta' => $paginated['meta'],
            'summary' => $summary,
            'categories' => $categories->map(fn (Category $cat): array => [
                'id' => $cat->id,
                'name' => $cat->name,
                'slug' => $cat->slug,
            ])->values()->all(),
            'products' => $products->map(fn (Product $product): array => [
                'id' => $product->id,
                'name' => $product->name,
                'slug' => $product->slug,
            ])->values()->all(),
        ]);
    }

    /**
     * Approve, hide, or toggle review visibility and recalculate product rating metrics.
     */
    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $review = Review::query()->with(['product.subcategory.category', 'user'])->find($id);
        if (! $review) {
            return response()->json([
                'message' => 'Không tìm thấy đánh giá.',
            ], 404);
        }

        $validated = $request->validate([
            'status' => ['sometimes', 'string', Rule::in(['pending', 'approved', 'hidden'])],
        ], [
            'status.in' => 'Trạng thái đánh giá không hợp lệ.',
        ]);

        $nextStatus = $validated['status'] ?? (
            $review->status === 'approved' ? 'hidden' : 'approved'
        );

        $review->update(['status' => $nextStatus]);
        $this->syncProductRating($review->product_id);

        return response()->json([
            'message' => $nextStatus === 'approved'
                ? 'Đã duyệt hiển thị đánh giá.'
                : ($nextStatus === 'hidden' ? 'Đã ẩn đánh giá.' : 'Đã chuyển đánh giá về chờ duyệt.'),
            'data' => $this->formatReview($review->fresh(['product.subcategory.category', 'user'])),
        ]);
    }

    /**
     * Save or update the shop's reply to a customer review.
     */
    public function reply(Request $request, int $id): JsonResponse
    {
        $review = Review::query()->with(['product.subcategory.category', 'user'])->find($id);
        if (! $review) {
            return response()->json([
                'message' => 'Không tìm thấy đánh giá.',
            ], 404);
        }

        $validated = $request->validate([
            'reply' => ['required', 'string', 'max:1000'],
        ], [
            'reply.required' => 'Vui lòng nhập nội dung phản hồi.',
            'reply.max' => 'Nội dung phản hồi tối đa 1000 ký tự.',
        ]);

        $review->update([
            'admin_reply' => trim($validated['reply']),
            'replied_at' => now(),
        ]);

        if ($review->user_id) {
            $productName = $review->product?->name ?? 'sản phẩm';
            UserNotification::notifyUser(
                $review->user_id,
                'reviews',
                "Goodminton đã phản hồi đánh giá của bạn về {$productName}",
                trim($validated['reply']),
                null,
                $review->product_id,
            );
        }

        return response()->json([
            'message' => 'Đã gửi phản hồi đánh giá.',
            'data' => $this->formatReview($review->fresh(['product.subcategory.category', 'user'])),
        ]);
    }

    /**
     * Delete a review and resynchronize product rating stats.
     */
    public function destroy(int $id): JsonResponse
    {
        $review = Review::query()->find($id);
        if (! $review) {
            return response()->json([
                'message' => 'Không tìm thấy đánh giá.',
            ], 404);
        }

        $productId = $review->product_id;
        $review->delete();
        $this->syncProductRating($productId);

        return response()->json([
            'message' => 'Đã xóa đánh giá.',
        ]);
    }

    private function syncProductRating(int $productId): void
    {
        $approved = Review::query()
            ->where('product_id', $productId)
            ->where('status', 'approved');

        $count = $approved->count();
        $avg = $count > 0 ? round((float) $approved->avg('rating'), 1) : 0.0;

        Product::query()
            ->where('id', $productId)
            ->update([
                'rating_avg' => $avg,
                'review_count' => $count,
            ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function formatReview(Review $review): array
    {
        $category = $review->product?->subcategory?->category;

        return [
            'id' => $review->id,
            'product_id' => $review->product_id,
            'product_name' => $review->product?->name ?? '—',
            'category_id' => $category?->id,
            'category_name' => $category?->name ?? 'Khác',
            'user_id' => $review->user_id,
            'author_name' => $review->author_name,
            'rating' => (int) $review->rating,
            'comment' => $review->comment,
            'status' => $review->status,
            'admin_reply' => $review->admin_reply,
            'replied_at' => $review->replied_at?->toIso8601String(),
            'created_at' => $review->created_at?->toIso8601String(),
        ];
    }
}
