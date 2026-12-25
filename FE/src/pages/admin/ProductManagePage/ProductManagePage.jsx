import { useEffect, useRef, useState } from 'react'
import { formatPrice } from '../../../data/products'
import './ProductManagePage.css'

const INITIAL_PRODUCTS = [
  {
    id: 1,
    name: 'Yonex Astrox 88D Pro',
    sku: 'GC-VOT-001',
    category: 'Vợt cầu lông',
    colors: ['#0B5132', '#171D18'],
    sizeLabel: '3U / 4U',
    warranty: '6 tháng',
    price: 3890000,
    stock: 24,
    image: '/images/Products/racket.jpeg',
    imageName: 'racket.jpeg',
    alt: 'Yonex Astrox 88D Pro',
    description:
      'Vợt tấn công chuyên nghiệp dành cho đánh đôi cầu sau, thân cứng trung bình, khung Aero+Box Frame trợ lực mạnh mẽ.',
  },
  {
    id: 2,
    name: 'Yonex Nanoflare 1000Z',
    sku: 'GC-VOT-002',
    category: 'Vợt cầu lông',
    colors: ['#D97706', '#171D18'],
    sizeLabel: '4U',
    warranty: '6 tháng',
    price: 4190000,
    stock: 7,
    image: '/images/Products/racket1.jpeg',
    imageName: 'racket1.jpeg',
    alt: 'Yonex Nanoflare 1000Z',
    description:
      'Vợt tốc độ cao đầu nhẹ, khung AERO Frame giúp vung vợt nhanh và phản tạt linh hoạt trên lưới.',
  },
  {
    id: 3,
    name: 'Giày Yonex Power Cushion 65Z3',
    sku: 'GC-GIA-014',
    category: 'Giày cầu lông',
    colors: ['#FFFFFF', '#168447'],
    sizeLabel: '39-43',
    warranty: '_',
    price: 2650000,
    stock: 18,
    image: '/images/Products/shoes.jpeg',
    imageName: 'shoes.jpeg',
    alt: 'Giày Yonex Power Cushion 65Z3',
    description:
      'Giày cầu lông bám sân thảm vượt trội với đệm Power Cushion+ hấp thụ chấn động tối ưu.',
  },
  {
    id: 4,
    name: 'Áo thi đấu Goodminton Pro',
    sku: 'GC-AO-021',
    category: 'Trang phục',
    colors: ['#168447', '#FFFFFF'],
    sizeLabel: 'M / L / XL',
    warranty: '_',
    price: 490000,
    stock: 45,
    image: '/images/Products/shirt.jpeg',
    imageName: 'shirt.jpeg',
    alt: 'Áo thi đấu Goodminton Pro',
    description:
      'Áo thi đấu chất liệu Dry-Fit siêu thoáng khí, thấm hút mồ hôi nhanh và co giãn 4 chiều.',
  },
  {
    id: 5,
    name: 'Túi vợt Pro 9 Ngăn',
    sku: 'GC-PK-008',
    category: 'Phụ kiện',
    colors: ['#171D18', '#0B5132'],
    sizeLabel: '9 Ngăn',
    warranty: '_',
    price: 1450000,
    stock: 0,
    image: '/images/Products/backpack.jpeg',
    imageName: 'backpack.jpeg',
    alt: 'Túi vợt Pro 9 Ngăn',
    description:
      'Bao vợt đa năng 9 ngăn có ngăn cách nhiệt bảo vệ khung vợt và ngăn đựng giày riêng biệt.',
  },
  {
    id: 6,
    name: 'Ống cầu lông Thành Công 77',
    sku: 'GC-PK-019',
    category: 'Phụ kiện',
    colors: ['#FFFFFF'],
    sizeLabel: '12 Quả',
    warranty: '_',
    price: 265000,
    stock: 6,
    image: '/images/Products/caulong.jpeg',
    imageName: 'caulong.jpeg',
    alt: 'Ống cầu lông Thành Công 77',
    description:
      'Ống cầu lông vũ tự nhiên 12 quả bay ổn định, đạt chuẩn luyện tập và thi đấu phong trào.',
  },
]

const CATEGORY_OPTIONS = ['Vợt cầu lông', 'Giày cầu lông', 'Trang phục', 'Phụ kiện']

