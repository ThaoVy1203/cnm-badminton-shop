<?php

namespace Database\Seeders;

use App\Models\Brand;
use App\Models\Product;
use App\Models\Size;
use App\Models\Subcategory;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/** Optional demo assortment. Run after the base catalog with db:seed --class=ExtendedCatalogSeeder. */
class ExtendedCatalogSeeder extends Seeder
{
    private const ITEMS = [
        // Photo key, category, brand, model, demo price, discount, options.
        [78, 'vot-thien-cong', 'Yonex', 'Astrox 77 Play Limited Light Beige', 1590000, 5, '4U'],
        [79, 'cong-thu-toan-dien', 'Yonex', 'Arcsaber 7 Play Limited Light Beige', 1390000, null, '4U'],
        [80, 'vot-thien-cong', 'Yonex', 'Astrox 100ZZ VA Grayish Beige', 5150000, 8, '3U,4U'],
        [81, 'vot-thien-cong', 'Yonex', 'Astrox 99 Tour 2025 Black Green', 3290000, null, '4U'],
        [82, 'vot-thien-cong', 'Yonex', 'Astrox 10 Trắng Hồng', 990000, null, '4U'],
        [110, 'vot-thien-thu', 'Victor', 'Auraspeed 3200', 890000, 10, '4U'],
        [113, 'cong-thu-toan-dien', 'Victor', 'Jetspeed S12 II R', 3150000, null, '4U'],
        [53, 'giay-unisex', 'Taro', 'TR024-2 Trắng Đỏ', 620000, 10, '37,38,39,40,41,42'],
        [54, 'giay-unisex', 'Mizuno', 'Wave Fang EL 2 Đen Vàng', 2190000, null, '39,40,41,42,43'],
        [55, 'giay-unisex', 'Mizuno', 'Wave Claw Pro 3 Trắng', 2950000, 5, '38,39,40,41,42'],
        [56, 'giay-unisex', 'Kumpoo', 'KH-J06 Đen', 750000, null, '37,38,39,40,41,42,43'],
        [58, 'giay-unisex', 'Victor', 'P9200 NTD AF Trắng Xanh', 2390000, 15, '39,40,41,42,43'],
        [59, 'giay-unisex', 'Victor', 'P9200 CHP W AF Trắng Xanh', 2490000, null, '38,39,40,41,42'],
        [30, 'quan-can', 'Taro', 'Grip Y QC01-26', 29000, null, ''],
        [31, 'quan-can', 'Taro', 'Grip X QC01-26', 25000, null, ''],
        [32, 'quan-can', 'Yonex', 'AC102-30 EX (túi 2 cuộn)', 99000, 10, ''],
        [33, 'quan-can', 'VS', 'One Piece VG124', 39000, null, ''],
        [34, 'quan-can', 'VS', 'One Piece VG123', 39000, 5, ''],
        [0, 'ao', 'Yonex', 'TPM3413 RW4ZZ Navy Peony', 490000, 10, 'S,M,L,XL'],
        [1, 'ao', 'Yonex', 'TRL3524 RW4ZZ Orchid Tint', 420000, null, 'S,M,L'],
        [3, 'ao', 'Yonex', 'TRL3524 RW4ZZ Dream Blue', 420000, 5, 'S,M,L'],
        [5, 'ao', 'Yonex', 'TPM3413 RW4ZZ Đen', 490000, null, 'M,L,XL,XXL'],
        [7, 'ao', 'Yonex', 'TRM3519 RW4ZZ Winter Green', 390000, null, 'S,M,L,XL'],
        [23, 'quan', 'Yonex', 'TSM3582 ESST5 Navy Peony', 350000, null, 'S,M,L,XL'],
        [24, 'quan', 'Yonex', 'TSM3582 ESST5 Ultimate Gray', 350000, 10, 'S,M,L,XL'],
        [26, 'quan', 'Hundred', '5M275 Đen Vàng', 269000, null, 'M,L,XL'],
        [27, 'quan', 'Beyono', 'QPK01 Nam Trắng', 199000, null, 'M,L,XL,XXL'],
        [28, 'quan', 'Beyono', 'QPK01 Nam Đen', 199000, 10, 'M,L,XL,XXL'],
    ];

