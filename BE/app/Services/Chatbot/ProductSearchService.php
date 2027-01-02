<?php

namespace App\Services\Chatbot;

use App\Models\Brand;
use App\Models\Product;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

class ProductSearchService
{
    /** @return Collection<int, Product> */
    public function candidates(string $message, array $history = [], bool $attachment = false): Collection
    {
        $brands = Brand::pluck('name')->all();
        $filters = SearchCriteria::parse($message, $brands);
        $text = SearchCriteria::normalize($message);
        $compare = SearchCriteria::isComparison($message);
        $previous = $history ? $history[array_key_last($history)]['answer'] : '';

        // Chỉ kế thừa điều kiện cho câu nối tiếp, không mang bộ lọc cũ sang tệp hoặc loại hàng mới.
        if (! $attachment && ! $compare && ! isset($filters['group'])
            && ($filters || preg_match('/\b(con|khac|re hon|mau nay|mau do)\b/', $text))) {
            foreach (array_reverse($history) as $turn) {
                $prior = SearchCriteria::parse($turn['question'], $brands);
                $filters += $prior;
                if (isset($prior['group'])) {
                    break;
                }
            }
        }

        if (isset($filters['style']) || str_ends_with($filters['size'] ?? '', 'u')) {
            $filters['group'] = 'vot-cau-long';
        }
        // Hai mẫu trong cùng câu so sánh có thể khác màu, kích cỡ hoặc thương hiệu.
        if ($compare) {
            unset($filters['color'], $filters['size'], $filters['brands']);
        }

        // Khi khách nói "rẻ hơn", lấy lại giá hiện tại từ DB, không tin giá trong lịch sử do trình duyệt gửi.
        if (str_contains($text, 're hon') && $previous !== '') {
            $names = explode("\n", $previous);
            $names = array_map(fn ($line) => preg_replace('/ \(\d+ VND\)$/', '', trim($line)), $names);
            $reference = Product::whereIn('name', $names)->where('is_active', true)->get();
            if ($reference->isNotEmpty()) {
                [$low, $high] = $filters['budget'] ?? [0, PHP_INT_MAX];
                $filters['budget'] = [$low, min($high, $reference->min('sale_price') - 1)];
                $filters['group'] ??= $reference->first()->subcategory?->slug;
            }
        }

        $query = Product::query()->where('is_active', true)
            ->with(['brand', 'subcategory.category', 'variants.color', 'variants.size'])
            ->withWhereHas('variants', fn ($q) => $q->where('is_active', true)->where('stock_quantity', '>', 0))
            ->orderByDesc('sold_count')->orderBy('id');

        if (isset($filters['brands'])) {
            $query->whereHas('brand', fn ($q) => $q->whereIn('name', $filters['brands']));
        }
        if ($group = $filters['group'] ?? null) {
            $query->whereHas('subcategory', fn ($q) => $q->where('slug', $group)
                ->orWhereHas('category', fn ($c) => $c->where('slug', $group)));
        }
        if (isset($filters['discount'])) {
            $query->where('discount_percent', '>', 0);
        }
        [$min, $max] = $filters['budget'] ?? [0, PHP_INT_MAX];
        $words = array_unique(array_filter(explode(' ', $text), fn ($word) => strlen($word) > 1));
        $scores = [];
        $products = $query->get()->filter(function (Product $p) use ($min, $max, $filters, $words, $text, $previous, $compare, &$scores): bool {
            if ($p->sale_price < $min || $p->sale_price > $max) {
                return false;
            }
            // Màu và cỡ phải cùng tồn tại trên một biến thể còn hàng.
            $variants = $p->variants->filter(fn ($v) => (! isset($filters['size']) || strtolower($v->size?->value ?? '') === $filters['size'])
                && (! isset($filters['color']) || $this->hasColor($v->color?->name ?? $p->name, $filters['color']))
            );
            if ($variants->isEmpty()) {
                return false;
            }
            $p->setRelation('variants', $variants);
            $name = SearchCriteria::normalize($p->name);
            // Mã mẫu (100ZZ, P9200...) đáng tin hơn các từ phổ biến như "vợt" hoặc "Pro".
            $score = 0;
            foreach (array_intersect($words, explode(' ', $name)) as $word) {
                $score += preg_match('/\d/', $word) ? 5 : 1;
            }
            if (str_contains($text, $name)) {
                $score += 20;
            } elseif (str_contains($previous, $p->name) && ($compare || preg_match('/\b(mau nay|mau do|cay nay)\b/', $text))) {
                $score += 3;
            }
            if (isset($filters['style']) && $filters['style'] === $p->subcategory?->slug) {
                $score += 6;
            }
            if (preg_match('/\b(moi choi|nguoi moi|moi tap)\b/', $text)
                && preg_match('/\b(moi choi|de choi|tro luc|nguoi moi)\b/', SearchCriteria::normalize($p->description ?? ''))) {
                $score += 2;
            }
            $scores[$p->id] = $score;

            return true;
        });

        // Tên mẫu có thể chỉ nằm trong ảnh/PDF. Giữ danh mục rút gọn cho Gemini nhận diện.
        if ($attachment) {
            return $products->keyBy('id');
        }
        if (isset($filters['cheap']) && ! $compare) {
            $products = $products->sortBy('sale_price');
        } else {
            $products = $products->sortByDesc(fn (Product $p) => $scores[$p->id]);
        }

        return $products->take(8)->keyBy('id');
    }

    private function hasColor(string $name, string $color): bool
    {
        $aliases = [
            'den' => 'black', 'trang' => 'white', 'xanh' => 'green|blue|navy',
            'xanh la' => 'green', 'xanh duong' => 'blue|navy', 'xam' => 'gray|grey',
            'hong' => 'pink', 'do' => 'red', 'vang' => 'yellow', 'tim' => 'purple',
        ];
        $pattern = $aliases[$color] ?? $color;

        return (bool) preg_match('/\b(?:'.$color.'|'.$pattern.')\b/', SearchCriteria::normalize($name));
    }

    public function context(Product $product, bool $compact = false): array
    {
        $data = [
            'id' => $product->id,
            'name' => $product->name,
            'price_vnd' => $product->sale_price,
            'type' => $product->subcategory?->name,
            'options' => $product->variants->map(fn ($v) => trim(($v->color?->name ?? '').' '.($v->size?->value ?? '')))
                ->filter()->unique()->values()->all(),
        ];
        if (! $compact) {
            $data['discount_percent'] = $product->discount_percent;
            $data['description'] = Str::limit(strip_tags($product->description ?? ''), 160);
            $data['specs'] = collect($product->specs)->pluck('value', 'label')->all();
        }

        return array_filter($data);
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