const WARRANTY_OPTIONS = [
  { label: '6 tháng', value: '6 tháng' },
  { label: '3 tháng', value: '3 tháng' },
  { label: '12 tháng', value: '12 tháng' },
  { label: 'Không áp dụng (_)', value: '_' },
]

function getStockStatus(stock) {
  if (stock <= 0) return { label: 'Hết hàng', variant: 'danger', note: 'Tạm hết hàng' }
  if (stock < 10) return { label: 'Sắp hết', variant: 'warning', note: 'Cần nhập thêm' }
  return { label: 'Còn hàng', variant: 'success', note: 'Sẵn sàng mở bán' }
}

function parseProductSubPath(adminSubPath) {
  if (!adminSubPath) return null
  if (adminSubPath === 'new') return { mode: 'create' }
  const parts = adminSubPath.split('/').filter(Boolean)
  const parsedId = Number(parts[0])
  if (!Number.isFinite(parsedId)) return null
  if (parts[1] === 'edit') return { mode: 'edit', productId: parsedId }
  return { mode: 'detail', productId: parsedId }
}

function buildEditForm(product) {
  return {
    sku: product.sku,
    category: product.category,
    name: product.name,
    description: product.description || '',
    image: product.image,
    imageName: product.imageName || 'racket.jpeg',
    price: String(product.price),
    stock: String(product.stock),
    sizeLabel: product.sizeLabel,
    warranty: product.warranty || '_',
  }
}

function buildCreateForm(nextNumber) {
  return {
    sku: `GC-PRD-${String(nextNumber).padStart(3, '0')}`,
    category: 'Vợt cầu lông',
    name: '',
    description: '',
    image: '/images/Products/racket.jpeg',
    imageName: 'racket.jpeg',
    price: '1500000',
    stock: '10',
    sizeLabel: '3U / 4U',
    warranty: '6 tháng',
  }
}

