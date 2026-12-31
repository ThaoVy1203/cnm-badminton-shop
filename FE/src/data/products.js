export const categories = [
  {
    id: 1,
    slug: 'vot-cau-long',
    name: 'Vợt cầu lông',
    description: '120+ mẫu công thủ toàn diện',
    image: '/images/Categories/racket.jpeg',
    alt: 'Vợt cầu lông chính hãng',
  },
  {
    id: 2,
    slug: 'giay-cau-long',
    name: 'Giày cầu lông',
    description: 'Đệm êm, chống lật cổ chân',
    image: '/images/Categories/shoes.jpeg',
    alt: 'Giày cầu lông bám sân',
  },
  {
    id: 3,
    slug: 'quan-ao-the-thao',
    name: 'Quần áo thể thao',
    description: 'Thoáng khí, thấm hút nhanh',
    image: '/images/Categories/clothes.jpeg',
    alt: 'Quần áo thể thao cầu lông',
  },
  {
    id: 4,
    slug: 'phu-kien',
    name: 'Phụ kiện',
    description: 'Cước, quấn cán, ống cầu, bao vợt',
    image: '/images/Categories/phukien.jpeg',
    alt: 'Phụ kiện cầu lông cước quấn cán',
  },
]

export const brandOptions = [
  { value: 'YONEX', label: 'Yonex' },
  { value: 'VICTOR', label: 'Victor' },
  { value: 'LI-NING', label: 'Li-Ning' },
]

export const playStyles = {
  attack: 'Tấn công',
  defense: 'Phòng thủ',
  balanced: 'Cân bằng',
}

export const priceRangeOptions = [
  { value: 'all', label: 'Tất cả mức giá' },
  { value: 'under-1m', label: 'Dưới 1.000.000₫' },
  { value: '1m-3m', label: '1.000.000₫ – 3.000.000₫' },
  { value: 'over-3m', label: 'Trên 3.000.000₫' },
]

export const sortOptions = [
  { value: 'featured', label: 'Nổi bật' },
  { value: 'price-asc', label: 'Giá: Thấp đến Cao' },
  { value: 'price-desc', label: 'Giá: Cao đến Thấp' },
  { value: 'rating', label: 'Đánh giá cao nhất' },
]

const defaultDetailReviews = [
  {
    id: 1,
    author: 'Minh Tuấn',
    rating: '5.0',
    comment:
      'Bản 4U G5 cầm rất vừa tay, đập cầu đầm và thoát cầu. Shop căng sẵn 11kg chuẩn lực, nhận vợt đánh được ngay.',
  },
  {
    id: 2,
    author: 'Hoàng Nam',
    rating: '5.0',
    comment:
      'Vợt chính hãng đầy đủ tem Sunrise, đóng gói cẩn thận. Đánh đôi cầu sau rất ổn định.',
  },
  {
    id: 3,
    author: 'Thu Hà',
    rating: '4.8',
    comment:
      'Nhân viên tư vấn nhiệt tình, giao hàng nội thành Đà Nẵng trong ngày rất nhanh.',
  },
]

