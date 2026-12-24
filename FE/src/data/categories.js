export const categoryFilters = [
  { id: 'all', label: 'Tất cả' },
  { id: 'racket', label: 'Vợt cầu lông' },
  { id: 'shoes', label: 'Giày cầu lông' },
  { id: 'apparel', label: 'Thời trang' },
  { id: 'bag', label: 'Túi & Balo' },
  { id: 'accessories', label: 'Phụ kiện' },
]

export const categoryGroups = [
  {
    id: 'racket',
    name: 'Vợt cầu lông',
    description:
      'Lựa chọn theo lối đánh cá nhân từ tấn công uy lực, phòng thủ linh hoạt đến cân bằng toàn diện.',
    subcategories: ['Vợt thiên công', 'Vợt thiên thủ', 'Công thủ toàn diện'],
    searchTerms: 'vợt cầu lông vợt thiên công vợt thiên thủ công thủ toàn diện yonex victor li-ning',
  },
  {
    id: 'shoes',
    name: 'Giày cầu lông',
    description:
      'Đế cao su non chống trượt, đệm giảm chấn bảo vệ cổ chân khi di chuyển tốc độ cao trên sân.',
    subcategories: ['Giày nam', 'Giày nữ', 'Giày unisex'],
    searchTerms: 'giày cầu lông giày nam giày nữ giày unisex bám sân êm chân',
  },
  {
    id: 'apparel',
    name: 'Thời trang',
    description:
      'Trang phục thi đấu và tập luyện chất liệu co giãn 4 chiều, thấm hút mồ hôi nhanh.',
    subcategories: ['Áo', 'Quần', 'Váy', 'Bộ thể thao'],
    searchTerms: 'thời trang áo quần váy bộ thể thao cầu lông thoáng khí',
  },
  {
    id: 'bag',
    name: 'Túi & Balo',
    description:
      'Thiết kế ngăn cách nhiệt bảo vệ khung vợt, ngăn đựng giày riêng biệt tiện lợi khi ra sân.',
    subcategories: ['Túi vợt', 'Balo cầu lông'],
    searchTerms: 'túi balo túi vợt balo cầu lông đựng vợt chống sốc',
  },
  {
    id: 'accessories',
    name: 'Phụ kiện',
    description:
      'Đầy đủ phụ kiện thiết yếu cho mọi buổi tập và giải đấu từ quả cầu, cước đến quấn cán.',
    subcategories: ['Quả cầu', 'Dây cước', 'Quấn cán', 'Tất', 'Băng bảo vệ', 'Phụ kiện khác'],
    searchTerms: 'phụ kiện quả cầu dây cước quấn cán tất băng bảo vệ phụ kiện khác',
  },
]