function ProductManagePage({
  adminSubPath = '',
  onNavigateSubPath,
  registerOpenModal,
  registerBackFromSubView,
  onViewStorefrontProduct,
}) {
  const [products, setProducts] = useState(INITIAL_PRODUCTS)
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [stockFilter, setStockFilter] = useState('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [formState, setFormState] = useState(null)
  const [toastMessage, setToastMessage] = useState('')
  const toastTimerRef = useRef(null)

  const showToast = (msg) => {
    setToastMessage(msg)
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => setToastMessage(''), 2500)
  }

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    }
  }, [])

  const subView = parseProductSubPath(adminSubPath)
  const activeProduct = subView?.productId
    ? products.find((item) => item.id === subView.productId) || null
    : null

  const resolvedFormState =
    formState ??
    (subView?.mode === 'edit' && activeProduct
      ? buildEditForm(activeProduct)
      : subView?.mode === 'create'
        ? buildCreateForm(products.length + 1)
        : null)

  const navigateSubView = (nextSubPath) => {
    onNavigateSubPath?.(nextSubPath)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  const openDetailView = (product) => {
    setFormState(null)
    navigateSubView(`${product.id}`)
  }

  const openEditView = (product) => {
    setFormState(buildEditForm(product))
    navigateSubView(`${product.id}/edit`)
  }

  const openCreateView = () => {
    setFormState(buildCreateForm(products.length + 1))
    navigateSubView('new')
  }

  const closeSubView = () => {
    setFormState(null)
    navigateSubView('')
  }

  useEffect(() => {
    registerBackFromSubView?.(closeSubView)
    return () => registerBackFromSubView?.(null)
  })

  useEffect(() => {
    registerOpenModal?.(openCreateView)
    return () => registerOpenModal?.(null)
  })

  const handleImageUpload = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    const previewUrl = URL.createObjectURL(file)
    setFormState((prev) => ({
      ...(prev ?? resolvedFormState),
      image: previewUrl,
      imageName: file.name,
    }))
  }

  const handleSaveForm = (event) => {
    event.preventDefault()
    if (!resolvedFormState || !subView) return

    const cleanName = resolvedFormState.name.trim() || 'Sản phẩm mới'
    const cleanSku =
      resolvedFormState.sku.trim().toUpperCase() || `GC-PRD-${products.length + 1}`
    const parsedPrice = Math.max(0, Number(resolvedFormState.price) || 0)
    const parsedStock = Math.max(0, Number.parseInt(resolvedFormState.stock, 10) || 0)
    const cleanSize = resolvedFormState.sizeLabel.trim() || 'Tiêu chuẩn'

    if (subView.mode === 'edit' && activeProduct) {
      setProducts((prev) =>
        prev.map((item) =>
          item.id === activeProduct.id
            ? {
                ...item,
                sku: cleanSku,
                category: resolvedFormState.category,
                name: cleanName,
                description: resolvedFormState.description.trim(),
                image: resolvedFormState.image,
                imageName: resolvedFormState.imageName,
                alt: cleanName,
                price: parsedPrice,
                stock: parsedStock,
                sizeLabel: cleanSize,
                warranty: resolvedFormState.warranty,
              }
            : item,
        ),
      )
      closeSubView()
      showToast(`Đã lưu thay đổi sản phẩm: ${cleanName}`)
      return
    }

    const newProduct = {
      id: Date.now(),
      name: cleanName,
      sku: cleanSku,
      category: resolvedFormState.category,
      colors: ['#168447', '#171D18'],
      sizeLabel: cleanSize,
      warranty: resolvedFormState.warranty,
      price: parsedPrice,
      stock: parsedStock,
      image: resolvedFormState.image,
      imageName: resolvedFormState.imageName,
      alt: cleanName,
      description: resolvedFormState.description.trim(),
    }
    setProducts((prev) => [newProduct, ...prev])
    closeSubView()
    showToast(`Đã thêm sản phẩm mới: ${cleanName}`)
  }

  const handleDeleteProduct = (id) => {
    setProducts((prev) => prev.filter((item) => item.id !== id))
    showToast('Đã xóa sản phẩm khỏi danh sách.')
  }

  const handleResetFilters = () => {
    setSearchQuery('')
    setCategoryFilter('all')
    setStockFilter('all')
    setCurrentPage(1)
  }

  if (subView?.mode === 'detail' && activeProduct) {
    const status = getStockStatus(activeProduct.stock)
    return (
      <div className="prod-subpage">
        <section className="prod-card" aria-label="Thông tin cơ bản">
          <div className="prod-card__header">
            <span className="prod-card__icon" aria-hidden="true">
              <span className="material-symbols-outlined">inventory_2</span>
            </span>
            <div>
              <h2 className="prod-card__title">Thông tin cơ bản</h2>
              <p className="prod-card__subtitle">
                Mã SKU, danh mục và mô tả chi tiết sản phẩm
              </p>
            </div>
          </div>

          <div className="prod-inner-box">
            <div className="prod-form-grid-2">
              <div className="prod-field">
                <span className="prod-field__label">Mã SKU</span>
                <div className="prod-field__static is-mono">{activeProduct.sku}</div>
              </div>

              <div className="prod-field">
                <span className="prod-field__label">Trạng thái kho</span>
                <div className="prod-field__static">
                  <span>{status.note}</span>
                  <span className={`prod-stock__badge prod-stock__badge--${status.variant}`}>
                    {status.label}
                  </span>
                </div>
              </div>
            </div>

            <div className="prod-form-grid-2">
              <div className="prod-field">
                <span className="prod-field__label">Tên sản phẩm</span>
                <div className="prod-field__static is-name">{activeProduct.name}</div>
              </div>

              <div className="prod-field">
                <span className="prod-field__label">Danh mục</span>
                <div className="prod-field__static">{activeProduct.category}</div>
              </div>
            </div>

            <div className="prod-field">
              <span className="prod-field__label">Mô tả sản phẩm</span>
              <div className="prod-field__static is-multiline">
                {activeProduct.description || 'Chưa có mô tả chi tiết cho sản phẩm này.'}
              </div>
            </div>
          </div>
        </section>

        <section className="prod-card" aria-label="Hình ảnh sản phẩm">
          <div className="prod-card__header">
            <span className="prod-card__icon" aria-hidden="true">
              <span className="material-symbols-outlined">image</span>
            </span>
            <div>
              <h2 className="prod-card__title">Hình ảnh sản phẩm</h2>
              <p className="prod-card__subtitle">
                Ảnh đại diện hiển thị trên bảng quản lý và trang cửa hàng
              </p>
            </div>
          </div>

          <div className="prod-image-dashed">
            <img
              src={activeProduct.image}
              alt={activeProduct.alt}
              className="prod-image-dashed__thumb"
            />
            <div>
              <p className="prod-image-dashed__name">
                {activeProduct.imageName || 'product.jpeg'}
              </p>
              <p className="prod-image-dashed__desc">
                Ảnh sản phẩm chính thức đang hiển thị tại trang Cửa hàng và Chi tiết sản phẩm.
              </p>
            </div>
          </div>
        </section>

        <section className="prod-card" aria-label="Giá bán, tồn kho và thông số">
          <div className="prod-card__header">
            <span className="prod-card__icon" aria-hidden="true">
              <span className="material-symbols-outlined">tune</span>
            </span>
            <div>
              <h2 className="prod-card__title">Giá bán, tồn kho &amp; thông số</h2>
              <p className="prod-card__subtitle">
                Giá niêm yết, số lượng trong kho, biến thể kích cỡ và bảo hành
              </p>
            </div>
          </div>

          <div className="prod-form-grid-4">
            <div className="prod-field">
              <span className="prod-field__label">Giá bán</span>
              <div className="prod-field__static is-price">
                {formatPrice(activeProduct.price)}
              </div>
            </div>

            <div className="prod-field">
              <span className="prod-field__label">Tồn kho</span>
              <div className="prod-field__static">{activeProduct.stock} sản phẩm</div>
            </div>

            <div className="prod-field">
              <span className="prod-field__label">Kích cỡ / Trọng lượng</span>
              <div className="prod-field__static">{activeProduct.sizeLabel}</div>
            </div>

            <div className="prod-field">
              <span className="prod-field__label">Bảo hành</span>
              <div className="prod-field__static">{activeProduct.warranty || '_'}</div>
            </div>
          </div>

          <div>
            <button
              type="button"
              onClick={() => onViewStorefrontProduct?.()}
              className="prod-dashed-link"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                storefront
              </span>
              <span>Xem trang sản phẩm ngoài cửa hàng</span>
            </button>
          </div>
        </section>

        <div className="prod-subpage-actions">
          <button
            type="button"
            onClick={closeSubView}
            className="prod-subpage-btn is-secondary"
          >
            Quay lại
          </button>

          <a
            href={`#/admin/products/${activeProduct.id}/edit`}
            onClick={(event) => {
              event.preventDefault()
              openEditView(activeProduct)
            }}
            className="prod-subpage-btn is-primary"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              edit
            </span>
            <span>Chỉnh sửa sản phẩm</span>
          </a>
        </div>
      </div>
    )
  }

  if ((subView?.mode === 'edit' || subView?.mode === 'create') && resolvedFormState) {
    const isCreateMode = subView.mode === 'create'
    return (
      <form className="prod-subpage" onSubmit={handleSaveForm}>
        <section className="prod-card" aria-label="Thông tin cơ bản">
          <div className="prod-card__header">
            <span className="prod-card__icon" aria-hidden="true">
              <span className="material-symbols-outlined">
                {isCreateMode ? 'add_box' : 'edit_note'}
              </span>
            </span>
            <div>
              <h2 className="prod-card__title">Thông tin cơ bản</h2>
              <p className="prod-card__subtitle">
                {isCreateMode
                  ? 'Nhập tên sản phẩm, mã SKU, danh mục và mô tả'
                  : 'Cập nhật tên sản phẩm, mã SKU, danh mục và mô tả'}
              </p>
            </div>
          </div>

          <div className="prod-inner-box">
            <div className="prod-form-grid-2">
              <label className="prod-field">
                <span className="prod-field__label">Mã SKU *</span>
                <input
                  type="text"
                  required
                  value={resolvedFormState.sku}
                  readOnly={!isCreateMode}
                  onChange={(event) =>
                    setFormState((prev) => ({
                      ...(prev ?? resolvedFormState),
                      sku: event.target.value,
                    }))
                  }
                  placeholder="VD: GC-VOT-007"
                  className="prod-field__input is-mono"
                />
              </label>

              <label className="prod-field">
                <span className="prod-field__label">Danh mục *</span>
                <select
                  value={resolvedFormState.category}
                  onChange={(event) =>
                    setFormState((prev) => ({
                      ...(prev ?? resolvedFormState),
                      category: event.target.value,
                    }))
                  }
                  className="prod-field__select"
                >
                  {CATEGORY_OPTIONS.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="prod-field">
              <span className="prod-field__label">Tên sản phẩm *</span>
              <input
                type="text"
                required
                value={resolvedFormState.name}
                onChange={(event) =>
                  setFormState((prev) => ({
                    ...(prev ?? resolvedFormState),
                    name: event.target.value,
                  }))
                }
                placeholder="VD: Yonex Astrox 88D Pro"
                className="prod-field__input"
              />
            </label>

            <label className="prod-field">
              <span className="prod-field__label">Mô tả sản phẩm</span>
              <textarea
                rows={3}
                value={resolvedFormState.description}
                onChange={(event) =>
                  setFormState((prev) => ({
                    ...(prev ?? resolvedFormState),
                    description: event.target.value,
                  }))
                }
                placeholder="Nhập thông tin chi tiết, chất liệu và công nghệ nổi bật..."
                className="prod-field__textarea"
              />
            </label>
          </div>
        </section>

        <section className="prod-card" aria-label="Hình ảnh sản phẩm">
          <div className="prod-card__header">
            <span className="prod-card__icon" aria-hidden="true">
              <span className="material-symbols-outlined">image</span>
            </span>
            <div>
              <h2 className="prod-card__title">Hình ảnh sản phẩm</h2>
              <p className="prod-card__subtitle">
                Tải lên hoặc chọn ảnh đại diện sản phẩm
              </p>
            </div>
          </div>

          <div className="prod-image-dashed is-upload">
            <span className="material-symbols-outlined prod-upload-icon" aria-hidden="true">
              upload
            </span>
            <p className="prod-upload-label">
              Kéo thả ảnh vào đây hoặc{' '}
              <label className="prod-upload-link">
                chọn file
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImageUpload}
                  hidden
                />
              </label>
            </p>
            <p className="prod-upload-hint">PNG, JPG, JPEG (tối đa 5MB mỗi ảnh)</p>
          </div>
        </section>

        <section className="prod-card" aria-label="Giá bán, tồn kho và thông số">
          <div className="prod-card__header">
            <span className="prod-card__icon" aria-hidden="true">
              <span className="material-symbols-outlined">tune</span>
            </span>
            <div>
              <h2 className="prod-card__title">Giá bán, tồn kho &amp; thông số</h2>
              <p className="prod-card__subtitle">
                Thiết lập giá niêm yết, số lượng tồn kho, kích cỡ và bảo hành
              </p>
            </div>
          </div>

          <div className="prod-form-grid-4">
            <label className="prod-field">
              <span className="prod-field__label">Giá bán (₫) *</span>
              <input
                type="number"
                min={0}
                required
                value={resolvedFormState.price}
                onChange={(event) =>
                  setFormState((prev) => ({
                    ...(prev ?? resolvedFormState),
                    price: event.target.value,
                  }))
                }
                className="prod-field__input is-mono"
              />
            </label>

            <label className="prod-field">
              <span className="prod-field__label">Số lượng tồn kho *</span>
              <input
                type="number"
                min={0}
                required
                value={resolvedFormState.stock}
                onChange={(event) =>
                  setFormState((prev) => ({
                    ...(prev ?? resolvedFormState),
                    stock: event.target.value,
                  }))
                }
                className="prod-field__input is-mono"
              />
            </label>

            <label className="prod-field">
              <span className="prod-field__label">Kích cỡ / Trọng lượng</span>
              <input
                type="text"
                value={resolvedFormState.sizeLabel}
                onChange={(event) =>
                  setFormState((prev) => ({
                    ...(prev ?? resolvedFormState),
                    sizeLabel: event.target.value,
                  }))
                }
                placeholder="VD: 3U / 4U"
                className="prod-field__input"
              />
            </label>

            <label className="prod-field">
              <span className="prod-field__label">Bảo hành</span>
              <select
                value={resolvedFormState.warranty}
                onChange={(event) =>
                  setFormState((prev) => ({
                    ...(prev ?? resolvedFormState),
                    warranty: event.target.value,
                  }))
                }
                className="prod-field__select"
              >
                {WARRANTY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>

        <div className="prod-subpage-actions">
          <button
            type="button"
            onClick={closeSubView}
            className="prod-subpage-btn is-secondary"
          >
            Hủy
          </button>
          <button type="submit" className="prod-subpage-btn is-primary">
            <span className="material-symbols-outlined" aria-hidden="true">
              save
            </span>
            <span>{isCreateMode ? 'Thêm sản phẩm' : 'Lưu sản phẩm'}</span>
          </button>
        </div>
      </form>
    )
  }

  const normalizedQuery = searchQuery.trim().toLowerCase()
  const filteredProducts = products.filter((item) => {
    const matchesSearch =
      !normalizedQuery ||
      item.name.toLowerCase().includes(normalizedQuery) ||
      item.sku.toLowerCase().includes(normalizedQuery)
    const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter
    const statusLabel = getStockStatus(item.stock).label
    const matchesStock = stockFilter === 'all' || statusLabel === stockFilter
    return matchesSearch && matchesCategory && matchesStock
  })

  const totalCount = 42 + products.length
  const inStockCount = products.filter((item) => item.stock > 0).length + 37
  const lowStockCount = products.filter((item) => item.stock > 0 && item.stock < 10).length + 3
  const outOfStockCount = products.filter((item) => item.stock <= 0).length

  const kpiStats = [
    {
      id: 'total',
      label: 'Tổng sản phẩm',
      value: totalCount,
      hint: '+4 mẫu tháng này',
      hintVariant: 'primary',
      icon: 'inventory_2',
      iconTone: 'primary',
      valueTone: 'default',
    },
    {
      id: 'selling',
      label: 'Đang mở bán',
      value: inStockCount,
      hint: '87,5% danh mục',
      hintVariant: 'muted',
      icon: 'check_circle',
      iconTone: 'neutral',
      valueTone: 'default',
    },
    {
      id: 'low',
      label: 'Sắp hết hàng',
      value: lowStockCount,
      hint: 'Tồn kho dưới 10',
      hintVariant: 'muted',
      icon: 'warning',
      iconTone: 'warning',
      valueTone: 'warning',
    },
    {
      id: 'out',
      label: 'Hết hàng',
      value: outOfStockCount,
      hint: 'Cần nhập bổ sung',
      hintVariant: 'danger',
      icon: 'production_quantity_limits',
      iconTone: 'danger',
      valueTone: 'danger',
    },
  ]

  return (
    <div className="admin-products">
      <section aria-label="Thống kê kho sản phẩm" className="prod-kpi-grid">
        {kpiStats.map((stat) => (
          <article key={stat.id} className="prod-kpi-card">
            <div className="prod-kpi-card__info">
              <p className="prod-kpi-card__label">{stat.label}</p>
              <p
                className={`prod-kpi-card__value tabular-nums prod-kpi-card__value--${stat.valueTone}`}
              >
                {stat.value}
              </p>
              <p className={`prod-kpi-card__hint prod-kpi-card__hint--${stat.hintVariant}`}>
                {stat.hint}
              </p>
            </div>
            <span
              className={`prod-kpi-card__icon prod-kpi-card__icon--${stat.iconTone}`}
              aria-hidden="true"
            >
              <span className="material-symbols-outlined">{stat.icon}</span>
            </span>
          </article>
        ))}
      </section>

      <section aria-label="Bộ lọc sản phẩm" className="prod-filter-bar">
        <div className="prod-filter-bar__search">
          <span className="material-symbols-outlined prod-filter-bar__search-icon" aria-hidden="true">
            search
          </span>
          <input
            type="search"
            aria-label="Tìm theo tên sản phẩm hoặc mã SKU"
            placeholder="Tìm theo tên sản phẩm hoặc mã SKU..."
            value={searchQuery}
            onChange={(event) => {
              setSearchQuery(event.target.value)
              setCurrentPage(1)
            }}
            className="prod-filter-bar__input"
          />
        </div>

        <select
          aria-label="Lọc theo danh mục"
          value={categoryFilter}
          onChange={(event) => {
            setCategoryFilter(event.target.value)
            setCurrentPage(1)
          }}
          className="prod-filter-bar__select"
        >
          <option value="all">Tất cả danh mục</option>
          {CATEGORY_OPTIONS.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          aria-label="Lọc theo trạng thái kho"
          value={stockFilter}
          onChange={(event) => {
            setStockFilter(event.target.value)
            setCurrentPage(1)
          }}
          className="prod-filter-bar__select"
        >
          <option value="all">Tất cả trạng thái</option>
          <option value="Còn hàng">Còn hàng</option>
          <option value="Sắp hết">Sắp hết</option>
          <option value="Hết hàng">Hết hàng</option>
        </select>

        <button
          type="button"
          onClick={handleResetFilters}
          className="prod-filter-bar__reset"
        >
          Đặt lại
        </button>
      </section>

      <section aria-label="Danh sách sản phẩm" className="prod-table-card">
        <div tabIndex={0} role="region" aria-label="Bảng quản lý sản phẩm" className="prod-table-wrap">
          <table className="prod-table">
            <thead>
              <tr>
                <th scope="col">Sản phẩm</th>
                <th scope="col">Danh mục</th>
                <th scope="col">Màu sắc &amp; Kích cỡ</th>
                <th scope="col" className="prod-table__th--right">
                  Giá bán
                </th>
                <th scope="col" className="prod-table__th--center">
                  Tồn kho
                </th>
                <th scope="col" className="prod-table__th--center">
                  Trạng thái
                </th>
                <th scope="col" className="prod-table__th--right">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.length > 0 ? (
                filteredProducts.map((product) => {
                  const status = getStockStatus(product.stock)
                  return (
                    <tr key={product.id}>
                      <th scope="row" className="prod-table__product-cell">
                        <div className="prod-item">
                          <img
                            src={product.image}
                            alt={product.alt}
                            className="prod-item__thumb"
                          />
                          <div className="prod-item__meta">
                            <p className="prod-item__name">{product.name}</p>
                            <p className="prod-item__sku">SKU: {product.sku}</p>
                          </div>
                        </div>
                      </th>
                      <td>
                        <span className="prod-category-pill">{product.category}</span>
                      </td>
                      <td>
                        <div className="prod-variants">
                          <div className="prod-variants__dots" aria-label="Màu sắc">
                            {product.colors.map((hex, index) => (
                              <span
                                key={`${product.id}-color-${index}`}
                                className="prod-variants__dot"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </div>
                          <span className="prod-variants__size">{product.sizeLabel}</span>
                        </div>
                      </td>
                      <td className="prod-table__price tabular-nums">
                        {formatPrice(product.price)}
                      </td>
                      <td className="prod-table__stock-cell">
                        <span
                          className={`prod-stock__count tabular-nums ${
                            product.stock <= 0 ? 'prod-stock__count--zero' : ''
                          }`}
                        >
                          {product.stock}
                        </span>
                      </td>
                      <td className="prod-table__status-cell">
                        <span className={`prod-stock__badge prod-stock__badge--${status.variant}`}>
                          {status.label}
                        </span>
                      </td>
                      <td>
                        <div className="prod-actions">
                          <button
                            type="button"
                            aria-label={`Xem ${product.name}`}
                            className="prod-action-btn"
                            onClick={() => openDetailView(product)}
                          >
                            <span className="material-symbols-outlined" aria-hidden="true">
                              visibility
                            </span>
                          </button>
                          <button
                            type="button"
                            aria-label={`Sửa ${product.name}`}
                            className="prod-action-btn"
                            onClick={() => openEditView(product)}
                          >
                            <span className="material-symbols-outlined" aria-hidden="true">
                              edit
                            </span>
                          </button>
                          <button
                            type="button"
                            aria-label={`Xóa ${product.name}`}
                            className="prod-action-btn prod-action-btn--danger"
                            onClick={() => handleDeleteProduct(product.id)}
                          >
                            <span className="material-symbols-outlined" aria-hidden="true">
                              delete
                            </span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td colSpan={7} className="prod-table__empty">
                    Không có sản phẩm nào phù hợp với bộ lọc hiện tại.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="prod-pagination">
          <p className="prod-pagination__summary">
            Hiển thị 1-{filteredProducts.length} trên {totalCount} sản phẩm
          </p>
          <div className="prod-pagination__controls">
            <button
              type="button"
              aria-label="Trang trước"
              className="prod-page-btn"
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                chevron_left
              </span>
            </button>
            {[1, 2, 3].map((page) => (
              <button
                key={page}
                type="button"
                aria-current={currentPage === page ? 'page' : undefined}
                className={`prod-page-btn ${currentPage === page ? 'prod-page-btn--active' : ''}`}
                onClick={() => setCurrentPage(page)}
              >
                {page}
              </button>
            ))}
            <button
              type="button"
              aria-label="Trang sau"
              className="prod-page-btn"
              onClick={() => setCurrentPage((prev) => Math.min(3, prev + 1))}
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                chevron_right
              </span>
            </button>
          </div>
        </div>
      </section>

      {toastMessage && (
        <div role="status" aria-live="polite" className="prod-toast">
          {toastMessage}
        </div>
      )}
    </div>
  )
}

export default ProductManagePage