export const products = [
  {
    id: 1,
    code: 'ASTROX 77 PRO',
    category: 'racket',
    brand: 'YONEX',
    name: 'Vợt cầu lông Yonex Astrox 77 Pro',
    shortName: 'Yonex Astrox 77 Pro',
    price: 3490000,
    originalPrice: 3890000,
    rating: 4.9,
    reviewCount: 128,
    soldCount: 340,
    stockLabel: 'Còn hàng',
    badge: { text: '-10%', variant: 'discount' },
    isSale: true,
    isNew: false,
    tags: ['bestseller', 'sale'],
    image: '/images/Products/racket.jpeg',
    alt: 'Vợt cầu lông Yonex Astrox 77 Pro',
    gallery: [
      {
        src: '/images/Products/racket.jpeg',
        alt: 'Vợt cầu lông Yonex Astrox 77 Pro - Toàn thân',
      },
      {
        src: '/images/Products/racket1.jpeg',
        alt: 'Vợt cầu lông Yonex Astrox 77 Pro - Chi tiết khung',
      },
      {
        src: '/images/Categories/racket.jpeg',
        alt: 'Vợt cầu lông Yonex Astrox 77 Pro - Chi tiết cán vợt',
      },
    ],
    description:
      'Dòng vợt tấn công linh hoạt được nhiều tay vợt phong trào và bán chuyên ưa chuộng, hỗ trợ lực đập cầu đầm tay và kiểm soát cầu ổn định trong từng pha phản tạt.',
    optionGroups: [
      {
        id: 'color',
        label: 'Màu sắc',
        options: ['Xanh Ngọc / Đen', 'Đỏ Cam / Đen'],
      },
      {
        id: 'weight',
        label: 'Trọng lượng',
        options: ['3U', '4U'],
      },
    ],
    specs: [
      { label: 'Thương hiệu', value: 'Yonex (Nhật Bản)' },
      { label: 'Trọng lượng', value: '3U (~88g) · 4U (~83g)' },
      { label: 'Màu sắc', value: 'Xanh Ngọc / Đen · Đỏ Cam / Đen' },
      { label: 'Bảo hành', value: '6 tháng chính hãng' },
    ],
    highlightSummary:
      'Astrox 77 Pro sử dụng vật liệu Flex Fuse ở khớp nối chữ T giúp hấp thụ chấn động tốt hơn, giảm rung đầu vợt khi tiếp cầu và cho cảm giác đánh đầm tay.',
    highlights: [
      'Công nghệ Flex Fuse giảm rung đầu vợt',
      'Khung Aero+Box vung vợt nhanh, ổn định',
      'Phù hợp đánh đôi cầu sau & đánh đơn',
    ],
    detailReviews: defaultDetailReviews,
  },
  {
    id: 2,
    code: 'NANOFLARE 800 PRO',
    category: 'racket',
    brand: 'YONEX',
    name: 'Vợt cầu lông Yonex Nanoflare 800 Pro',
    shortName: 'Yonex Nanoflare 800 Pro',
    price: 4150000,
    originalPrice: null,
    rating: 4.8,
    reviewCount: 94,
    soldCount: 215,
    stockLabel: 'Còn hàng',
    badge: { text: 'Mới', variant: 'new' },
    isSale: false,
    isNew: true,
    tags: ['bestseller', 'new'],
    image: '/images/Products/racket1.jpeg',
    alt: 'Vợt Yonex Nanoflare 800 Pro',
    gallery: [
      {
        src: '/images/Products/racket1.jpeg',
        alt: 'Vợt Yonex Nanoflare 800 Pro - Toàn thân',
      },
      {
        src: '/images/Products/racket.jpeg',
        alt: 'Vợt Yonex Nanoflare 800 Pro - Khung vợt',
      },
      {
        src: '/images/Categories/racket.jpeg',
        alt: 'Vợt Yonex Nanoflare 800 Pro - Cán vợt',
      },
    ],
    description:
      'Vợt tốc độ cao cho lối chơi phản tạt nhanh và ép cầu liên tục, mặt vợt mở rộng giúp tăng độ ổn định khi trả giao và phòng thủ.',
    optionGroups: [
      {
        id: 'color',
        label: 'Màu sắc',
        options: ['Xanh Rừng Đậm', 'Đen / Bạc'],
      },
      {
        id: 'weight',
        label: 'Trọng lượng',
        options: ['3U', '4U'],
      },
    ],
    specs: [
      { label: 'Thương hiệu', value: 'Yonex (Nhật Bản)' },
      { label: 'Trọng lượng', value: '3U (~88g) · 4U (~83g)' },
      { label: 'Điểm cân bằng', value: 'Nhẹ đầu (Tốc độ)' },
      { label: 'Bảo hành', value: '6 tháng chính hãng' },
    ],
    highlightSummary:
      'Công nghệ Sonic Flare System và khung mỏng giúp tăng tốc độ vung vợt rõ rệt trong các pha cầu nhanh trên lưới.',
    highlights: [
      'Phản tạt và xoay trở cực nhanh',
      'Khung Carbon Modulus cao bền bỉ',
      'Lý tưởng cho đánh đôi cầu trước',
    ],
    detailReviews: defaultDetailReviews,
  },
  {
    id: 3,
    code: 'COMFORT Z3 WIDE',
    category: 'shoes',
    brand: 'YONEX',
    name: 'Giày Yonex Comfort Z3 Wide',
    shortName: 'Giày Yonex Comfort Z3 Wide',
    price: 2690000,
    originalPrice: 3150000,
    rating: 4.9,
    reviewCount: 76,
    soldCount: 189,
    stockLabel: 'Còn hàng',
    badge: { text: '-15%', variant: 'discount' },
    isSale: true,
    isNew: false,
    tags: ['bestseller', 'sale'],
    image: '/images/Products/shoes.jpeg',
    alt: 'Giày cầu lông Yonex Power Cushion Comfort Z3',
    gallery: [
      {
        src: '/images/Products/shoes.jpeg',
        alt: 'Giày Yonex Comfort Z3 Wide - Góc nghiêng',
      },
      {
        src: '/images/Categories/shoes.jpeg',
        alt: 'Giày Yonex Comfort Z3 Wide - Tổng thể',
      },
      {
        src: '/images/Products/shoes.jpeg',
        alt: 'Giày Yonex Comfort Z3 Wide - Đế bám sân',
      },
    ],
    description:
      'Form Wide thoải mái cho bàn chân người Việt, trang bị đệm Power Cushion+ giúp giảm chấn tối đa khi bật nhảy và tiếp đất liên tục.',
    optionGroups: [
      {
        id: 'color',
        label: 'Màu sắc',
        options: ['Đen / Bạc hà', 'Trắng / Đen'],
      },
      {
        id: 'size',
        label: 'Kích cỡ',
        options: ['40', '41', '42', '43'],
      },
    ],
    specs: [
      { label: 'Thương hiệu', value: 'Yonex (Nhật Bản)' },
      { label: 'Form giày', value: 'Wide (Bè ngang)' },
      { label: 'Đệm giảm chấn', value: 'Power Cushion+' },
      { label: 'Bảo hành', value: '6 tháng chính hãng' },
    ],
    highlightSummary:
      'Thiết kế đế Radial Blade giúp bám sân đa hướng, hạn chế trượt và bảo vệ cổ chân an toàn trong mọi bước di chuyển tốc độ cao.',
    highlights: [
      'Đệm Power Cushion+ êm ái, đàn hồi tốt',
      'Đế cao su non chống trượt tối ưu',
      'Form rộng thoáng khí, dễ mang cả buổi',
    ],
    detailReviews: defaultDetailReviews,
  },
  {
    id: 4,
    code: 'VICTOR PRO TOUR',
    category: 'bag',
    brand: 'VICTOR',
    name: 'Balo cầu lông Victor Pro Tour',
    shortName: 'Balo Victor Pro Tour',
    price: 1490000,
    originalPrice: null,
    rating: 4.7,
    reviewCount: 42,
    soldCount: 124,
    stockLabel: 'Còn hàng',
    badge: { text: 'Mới', variant: 'new' },
    isSale: false,
    isNew: true,
    tags: ['bestseller', 'new'],
    image: '/images/Products/backpack.jpeg',
    alt: 'Balo cầu lông Victor Pro Tour',
    gallery: [
      {
        src: '/images/Products/backpack.jpeg',
        alt: 'Balo cầu lông Victor Pro Tour - Mặt trước',
      },
      {
        src: '/images/Categories/phukien.jpeg',
        alt: 'Balo cầu lông Victor Pro Tour - Phụ kiện kèm theo',
      },
      {
        src: '/images/Products/backpack.jpeg',
        alt: 'Balo cầu lông Victor Pro Tour - Chi tiết khóa kéo',
      },
    ],
    description:
      'Balo thi đấu chuyên nghiệp với ngăn đựng vợt chống sốc, ngăn giày riêng thoáng khí và chất liệu vải trượt nước bền bỉ.',
    optionGroups: [
      {
        id: 'color',
        label: 'Màu sắc',
        options: ['Đen / Xanh lá', 'Xám / Đen'],
      },
    ],
    specs: [
      { label: 'Thương hiệu', value: 'Victor (Đài Loan)' },
      { label: 'Sức chứa', value: '2–3 cây vợt + 1 đôi giày' },
      { label: 'Chất liệu', value: 'Polyester trượt nước' },
      { label: 'Bảo hành', value: '6 tháng đường may' },
    ],
    highlightSummary:
      'Quai đeo đệm mút thoáng khí giúp phân bổ trọng lượng đều, mang thoải mái khi di chuyển tới sân cầu mỗi ngày.',
    highlights: [
      'Ngăn vợt riêng có đệm bảo vệ khung',
      'Ngăn giày đáy thoáng khí sạch sẽ',
      'Nhiều ngăn phụ đựng ống cầu và quấn cán',
    ],
    detailReviews: defaultDetailReviews,
  },
  {
    id: 5,
    code: 'LN-TEAM-2026',
    category: 'apparel',
    brand: 'LI-NING',
    name: 'Áo thi đấu Li-Ning National Team',
    shortName: 'Áo thi đấu Li-Ning',
    price: 690000,
    originalPrice: null,
    rating: 4.8,
    reviewCount: 61,
    soldCount: 168,
    stockLabel: 'Còn hàng',
    badge: { text: 'Mới', variant: 'new' },
    isSale: false,
    isNew: true,
    tags: ['new'],
    image: '/images/Products/shirt.jpeg',
    alt: 'Áo thi đấu Li-Ning National Team',
    gallery: [
      {
        src: '/images/Products/shirt.jpeg',
        alt: 'Áo thi đấu Li-Ning National Team - Mặt trước',
      },
      {
        src: '/images/Categories/clothes.jpeg',
        alt: 'Áo thi đấu Li-Ning National Team - Phối đồ sân đấu',
      },
      {
        src: '/images/Products/shirt.jpeg',
        alt: 'Áo thi đấu Li-Ning National Team - Chi tiết vải',
      },
    ],
    description:
      'Chất vải AT DRY co giãn 4 chiều siêu nhẹ, thoát mồ hôi nhanh và không bết dính khi thi đấu cường độ cao.',
    optionGroups: [
      {
        id: 'color',
        label: 'Màu sắc',
        options: ['Xanh Ngọc', 'Trắng'],
      },
      {
        id: 'size',
        label: 'Kích cỡ',
        options: ['M', 'L', 'XL'],
      },
    ],
    specs: [
      { label: 'Thương hiệu', value: 'Li-Ning' },
      { label: 'Chất liệu', value: 'Polyester co giãn 4 chiều' },
      { label: 'Công nghệ', value: 'AT DRY nhanh khô' },
      { label: 'Đổi trả', value: 'Đổi size trong 7 ngày' },
    ],
    highlightSummary:
      'Đường may phẳng chống ma sát vùng vai giúp bạn vung vợt thoải mái trong suốt trận đấu dài.',
    highlights: [
      'Thấm hút mồ hôi và khô nhanh',
      'Co giãn linh hoạt theo từng động tác',
      'Giữ form tốt sau nhiều lần giặt',
    ],
    detailReviews: defaultDetailReviews,
  },
  {
    id: 6,
    code: 'YONEX AS-30',
    category: 'accessories',
    brand: 'YONEX',
    name: 'Ống cầu lông Yonex Aerosensa 30',
    shortName: 'Ống cầu Yonex AS-30',
    price: 520000,
    originalPrice: null,
    rating: 4.9,
    reviewCount: 210,
    soldCount: 620,
    stockLabel: 'Còn hàng',
    badge: null,
    isSale: false,
    isNew: false,
    tags: [],
    image: '/images/Products/caulong.jpeg',
    alt: 'Ống cầu lông Yonex Aerosensa 30',
    gallery: [
      {
        src: '/images/Products/caulong.jpeg',
        alt: 'Ống cầu lông Yonex Aerosensa 30',
      },
      {
        src: '/images/Categories/phukien.jpeg',
        alt: 'Phụ kiện cầu lông chính hãng',
      },
      {
        src: '/images/Products/caulong.jpeg',
        alt: 'Quả cầu lông vũ Yonex Aerosensa 30',
      },
    ],
    description:
      'Ống 12 quả cầu lông vũ tự nhiên cao cấp, quỹ đạo bay ổn định, độ bền tốt phù hợp cho tập luyện nâng cao và giao lưu CLB.',
    optionGroups: [
      {
        id: 'speed',
        label: 'Tốc độ cầu',
        options: ['Speed 2 (Việt Nam)', 'Speed 3 (Phòng lạnh)'],
      },
    ],
    specs: [
      { label: 'Thương hiệu', value: 'Yonex (Nhật Bản)' },
      { label: 'Quy cách', value: '12 quả / ống' },
      { label: 'Chất liệu', value: 'Lông ngỗng tự nhiên' },
      { label: 'Xuất xứ', value: 'Chính hãng Yonex' },
    ],
    highlightSummary:
      'Đế gỗ bần tự nhiên tạo tiếng nổ rõ và cảm giác tiếp cầu chân thực ở mọi lực đánh.',
    highlights: [
      'Đường bay ổn định, không rung lắc',
      'Lông dày chịu lực đập cầu tốt',
      'Bảo quản ẩm chuẩn khi xuất kho',
    ],
    detailReviews: defaultDetailReviews,
  },
  {
    id: 7,
    code: 'THRUSTER RYUGA II',
    category: 'racket',
    brand: 'VICTOR',
    name: 'Vợt cầu lông Victor Thruster Ryuga II',
    shortName: 'Victor Thruster Ryuga II',
    price: 2850000,
    originalPrice: 3250000,
    rating: 4.8,
    reviewCount: 53,
    soldCount: 147,
    stockLabel: 'Còn hàng',
    badge: { text: '-12%', variant: 'discount' },
    isSale: true,
    isNew: false,
    tags: ['sale'],
    image: '/images/Categories/racket.jpeg',
    alt: 'Vợt cầu lông Victor Thruster Ryuga II',
    gallery: [
      {
        src: '/images/Categories/racket.jpeg',
        alt: 'Vợt Victor Thruster Ryuga II - Toàn thân',
      },
      {
        src: '/images/Products/racket.jpeg',
        alt: 'Vợt Victor Thruster Ryuga II - Chi tiết khung',
      },
      {
        src: '/images/Products/racket1.jpeg',
        alt: 'Vợt Victor Thruster Ryuga II - Chi tiết cán vợt',
      },
    ],
    description:
      'Cây vợt thiên công nổi tiếng với công nghệ tay cầm Free Core giúp truyền lực mượt mà, tối ưu uy lực những cú smash cuối sân.',
    optionGroups: [
      {
        id: 'color',
        label: 'Màu sắc',
        options: ['Tím Đen', 'Trắng / Xanh'],
      },
      {
        id: 'weight',
        label: 'Trọng lượng',
        options: ['3U', '4U'],
      },
    ],
    specs: [
      { label: 'Thương hiệu', value: 'Victor (Đài Loan)' },
      { label: 'Trọng lượng', value: '3U · 4U' },
      { label: 'Lối đánh', value: 'Thiên công mạnh mẽ' },
      { label: 'Bảo hành', value: '6 tháng chính hãng' },
    ],
    highlightSummary:
      'Thiết kế khung Power Box cứng cáp giúp ổn định mặt vợt khi căng mức kg cao và hạn chế xoắn trục.',
    highlights: [
      'Cán Free Core đàn hồi mượt',
      'Trợ lực tốt cho cú đập cuối sân',
      'Chịu mức căng cước cao ổn định',
    ],
    detailReviews: defaultDetailReviews,
  },
  {
    id: 8,
    code: 'LN-COMBO-NO1',
    category: 'accessories',
    brand: 'LI-NING',
    name: 'Combo quấn cán và cước Li-Ning No.1',
    shortName: 'Combo quấn cán & cước Li-Ning',
    price: 185000,
    originalPrice: null,
    rating: 4.7,
    reviewCount: 89,
    soldCount: 412,
    stockLabel: 'Còn hàng',
    badge: null,
    isSale: false,
    isNew: false,
    tags: [],
    image: '/images/Categories/phukien.jpeg',
    alt: 'Combo quấn cán và cước Li-Ning No.1',
    gallery: [
      {
        src: '/images/Categories/phukien.jpeg',
        alt: 'Combo quấn cán và cước Li-Ning No.1',
      },
      {
        src: '/images/Products/caulong.jpeg',
        alt: 'Phụ kiện thi đấu Goodminton',
      },
      {
        src: '/images/Categories/phukien.jpeg',
        alt: 'Chi tiết dây cước Li-Ning No.1',
      },
    ],
    description:
      'Bộ đôi tiết kiệm gồm 1 cuộn cước Li-Ning No.1 âm thanh nổ lớn và quấn cán êm tay thấm hút mồ hôi tốt.',
    optionGroups: [
      {
        id: 'color',
        label: 'Màu quấn cán',
        options: ['Đen', 'Xanh lá', 'Trắng'],
      },
    ],
    specs: [
      { label: 'Thương hiệu', value: 'Li-Ning' },
      { label: 'Đường kính cước', value: '0.65 mm' },
      { label: 'Bao gồm', value: '1 dây cước + 1 quấn cán' },
      { label: 'Hỗ trợ', value: 'Miễn phí công đan tại shop' },
    ],
    highlightSummary:
      'Phù hợp cho người chơi cần bộ dây nảy cầu, tiếng đánh giòn và cảm giác cầm chắc tay trong thời tiết nóng.',
    highlights: [
      'Cước 0.65mm trợ lực và nổ tiếng rõ',
      'Quấn cán bám tay, thấm hút nhanh',
      'Hỗ trợ căng vợt máy điện tử tại shop',
    ],
    detailReviews: defaultDetailReviews,
  },
]

