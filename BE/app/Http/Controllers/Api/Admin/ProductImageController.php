<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Services\ProductImageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ProductImageController extends Controller
{
    public function __construct(private readonly ProductImageService $images) {}

    public function store(Request $request, int $id): JsonResponse
    {
        $request->validate([
            'images' => ['required', 'array', 'min:1', 'max:10'],
            'images.*' => ['required', ...ProductImageService::FILE_RULES],
            'image' => ['prohibited'],
        ], [
            'images.required' => 'Vui lòng chọn ảnh sản phẩm.',
            'images.max' => 'Chọn tối đa 10 ảnh mỗi lần.',
            'images.*.max' => 'Mỗi ảnh không được vượt quá 4 MB.',
            'images.*.image' => 'Chỉ chấp nhận ảnh JPG, PNG hoặc WEBP.',
        ]);

        DB::transaction(function () use ($request, $id): void {
            $product = Product::lockForUpdate()->findOrFail($id);
            $this->images->attach($request, $product, replacePrimary: false);
        });

        return response()->json(['message' => 'Đã thêm ảnh vào thư viện.'], 201);
    }

    public function setPrimary(int $id, int $imageId): JsonResponse
    {
        DB::transaction(function () use ($id, $imageId): void {
            $product = Product::lockForUpdate()->findOrFail($id);
            $image = $product->images()->findOrFail($imageId);
            if (! $image->is_primary) {
                $product->primaryImage()->update(['is_primary' => false]);
                $image->update(['is_primary' => true]);
            }
        });

        return response()->json(['message' => 'Đã đổi ảnh đại diện.']);
    }

    public function destroy(int $id, int $imageId): JsonResponse
    {
        $url = DB::transaction(function () use ($id, $imageId): string {
            $product = Product::lockForUpdate()->findOrFail($id);
            $image = $product->images()->findOrFail($imageId);
            $image->delete();

            if ($image->is_primary) {
                $product->images()->oldest('id')->first()?->update(['is_primary' => true]);
            }

            return $image->image_url;
        });

        $this->images->deleteUnusedFile($url);

        return response()->json(['message' => 'Đã xóa ảnh sản phẩm.']);
    }
}
