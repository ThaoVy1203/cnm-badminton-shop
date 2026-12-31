<?php

namespace App\Services;

use App\Models\Category;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductImage;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Throwable;

class ProductImageService
{
    public const FILE_RULES = ['image', 'mimes:jpg,jpeg,png,webp', 'max:4096'];

    public function attach(
        Request $request,
        Product $product,
        ?string $imageUrl = null,
        bool $replacePrimary = true,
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

            if ($replacePrimary) {
                $product->images()->where('is_primary', true)->update(['is_primary' => false]);
            }
            $makePrimary = $replacePrimary || ! $product->primaryImage()->exists();
            foreach ($urls as $index => $url) {
                $product->images()->updateOrCreate(['image_url' => $url], [
                    'alt_text' => $product->name,
                    'is_primary' => $makePrimary && $index === 0,
                ]);
            }
        } catch (Throwable $exception) {
            if ($paths !== []) {
                $disk->delete($paths);
            }
            throw $exception;
        }
    }

    public function deleteUnusedFile(?string $url): void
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
}
