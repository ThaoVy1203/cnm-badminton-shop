<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdminNotification;
use App\Models\Product;
use App\Models\Review;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReviewController extends Controller
{
    /**
     * Return latest approved reviews for the storefront homepage.
     */
    public function featured(Request $request): JsonResponse
    {
        $limit = min(12, max(1, (int) $request->query('limit', 6)));

        $reviews = Review::query()
            ->where('status', 'approved')
            ->with('product:id,name,slug')
            ->orderByDesc('rating')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit($limit)
            ->get();

        return response()->json([
            'data' => $reviews->map(fn (Review $review): array => [
                'id' => $review->id,
                'product_id' => $review->product_id,
                'product_name' => $review->product?->name ?? 'Sản phẩm Goodminton',
                'product_slug' => $review->product?->slug,
                'author_name' => $review->author_name,
                'rating' => (int) $review->rating,
                'comment' => $review->comment,
                'admin_reply' => $review->admin_reply,
                'replied_at' => $review->replied_at?->toIso8601String(),
                'created_at' => $review->created_at?->toIso8601String(),
            ])->values()->all(),
        ]);
    }

    /**
     * List approved reviews for a specific product (plus the caller's own pending reviews if authenticated).
     */
    public function indexForProduct(Request $request, string $idOrSlug): JsonResponse
    {
        $product = Product::query()
            ->where('is_active', true)
            ->when(
                ctype_digit($idOrSlug),
                fn ($q) => $q->where('id', (int) $idOrSlug),
                fn ($q) => $q->where('slug', $idOrSlug),
            )
            ->first();

        if (! $product) {
            return response()->json([
                'message' => 'Không tìm thấy sản phẩm.',
            ], 404);
        }

        $user = $request->user('sanctum');

        $reviews = Review::query()
            ->where('product_id', $product->id)
            ->where(function ($query) use ($user): void {
                $query->where('status', 'approved');
                if ($user) {
                    $query->orWhere(function ($own) use ($user): void {
                        $own->where('user_id', $user->id)
                            ->where('status', 'pending');
                    });
                }
            })
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get();

        $approved = $reviews->where('status', 'approved');
        $approvedCount = $approved->count();
        $avgRating = $approvedCount > 0 ? round((float) $approved->avg('rating'), 1) : (float) $product->rating_avg;

        return response()->json([
            'data' => $reviews->map(fn (Review $review): array => [
                'id' => $review->id,
                'author_name' => $review->author_name,
                'rating' => (int) $review->rating,
                'comment' => $review->comment,
                'status' => $review->status,
                'is_own_pending' => $user !== null && $review->user_id === $user->id && $review->status === 'pending',
                'admin_reply' => $review->admin_reply,
                'replied_at' => $review->replied_at?->toIso8601String(),
                'created_at' => $review->created_at?->toIso8601String(),
            ])->values()->all(),
            'summary' => [
                'rating_avg' => $avgRating,
                'review_count' => $approvedCount,
            ],
        ]);
    }

    /**
     * Allow an authenticated customer to submit a product review (queued for admin approval).
     */
    public function store(Request $request, string $idOrSlug): JsonResponse
    {
        $product = Product::query()
            ->where('is_active', true)
            ->when(
                ctype_digit($idOrSlug),
                fn ($q) => $q->where('id', (int) $idOrSlug),
                fn ($q) => $q->where('slug', $idOrSlug),
            )
            ->first();

        if (! $product) {
            return response()->json([
                'message' => 'Không tìm thấy sản phẩm.',
            ], 404);
        }

        $validated = $request->validate([
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'comment' => ['required', 'string', 'min:5', 'max:1000'],
        ], [
            'rating.required' => 'Vui lòng chọn số sao đánh giá.',
            'rating.min' => 'Số sao phải từ 1 đến 5.',
            'rating.max' => 'Số sao phải từ 1 đến 5.',
            'comment.required' => 'Vui lòng nhập nội dung đánh giá.',
            'comment.min' => 'Nội dung đánh giá tối thiểu 5 ký tự.',
            'comment.max' => 'Nội dung đánh giá tối đa 1000 ký tự.',
        ]);

        $user = $request->user();

        $review = Review::query()->create([
            'product_id' => $product->id,
            'user_id' => $user->id,
            'author_name' => $user->name ?: ($user->username ?: 'Khách hàng'),
            'rating' => (int) $validated['rating'],
            'comment' => trim($validated['comment']),
            'status' => 'pending',
        ]);

        AdminNotification::notify(
            'review_new',
            "Đánh giá mới ({$review->rating}★) cho {$product->name}",
            "{$review->author_name}: {$review->comment}",
            'reviews',
        );

        return response()->json([
            'message' => 'Cảm ơn bạn đã đánh giá! Đánh giá của bạn đang chờ quản trị viên duyệt hiển thị.',
            'data' => [
                'id' => $review->id,
                'author_name' => $review->author_name,
                'rating' => (int) $review->rating,
                'comment' => $review->comment,
                'status' => $review->status,
                'is_own_pending' => true,
                'admin_reply' => null,
                'replied_at' => null,
                'created_at' => $review->created_at?->toIso8601String(),
            ],
        ], 201);
    }
}