export const reviews = [
  {
    id: 1,
    rating: 5,
    quote:
      '“Mình mới chơi nên được nhân viên tư vấn cây Yonex Astrox 77 Pro 4U, căng cước 10.5kg đánh rất thoát cầu và dễ làm quen.”',
    author: 'Nguyễn Minh Tuấn',
    meta: 'CLB Cầu Lông Tân Bình · TP.HCM',
  },
  {
    id: 2,
    rating: 5,
    quote:
      '“Đặt đôi Comfort Z3 hôm trước hôm sau nhận được ngay. Đóng gói kỹ, tem chống giả đầy đủ, đi êm và bám sân cực tốt.”',
    author: 'Trần Thảo Vy',
    meta: 'Hội viên phong trào · Hà Nội',
  },
  {
    id: 3,
    rating: 5,
    quote:
      '“Chatbot gợi ý size giày và loại cước rất chính xác. Thanh toán thẻ nhanh gọn, sẽ tiếp tục ủng hộ Goodminton.”',
    author: 'Lê Hoàng Nam',
    meta: 'Khách hàng thân thiết · Đà Nẵng',
  },
]

export function getProductById(productId) {
  return products.find((item) => item.id === Number(productId)) || products[0]
}

export function getRelatedProducts(productId, count = 4) {
  return products.filter((item) => item.id !== Number(productId)).slice(0, count)
}

export function formatPrice(amount) {
  return `${amount.toLocaleString('vi-VN')}₫`
}
