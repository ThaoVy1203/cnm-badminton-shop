<?php

namespace Database\Seeders;

use App\Models\Product;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ProductGallerySeeder extends Seeder
{
    public function run(): void
    {
        $catalog = json_decode(file_get_contents(__DIR__.'/catalog-images.json'), true, flags: JSON_THROW_ON_ERROR);

        DB::transaction(function () use ($catalog): void {
            $products = Product::with(['images', 'variants.color'])->whereIn('slug', array_keys($catalog))->get();
            foreach ($products as $product) {
                $gallery = $catalog[$product->slug];
                $prefix = '/images/Products/catalog/'.$product->slug.'_';
                $legacy = $product->images->whereIn('image_url', $gallery['legacy'])
                    ->sortByDesc('is_primary')->values();
                $primary = $product->images->firstWhere('is_primary', true);
                if ($primary && ! $legacy->contains($primary) && $primary->image_url !== $prefix.'01.webp') {
                    continue;
                }

                $colors = $product->variants->pluck('color')->filter()->pluck('id', 'name');
                $primaryColor = $colors->get($gallery['primary_color'] ?? '');
                foreach (array_keys($gallery['sources']) as $index) {
                    $url = sprintf('%s%02d.webp', $prefix, $index + 1);
                    $existing = $product->images->firstWhere('image_url', $url);
                    if ($existing) {
                        if ($primaryColor && $existing->color_id !== $primaryColor) {
                            $existing->update(['color_id' => $primaryColor]);
                        }
                        continue;
                    }
                    $image = $legacy->shift() ?? $product->images()->make();
                    $image->fill([
                        'image_url' => $url,
                        'color_id' => $primaryColor,
                        'alt_text' => $product->name.' - Ảnh '.($index + 1),
                        'is_primary' => $index === 0,
                    ])->save();
                }

                foreach ($gallery['color_galleries'] ?? [] as $name => $sources) {
                    if (! $colors->has($name)) {
                        continue;
                    }
                    foreach (array_keys($sources) as $index) {
                        $url = sprintf('%s%s_%02d.webp', $prefix, Str::slug($name), $index + 1);
                        $product->images()->updateOrCreate(['image_url' => $url], [
                            'color_id' => $colors->get($name),
                            'alt_text' => $product->name.' - '.$name.' - Ảnh '.($index + 1),
                            'is_primary' => false,
                        ]);
                    }
                }
            }
        });
    }
}