    public function run(): void
    {
        $photos = json_decode(file_get_contents(__DIR__.'/catalog-images.json'), true, flags: JSON_THROW_ON_ERROR);
        DB::transaction(function () use ($photos): void {
            $categories = Subcategory::all()->keyBy('slug');
            $sizes = Size::all()->keyBy(fn (Size $s) => $s->group.':'.$s->value);
            foreach (self::ITEMS as [$key, $slug, $brandName, $model, $price, $discount, $options]) {
                [$type, $group, $usage] = match ($slug) {
                    'ao' => ['Áo cầu lông', 'apparel_size', 'Áo tập và thi đấu cầu lông.'],
                    'quan' => ['Quần cầu lông', 'apparel_size', 'Quần ngắn dùng khi di chuyển và tập luyện trên sân.'],
                    'giay-unisex' => ['Giày cầu lông', 'shoe_size', 'Giày dùng trên sân cầu lông trong nhà.'],
                    'quan-can' => ['Quấn cán vợt', null, 'Dùng để thay lớp quấn trên tay cầm vợt cầu lông.'],
                    'vot-thien-thu' => ['Vợt cầu lông', 'weight', 'Phù hợp lối chơi phòng thủ và phản tạt nhanh.'],
                    'vot-thien-cong' => ['Vợt cầu lông', 'weight', 'Dành cho người thích tấn công và đập cầu từ cuối sân.'],
                    'cong-thu-toan-dien' => ['Vợt cầu lông', 'weight', 'Lựa chọn cân bằng giữa tấn công và phòng thủ.'],
                };
                $brand = Brand::firstOrCreate(['slug' => Str::slug($brandName)], ['name' => $brandName, 'is_active' => true]);
                $name = "$type $brandName $model";
                $product = Product::firstOrCreate(['slug' => Str::slug($name)], [
                    'name' => $name, 'brand_id' => $brand->id, 'subcategory_id' => $categories[$slug]->id,
                    'price' => $price, 'discount_percent' => $discount, 'is_active' => true,
                    'description' => "$name. $usage", 'highlight_summary' => $usage,
                    'highlights' => [$usage],
                    'specs' => [
                        ['label' => 'Thương hiệu', 'value' => $brandName],
                        ['label' => 'Dòng sản phẩm', 'value' => $model],
                        ['label' => 'Phân loại', 'value' => $categories[$slug]->name],
                    ],
                ]);
                if (! $product->wasRecentlyCreated) {
                    continue;
                }
                $product->images()->create(['image_url' => $photos[$key]['image'], 'alt_text' => $name, 'is_primary' => true]);
                foreach (explode(',', $options) as $size) {
                    $product->variants()->create([
                        'sku' => 'GM-DEMO-'.$key.'-'.($size ?: 'STD'),
                        'size_id' => $group ? $sizes[$group.':'.$size]->id : null,
                        'stock_quantity' => $group ? 10 : 40, 'is_active' => true,
                    ]);
                }
            }

            // Remove only mismatched gallery links from the original demo data.
            foreach ([
                'vot-cau-long-yonex-astrox-77-pro' => ['/images/Products/racket1.jpeg', '/images/Categories/racket.jpeg'],
                'vot-cau-long-yonex-nanoflare-800-pro' => ['/images/Products/racket.jpeg'],
                'vot-cau-long-victor-thruster-ryuga-ii' => ['/images/Products/racket.jpeg'],
            ] as $slug => $urls) {
                Product::where('slug', $slug)->firstOrFail()->images()
                    ->where('is_primary', false)->whereIn('image_url', $urls)->delete();
            }
        });
    }
}
