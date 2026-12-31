<?php

namespace Database\Seeders;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Color;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\ProductVariant;
use App\Models\Size;
use App\Models\Subcategory;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class CatalogSeeder extends Seeder
{
    /**
     * Seed brands, categories, subcategories, colors, sizes, products, images, and variants.
     */
    public function run(): void
    {
        // 1. Brands
        $brandMap = [];
        foreach (['Yonex', 'Victor', 'Li-Ning'] as $brandName) {
            $slug = Str::slug($brandName);
            $brandMap[$brandName] = Brand::updateOrCreate(
                ['slug' => $slug],
                ['name' => $brandName, 'is_active' => true]
            );
        }

        // 2. Categories & Subcategories (matching FE/src/data/categories.js + FE/public/images/Categories)
        $categoryTree = [
            [
                'name' => 'Vợt cầu lông',
                'slug' => 'vot-cau-long',
                'description' => 'Lựa chọn theo lối đánh cá nhân từ tấn công uy lực, phòng thủ linh hoạt đến cân bằng toàn diện.',
                'image_url' => '/images/Categories/racket.jpeg',
                'subcategories' => ['Vợt thiên công', 'Vợt thiên thủ', 'Công thủ toàn diện'],
            ],
            [
                'name' => 'Giày cầu lông',
                'slug' => 'giay-cau-long',
                'description' => 'Đế cao su non chống trượt, đệm giảm chấn bảo vệ cổ chân khi di chuyển tốc độ cao trên sân.',
                'image_url' => '/images/Categories/shoes.jpeg',
                'subcategories' => ['Giày nam', 'Giày nữ', 'Giày unisex'],
            ],
            [
                'name' => 'Thời trang',
                'slug' => 'thoi-trang',
                'description' => 'Trang phục thi đấu và tập luyện chất liệu co giãn 4 chiều, thấm hút mồ hôi nhanh.',
                'image_url' => '/images/Categories/clothes.jpeg',
                'subcategories' => ['Áo', 'Quần', 'Váy', 'Bộ thể thao'],
            ],
            [
                'name' => 'Túi & Balo',
                'slug' => 'tui-balo',
                'description' => 'Thiết kế ngăn cách nhiệt bảo vệ khung vợt, ngăn đựng giày riêng biệt tiện lợi khi ra sân.',
                'image_url' => '/images/Categories/backpack.jpeg',
                'subcategories' => ['Túi vợt', 'Balo cầu lông'],
            ],
            [
                'name' => 'Phụ kiện',
                'slug' => 'phu-kien',
                'description' => 'Đầy đủ phụ kiện thiết yếu cho mọi buổi tập và giải đấu từ quả cầu, cước đến quấn cán.',
                'image_url' => '/images/Categories/phukien.jpeg',
                'subcategories' => ['Quả cầu', 'Dây cước', 'Quấn cán', 'Tất', 'Băng bảo vệ', 'Phụ kiện khác'],
            ],
        ];

        $subcategoryMap = [];
        foreach ($categoryTree as $catData) {
            $category = Category::updateOrCreate(
                ['slug' => $catData['slug']],
                [
                    'name' => $catData['name'],
                    'description' => $catData['description'],
                    'image_url' => $catData['image_url'],
                    'is_visible' => true,
                ]
            );

            foreach ($catData['subcategories'] as $subName) {
                $subSlug = Str::slug($subName);
                $subcategoryMap[$subName] = Subcategory::updateOrCreate(
                    ['slug' => $subSlug],
                    [
                        'category_id' => $category->id,
                        'name' => $subName,
                        'play_style' => match ($subSlug) {
                            'vot-thien-cong' => 'attack',
                            'vot-thien-thu' => 'defense',
                            'cong-thu-toan-dien' => 'balanced',
                            default => null,
                        },
                        'is_visible' => true,
                    ]
                );
            }
        }

        // 3. Colors
        $colorDefinitions = [
            'Xanh Ngọc / Đen' => '#0B5132',
            'Đỏ Cam / Đen' => '#C2410C',
            'Xanh Rừng Đậm' => '#0F3D2E',
            'Đen / Bạc' => '#4B5563',
            'Đen / Bạc hà' => '#171D18',
            'Trắng / Đen' => '#E5E7EB',
            'Đen / Xanh lá' => '#168447',
            'Xám / Đen' => '#6B7280',
            'Xanh Ngọc' => '#0D9488',
            'Trắng' => '#FFFFFF',
            'Tím Đen' => '#4C1D95',
            'Trắng / Xanh' => '#2563EB',
            'Đen' => '#111827',
            'Xanh lá' => '#16A34A',
        ];

        $colorMap = [];
        foreach ($colorDefinitions as $name => $hex) {
            $colorMap[$name] = Color::updateOrCreate(
                ['name' => $name],
                ['hex_code' => $hex, 'is_active' => true]
            );
        }

        // 4. Sizes (ordered cleanly by insertion so ORDER BY id is natural)
        $sizeGroups = [
            'weight' => ['3U', '4U', '5U'],
            'shoe_size' => ['36', '37', '38', '39', '40', '41', '42', '43', '44'],
            'apparel_size' => ['S', 'M', 'L', 'XL', 'XXL'],
            'speed' => ['Speed 2 (Việt Nam)', 'Speed 3 (Phòng lạnh)'],
        ];

        $sizeMap = [];
        foreach ($sizeGroups as $group => $values) {
            foreach ($values as $value) {
                $sizeMap[$group][$value] = Size::updateOrCreate(
                    ['group' => $group, 'value' => $value],
                    ['is_active' => true]
                );
            }
        }

        // 5. Products, Images & Variants (matching FE/src/data/products.js)
        $productsData = [
            [
                'name' => 'Vợt cầu lông Yonex Astrox 77 Pro',
                'brand' => 'Yonex',
                'subcategory' => 'Vợt thiên công',
                'price' => 3890000,
                'discount_percent' => 10,
                'sold_count' => 340,
                'warranty_months' => 6,
                'warranty_note' => 'Bảo hành 6 tháng lỗi kỹ thuật khung vợt từ nhà sản xuất (không áp dụng va chạm hoặc căng vượt mức kg quy định).',
                'description' => 'Dòng vợt tấn công linh hoạt được nhiều tay vợt phong trào và bán chuyên ưa chuộng, hỗ trợ lực đập cầu đầm tay và kiểm soát cầu ổn định trong từng pha phản tạt.',
                'highlight_summary' => 'Astrox 77 Pro sử dụng vật liệu Flex Fuse ở khớp nối chữ T giúp hấp thụ chấn động tốt hơn, giảm rung đầu vợt khi tiếp cầu và cho cảm giác đánh đầm tay.',
                'highlights' => [
                    'Công nghệ Flex Fuse giảm rung đầu vợt',
                    'Khung Aero+Box vung vợt nhanh, ổn định',
                    'Phù hợp đánh đôi cầu sau & đánh đơn',
                ],
                'specs' => [
                    ['label' => 'Thương hiệu', 'value' => 'Yonex (Nhật Bản)'],
                    ['label' => 'Trọng lượng', 'value' => '3U (~88g) · 4U (~83g)'],
                    ['label' => 'Bảo hành', 'value' => '6 tháng chính hãng'],
                ],
                'rating_avg' => 4.9,
                'review_count' => 128,
                'images' => [
                    ['url' => '/images/Products/racket.jpeg', 'alt' => 'Yonex Astrox 77 Pro - Toàn thân', 'primary' => true],
                    ['url' => '/images/Products/racket1.jpeg', 'alt' => 'Yonex Astrox 77 Pro - Chi tiết khung', 'primary' => false],
                    ['url' => '/images/Categories/racket.jpeg', 'alt' => 'Yonex Astrox 77 Pro - Chi tiết cán vợt', 'primary' => false],
                ],
                'variants' => [
                    ['color' => 'Xanh Ngọc / Đen', 'group' => 'weight', 'size' => '3U', 'sku' => 'AX77P-XANH-3U', 'stock' => 8],
                    ['color' => 'Xanh Ngọc / Đen', 'group' => 'weight', 'size' => '4U', 'sku' => 'AX77P-XANH-4U', 'stock' => 15],
                    ['color' => 'Đỏ Cam / Đen', 'group' => 'weight', 'size' => '3U', 'sku' => 'AX77P-DO-3U', 'stock' => 5],
                    ['color' => 'Đỏ Cam / Đen', 'group' => 'weight', 'size' => '4U', 'sku' => 'AX77P-DO-4U', 'stock' => 10],
                ],
            ],
            [
                'name' => 'Vợt cầu lông Yonex Nanoflare 800 Pro',
                'brand' => 'Yonex',
                'subcategory' => 'Vợt thiên thủ',
                'price' => 4150000,
                'discount_percent' => null,
                'sold_count' => 215,
                'warranty_months' => 6,
                'warranty_note' => 'Bảo hành 6 tháng lỗi kỹ thuật khung vợt chính hãng.',
                'description' => 'Vợt tốc độ cao cho lối chơi phản tạt nhanh và ép cầu liên tục, mặt vợt mở rộng giúp tăng độ ổn định khi trả giao và phòng thủ.',
                'highlight_summary' => 'Công nghệ Sonic Flare System và khung mỏng giúp tăng tốc độ vung vợt rõ rệt trong các pha cầu nhanh trên lưới.',
                'highlights' => [
                    'Phản tạt và xoay trở cực nhanh',
                    'Khung Carbon Modulus cao bền bỉ',
                    'Lý tưởng cho đánh đôi cầu trước',
                ],
                'specs' => [
                    ['label' => 'Thương hiệu', 'value' => 'Yonex (Nhật Bản)'],
                    ['label' => 'Trọng lượng', 'value' => '3U (~88g) · 4U (~83g)'],
                    ['label' => 'Điểm cân bằng', 'value' => 'Nhẹ đầu (Tốc độ)'],
                    ['label' => 'Bảo hành', 'value' => '6 tháng chính hãng'],
                ],
                'rating_avg' => 4.8,
                'review_count' => 94,
                'images' => [
                    ['url' => '/images/Products/racket1.jpeg', 'alt' => 'Yonex Nanoflare 800 Pro - Toàn thân', 'primary' => true],
                    ['url' => '/images/Products/racket.jpeg', 'alt' => 'Yonex Nanoflare 800 Pro - Khung vợt', 'primary' => false],
                ],
                'variants' => [
                    ['color' => 'Xanh Rừng Đậm', 'group' => 'weight', 'size' => '3U', 'sku' => 'NF800P-XANH-3U', 'stock' => 4],
                    ['color' => 'Xanh Rừng Đậm', 'group' => 'weight', 'size' => '4U', 'sku' => 'NF800P-XANH-4U', 'stock' => 9],
                    ['color' => 'Đen / Bạc', 'group' => 'weight', 'size' => '4U', 'sku' => 'NF800P-DEN-4U', 'stock' => 6],
                ],
            ],
            [
                'name' => 'Giày Yonex Comfort Z3 Wide',
                'brand' => 'Yonex',
                'subcategory' => 'Giày unisex',
                'price' => 3150000,
                'discount_percent' => 15,
                'sold_count' => 189,
                'warranty_months' => null,
                'warranty_note' => null,
                'description' => 'Form Wide thoải mái cho bàn chân người Việt, trang bị đệm Power Cushion+ giúp giảm chấn tối đa khi bật nhảy và tiếp đất liên tục.',
                'highlight_summary' => 'Thiết kế đế Radial Blade giúp bám sân đa hướng, hạn chế trượt và bảo vệ cổ chân an toàn trong mọi bước di chuyển tốc độ cao.',
                'highlights' => [
                    'Đệm Power Cushion+ êm ái, đàn hồi tốt',
                    'Đế cao su non chống trượt tối ưu',
                    'Form rộng thoáng khí, dễ mang cả buổi',
                ],
                'specs' => [
                    ['label' => 'Thương hiệu', 'value' => 'Yonex (Nhật Bản)'],
                    ['label' => 'Form giày', 'value' => 'Wide (Bè ngang)'],
                    ['label' => 'Đệm giảm chấn', 'value' => 'Power Cushion+'],
                ],
                'rating_avg' => 4.9,
                'review_count' => 76,
                'images' => [
                    ['url' => '/images/Products/shoes.jpeg', 'alt' => 'Giày Yonex Comfort Z3 Wide - Góc nghiêng', 'primary' => true],
                    ['url' => '/images/Categories/shoes.jpeg', 'alt' => 'Giày Yonex Comfort Z3 Wide - Tổng thể', 'primary' => false],
                ],
                'variants' => [
                    ['color' => 'Đen / Bạc hà', 'group' => 'shoe_size', 'size' => '40', 'sku' => 'CZ3-DBH-40', 'stock' => 6],
                    ['color' => 'Đen / Bạc hà', 'group' => 'shoe_size', 'size' => '41', 'sku' => 'CZ3-DBH-41', 'stock' => 10],
                    ['color' => 'Đen / Bạc hà', 'group' => 'shoe_size', 'size' => '42', 'sku' => 'CZ3-DBH-42', 'stock' => 7],
                    ['color' => 'Trắng / Đen', 'group' => 'shoe_size', 'size' => '41', 'sku' => 'CZ3-TD-41', 'stock' => 5],
                    ['color' => 'Trắng / Đen', 'group' => 'shoe_size', 'size' => '43', 'sku' => 'CZ3-TD-43', 'stock' => 3],
                ],
            ],
            [
                'name' => 'Balo cầu lông Victor Pro Tour',
                'brand' => 'Victor',
                'subcategory' => 'Balo cầu lông',
                'price' => 1490000,
                'discount_percent' => null,
                'sold_count' => 124,
                'warranty_months' => 6,
                'warranty_note' => 'Bảo hành 6 tháng lỗi đường may và khóa kéo.',
                'description' => 'Balo thi đấu chuyên nghiệp với ngăn đựng vợt chống sốc, ngăn giày riêng thoáng khí và chất liệu vải trượt nước bền bỉ.',
                'highlight_summary' => 'Quai đeo đệm mút thoáng khí giúp phân bổ trọng lượng đều, mang thoải mái khi di chuyển tới sân cầu mỗi ngày.',
                'highlights' => [
                    'Ngăn vợt riêng có đệm bảo vệ khung',
                    'Ngăn giày đáy thoáng khí sạch sẽ',
                    'Nhiều ngăn phụ đựng ống cầu và quấn cán',
                ],
                'specs' => [
                    ['label' => 'Thương hiệu', 'value' => 'Victor (Đài Loan)'],
                    ['label' => 'Sức chứa', 'value' => '2–3 cây vợt + 1 đôi giày'],
                    ['label' => 'Chất liệu', 'value' => 'Polyester trượt nước'],
                ],
                'rating_avg' => 4.7,
                'review_count' => 42,
                'images' => [
                    ['url' => '/images/Products/backpack.jpeg', 'alt' => 'Balo cầu lông Victor Pro Tour - Mặt trước', 'primary' => true],
                    ['url' => '/images/Categories/backpack.jpeg', 'alt' => 'Balo cầu lông Victor Pro Tour - Chi tiết', 'primary' => false],
                ],
                'variants' => [
                    ['color' => 'Đen / Xanh lá', 'group' => null, 'size' => null, 'sku' => 'VPT-BAG-DXL', 'stock' => 14],
                    ['color' => 'Xám / Đen', 'group' => null, 'size' => null, 'sku' => 'VPT-BAG-XD', 'stock' => 0],
                ],
            ],
            [
                'name' => 'Áo thi đấu Li-Ning National Team',
                'brand' => 'Li-Ning',
                'subcategory' => 'Áo',
                'price' => 690000,
                'discount_percent' => null,
                'sold_count' => 168,
                'warranty_months' => null,
                'warranty_note' => null,
                'description' => 'Chất vải AT DRY co giãn 4 chiều siêu nhẹ, thoát mồ hôi nhanh và không bết dính khi thi đấu cường độ cao.',
                'highlight_summary' => 'Đường may phẳng chống ma sát vùng vai giúp bạn vung vợt thoải mái trong suốt trận đấu dài.',
                'highlights' => [
                    'Thấm hút mồ hôi và khô nhanh',
                    'Co giãn linh hoạt theo từng động tác',
                    'Giữ form tốt sau nhiều lần giặt',
                ],
                'specs' => [
                    ['label' => 'Thương hiệu', 'value' => 'Li-Ning'],
                    ['label' => 'Chất liệu', 'value' => 'Polyester co giãn 4 chiều'],
                    ['label' => 'Công nghệ', 'value' => 'AT DRY nhanh khô'],
                ],
                'rating_avg' => 4.8,
                'review_count' => 61,
                'images' => [
                    ['url' => '/images/Products/shirt.jpeg', 'alt' => 'Áo thi đấu Li-Ning National Team - Mặt trước', 'primary' => true],
                    ['url' => '/images/Categories/clothes.jpeg', 'alt' => 'Áo thi đấu Li-Ning National Team - Phối đồ', 'primary' => false],
                ],
                'variants' => [
                    ['color' => 'Xanh Ngọc', 'group' => 'apparel_size', 'size' => 'M', 'sku' => 'LN-TEAM-XN-M', 'stock' => 15],
                    ['color' => 'Xanh Ngọc', 'group' => 'apparel_size', 'size' => 'L', 'sku' => 'LN-TEAM-XN-L', 'stock' => 20],
                    ['color' => 'Xanh Ngọc', 'group' => 'apparel_size', 'size' => 'XL', 'sku' => 'LN-TEAM-XN-XL', 'stock' => 10],
                    ['color' => 'Trắng', 'group' => 'apparel_size', 'size' => 'M', 'sku' => 'LN-TEAM-TR-M', 'stock' => 12],
                    ['color' => 'Trắng', 'group' => 'apparel_size', 'size' => 'L', 'sku' => 'LN-TEAM-TR-L', 'stock' => 18],
                ],
            ],
            [
                'name' => 'Ống cầu lông Yonex Aerosensa 30',
                'brand' => 'Yonex',
                'subcategory' => 'Quả cầu',
                'price' => 520000,
                'discount_percent' => null,
                'sold_count' => 620,
                'warranty_months' => null,
                'warranty_note' => null,
                'description' => 'Ống 12 quả cầu lông vũ tự nhiên cao cấp, quỹ đạo bay ổn định, độ bền tốt phù hợp cho tập luyện nâng cao và giao lưu CLB.',
                'highlight_summary' => 'Đế gỗ bần tự nhiên tạo tiếng nổ rõ và cảm giác tiếp cầu chân thực ở mọi lực đánh.',
                'highlights' => [
                    'Đường bay ổn định, không rung lắc',
                    'Lông dày chịu lực đập cầu tốt',
                    'Bảo quản ẩm chuẩn khi xuất kho',
                ],
                'specs' => [
                    ['label' => 'Thương hiệu', 'value' => 'Yonex (Nhật Bản)'],
                    ['label' => 'Quy cách', 'value' => '12 quả / ống'],
                    ['label' => 'Chất liệu', 'value' => 'Lông ngỗng tự nhiên'],
                ],
                'rating_avg' => 4.9,
                'review_count' => 210,
                'images' => [
                    ['url' => '/images/Products/caulong.jpeg', 'alt' => 'Ống cầu lông Yonex Aerosensa 30', 'primary' => true],
                    ['url' => '/images/Categories/phukien.jpeg', 'alt' => 'Phụ kiện cầu lông chính hãng', 'primary' => false],
                ],
                'variants' => [
                    ['color' => null, 'group' => 'speed', 'size' => 'Speed 2 (Việt Nam)', 'sku' => 'AS30-S2', 'stock' => 45],
                    ['color' => null, 'group' => 'speed', 'size' => 'Speed 3 (Phòng lạnh)', 'sku' => 'AS30-S3', 'stock' => 25],
                ],
            ],
            [
                'name' => 'Vợt cầu lông Victor Thruster Ryuga II',
                'brand' => 'Victor',
                'subcategory' => 'Vợt thiên công',
                'price' => 3250000,
                'discount_percent' => 12,
                'sold_count' => 147,
                'warranty_months' => 6,
                'warranty_note' => 'Bảo hành 6 tháng lỗi kỹ thuật khung vợt từ nhà sản xuất.',
                'description' => 'Cây vợt thiên công nổi tiếng với công nghệ tay cầm Free Core giúp truyền lực mượt mà, tối ưu uy lực những cú smash cuối sân.',
                'highlight_summary' => 'Thiết kế khung Power Box cứng cáp giúp ổn định mặt vợt khi căng mức kg cao và hạn chế xoắn trục.',
                'highlights' => [
                    'Cán Free Core đàn hồi mượt',
                    'Trợ lực tốt cho cú đập cuối sân',
                    'Chịu mức căng cước cao ổn định',
                ],
                'specs' => [
                    ['label' => 'Thương hiệu', 'value' => 'Victor (Đài Loan)'],
                    ['label' => 'Trọng lượng', 'value' => '3U · 4U'],
                    ['label' => 'Lối đánh', 'value' => 'Thiên công mạnh mẽ'],
                ],
                'rating_avg' => 4.8,
                'review_count' => 53,
                'images' => [
                    ['url' => '/images/Categories/racket.jpeg', 'alt' => 'Victor Thruster Ryuga II - Toàn thân', 'primary' => true],
                    ['url' => '/images/Products/racket.jpeg', 'alt' => 'Victor Thruster Ryuga II - Chi tiết khung', 'primary' => false],
                ],
                'variants' => [
                    ['color' => 'Tím Đen', 'group' => 'weight', 'size' => '3U', 'sku' => 'RYUGA2-TD-3U', 'stock' => 7],
                    ['color' => 'Tím Đen', 'group' => 'weight', 'size' => '4U', 'sku' => 'RYUGA2-TD-4U', 'stock' => 12],
                    ['color' => 'Trắng / Xanh', 'group' => 'weight', 'size' => '4U', 'sku' => 'RYUGA2-TX-4U', 'stock' => 6],
                ],
            ],
            [
                'name' => 'Combo quấn cán và cước Li-Ning No.1',
                'brand' => 'Li-Ning',
                'subcategory' => 'Dây cước',
                'price' => 185000,
                'discount_percent' => null,
                'sold_count' => 412,
                'warranty_months' => null,
                'warranty_note' => null,
                'description' => 'Bộ đôi tiết kiệm gồm 1 cuộn cước Li-Ning No.1 âm thanh nổ lớn và quấn cán êm tay thấm hút mồ hôi tốt.',
                'highlight_summary' => 'Phù hợp cho người chơi cần bộ dây nảy cầu, tiếng đánh giòn và cảm giác cầm chắc tay trong thời tiết nóng.',
                'highlights' => [
                    'Cước 0.65mm trợ lực và nổ tiếng rõ',
                    'Quấn cán bám tay, thấm hút nhanh',
                    'Hỗ trợ căng vợt máy điện tử tại shop',
                ],
                'specs' => [
                    ['label' => 'Thương hiệu', 'value' => 'Li-Ning'],
                    ['label' => 'Đường kính cước', 'value' => '0.65 mm'],
                    ['label' => 'Bao gồm', 'value' => '1 dây cước + 1 quấn cán'],
                ],
                'rating_avg' => 4.7,
                'review_count' => 89,
                'images' => [
                    ['url' => '/images/Categories/phukien.jpeg', 'alt' => 'Combo quấn cán và cước Li-Ning No.1', 'primary' => true],
                    ['url' => '/images/Products/caulong.jpeg', 'alt' => 'Phụ kiện thi đấu Goodminton', 'primary' => false],
                ],
                'variants' => [
                    ['color' => 'Đen', 'group' => null, 'size' => null, 'sku' => 'LN-NO1-DEN', 'stock' => 30],
                    ['color' => 'Xanh lá', 'group' => null, 'size' => null, 'sku' => 'LN-NO1-XL', 'stock' => 22],
                    ['color' => 'Trắng', 'group' => null, 'size' => null, 'sku' => 'LN-NO1-TR', 'stock' => 18],
                ],
            ],
        ];

        foreach ($productsData as $data) {
            $slug = Str::slug($data['name']);
            $product = Product::updateOrCreate(
                ['slug' => $slug],
                [
                    'subcategory_id' => $subcategoryMap[$data['subcategory']]->id,
                    'brand_id' => $brandMap[$data['brand']]->id,
                    'name' => $data['name'],
                    'price' => $data['price'],
                    'discount_percent' => $data['discount_percent'],
                    'sold_count' => $data['sold_count'],
                    'warranty_months' => $data['warranty_months'],
                    'warranty_note' => $data['warranty_note'],
                    'description' => $data['description'],
                    'highlight_summary' => $data['highlight_summary'],
                    'highlights' => $data['highlights'],
                    'specs' => $data['specs'],
                    'rating_avg' => $data['rating_avg'],
                    'review_count' => $data['review_count'],
                    'is_active' => true,
                ]
            );

            foreach ($data['images'] as $image) {
                ProductImage::updateOrCreate(
                    [
                        'product_id' => $product->id,
                        'image_url' => $image['url'],
                    ],
                    [
                        'alt_text' => $image['alt'],
                        'is_primary' => $image['primary'],
                    ]
                );
            }

            foreach ($data['variants'] as $variant) {
                $colorId = $variant['color'] ? $colorMap[$variant['color']]->id : null;
                $sizeId = ($variant['group'] && $variant['size'])
                    ? $sizeMap[$variant['group']][$variant['size']]->id
                    : null;

                ProductVariant::updateOrCreate(
                    [
                        'product_id' => $product->id,
                        'color_id' => $colorId,
                        'size_id' => $sizeId,
                    ],
                    [
                        'sku' => $variant['sku'],
                        'stock_quantity' => $variant['stock'],
                        'is_active' => true,
                    ]
                );
            }
        }
    }
}
