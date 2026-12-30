<?php

namespace App\Services\Chatbot;

use App\Models\Product;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

class ProductSearchService
{
    /** @return Collection<int, Product> */
    public function candidates(string $message): Collection
    {
        $query = Product::query()->where('is_active', true)
            ->whereHas('variants', fn ($q) => $q->where('stock_quantity', '>', 0))
            ->with(['brand', 'subcategory.category'])
            ->orderByDesc('sold_count')->orderBy('id');

        $text = Str::lower(Str::ascii($message));
        $max = null;
        if (preg_match('/\b(duoi|toi da|khong qua|ngan sach|den)\s*(\d+(?:[.,]\d+)*)\s*(trieu|tr|k|nghin|ngan)?\b/', $text, $match)) {
            $factor = match ($match[3] ?? '') {
                'trieu', 'tr' => 1000000,
                'k', 'nghin', 'ngan' => 1000,
                default => 1,
            };
            $amount = $factor === 1 ? str_replace(['.', ','], '', $match[2]) : str_replace(',', '.', $match[2]);
            $max = (float) $amount * $factor;
            if ($match[1] === 'duoi') {
                $max--;
            }
        }

        return $query->lazy(50)
            ->filter(fn (Product $p): bool => $max === null || $p->sale_price <= $max)
            ->take(40)->keyBy('id')->collect();
    }

    public function context(Product $product): array
    {
        return [
            'id' => $product->id,
            'name' => $product->name,
            'brand' => $product->brand?->name,
            'category' => $product->subcategory?->category?->name,
            'type' => $product->subcategory?->name,
            'price_vnd' => $product->sale_price,
            'discount_percent' => $product->discount_percent,
            'description' => Str::limit(strip_tags($product->description ?? ''), 350),
            'specs' => $product->specs,
        ];
    }

    public function card(Product $product): array
    {
        return [
            'id' => $product->id,
            'name' => $product->name,
            'price' => $product->sale_price,
            'primary_image' => $product->primaryImage?->image_url ?? $product->images()->value('image_url'),
        ];
    }
}
