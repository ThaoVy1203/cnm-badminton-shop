import { useCallback, useEffect, useRef, useState } from 'react'
import {
  createAdminProductApi,
  createAdminVariantApi,
  deleteAdminProductApi,
  deleteAdminVariantApi,
  getAdminBrandsApi,
  getAdminCategoriesApi,
  getAdminColorsApi,
  getAdminProductsApi,
  getAdminSizesApi,
  updateAdminProductApi,
  updateAdminVariantApi,
} from '../../../api/adminApi'
import { resolveAssetUrl } from '../../../api/axios'
import { formatPrice } from '../../../data/products'
import './ProductManagePage.css'

function mapAdminProduct(item) {
  return {
    id: item.id,
    name: item.name,
    sku: item.sku || `PRD-${String(item.id).padStart(3, '0')}`,
    brandId: item.brand?.id ? String(item.brand.id) : '',
    brandName: item.brand?.name || '',
    category: item.category?.name || 'Phụ kiện',
    categoryId: item.category?.id ? String(item.category.id) : '',
    subcategoryId: item.subcategory?.id ? String(item.subcategory.id) : '',
    subcategoryName: item.subcategory?.name || '',
    colors: (item.colors || []).map((c) => c.hex_code).filter(Boolean),
    sizeLabel: item.size_label || 'Tiêu chuẩn',
    warranty: item.warranty_months ? `${item.warranty_months} tháng` : '_',
    warrantyMonths: item.warranty_months ? String(item.warranty_months) : '',
    discountPercent: item.discount_percent ? String(item.discount_percent) : '',
    price: Number(item.sale_price ?? item.price ?? 0),
    basePrice: Number(item.price ?? 0),
    stock: Number(item.total_stock ?? 0),
    image: resolveAssetUrl(item.primary_image) || '/images/Products/racket.jpeg',
    imageName: item.primary_image_name || 'product.jpeg',
    alt: item.name,
    description: item.description || '',
    variants: item.variants || [],
  }
}

const WARRANTY_OPTIONS = [
  { label: 'Không áp dụng (_)', value: '' },
  { label: '3 tháng', value: '3' },
  { label: '6 tháng', value: '6' },
  { label: '12 tháng', value: '12' },
  { label: '24 tháng', value: '24' },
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
  const firstVariant = product.variants?.[0]
  return {
    sku: product.sku,
    subcategoryId: product.subcategoryId || '',
    brandId: product.brandId || '',
    colorId: firstVariant?.color?.id ? String(firstVariant.color.id) : '',
    sizeId: firstVariant?.size?.id ? String(firstVariant.size.id) : '',
    name: product.name,
    description: product.description || '',
    image: product.image,
    imageName: product.imageName || 'racket.jpeg',
    imageFile: null,
    price: String(product.basePrice || product.price),
    discountPercent: product.discountPercent || '',
    stock: String(firstVariant?.stock_quantity ?? product.stock),
    warrantyMonths: product.warrantyMonths || '',
  }
}

function buildCreateForm(nextNumber, defaultSubcategoryId = '', defaultBrandId = '') {
  return {
    sku: `GC-PRD-${String(nextNumber).padStart(3, '0')}`,
    subcategoryId: defaultSubcategoryId,
    brandId: defaultBrandId,
    colorId: '',
    sizeId: '',
    name: '',
    description: '',
    image: '/images/Products/racket.jpeg',
    imageName: 'racket.jpeg',
    imageFile: null,
    price: '1500000',
    discountPercent: '',
    stock: '10',
    warrantyMonths: '6',
  }
}

function ProductManagePage({
  adminSubPath = '',
  onNavigateSubPath,
  registerOpenModal,
  registerBackFromSubView,
  onViewStorefrontProduct,
}) {
  const [products, setProducts] = useState([])
  const [kpi, setKpi] = useState({ total: 0, in_stock: 0, low_stock: 0, out_of_stock: 0 })
  const [paginationMeta, setPaginationMeta] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [categoryOptions, setCategoryOptions] = useState([])
  const [subcategoryOptions, setSubcategoryOptions] = useState([])
  const [brandOptions, setBrandOptions] = useState([])
  const [colorOptions, setColorOptions] = useState([])
  const [sizeOptions, setSizeOptions] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [stockFilter, setStockFilter] = useState('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [formState, setFormState] = useState(null)
  const [newVariant, setNewVariant] = useState({ sku: '', colorId: '', sizeId: '', stock: '10' })
  const [toastMessage, setToastMessage] = useState('')
  const toastTimerRef = useRef(null)

  const showToast = (msg) => {
    setToastMessage(msg)
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => setToastMessage(''), 2800)
  }

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    }
  }, [])

  const fetchProducts = useCallback(
    async (page = currentPage) => {
      const stockKey =
        stockFilter === 'Còn hàng'
          ? 'in_stock'
          : stockFilter === 'Sắp hết'
            ? 'low_stock'
            : stockFilter === 'Hết hàng'
              ? 'out_of_stock'
              : 'all'

      const { items, meta, kpi: apiKpi, categories } = await getAdminProductsApi({
        page,
        per_page: 12,
        search: searchQuery.trim() || undefined,
        category_id: categoryFilter !== 'all' ? categoryFilter : undefined,
        stock_status: stockKey !== 'all' ? stockKey : undefined,
      })

      setProducts(items.map(mapAdminProduct))
      if (meta) setPaginationMeta(meta)
      if (apiKpi) setKpi(apiKpi)
      if (categories?.length) {
        setCategoryOptions(categories)
      }
    },
    [currentPage, searchQuery, categoryFilter, stockFilter],
  )

  useEffect(() => {
    let isMounted = true
    Promise.all([
      getAdminCategoriesApi().catch(() => []),
      getAdminBrandsApi().catch(() => []),
      getAdminColorsApi().catch(() => []),
      getAdminSizesApi().catch(() => []),
    ]).then(([cats, brands, colors, sizes]) => {
      if (!isMounted) return
      const flatSubs = cats.flatMap((cat) =>
        (cat.subcategories || []).map((sub) => ({
          id: String(sub.id),
          name: `${cat.name} → ${sub.name}`,
        })),
      )
      setSubcategoryOptions(flatSubs)
      setBrandOptions(brands)
      setColorOptions(colors)
      setSizeOptions(sizes)
    })
    return () => {
      isMounted = false
    }
  }, [])

  useEffect(() => {
    let isMounted = true
    const stockKey =
      stockFilter === 'Còn hàng'
        ? 'in_stock'
        : stockFilter === 'Sắp hết'
          ? 'low_stock'
          : stockFilter === 'Hết hàng'
            ? 'out_of_stock'
            : 'all'

    getAdminProductsApi({
      page: currentPage,
      per_page: 12,
      search: searchQuery.trim() || undefined,
      category_id: categoryFilter !== 'all' ? categoryFilter : undefined,
      stock_status: stockKey !== 'all' ? stockKey : undefined,
    })
      .then(({ items, meta, kpi: apiKpi, categories }) => {
        if (!isMounted) return
        setProducts(items.map(mapAdminProduct))
        if (meta) setPaginationMeta(meta)
        if (apiKpi) setKpi(apiKpi)
        if (categories?.length) {
          setCategoryOptions(categories)
        }
      })
      .catch(() => {
        if (!isMounted) return
        setProducts([])
      })
      .finally(() => {
        if (!isMounted) return
        setIsLoading(false)
      })
    return () => {
      isMounted = false
    }
  }, [currentPage, searchQuery, categoryFilter, stockFilter])

  const subView = parseProductSubPath(adminSubPath)
  const activeProduct = subView?.productId
    ? products.find((item) => item.id === subView.productId) || null
    : null

  const defaultSubId = subcategoryOptions[0]?.id || ''
  const defaultBrandId = brandOptions[0]?.id ? String(brandOptions[0].id) : ''

  const resolvedFormState =
    formState ??
    (subView?.mode === 'edit' && activeProduct
      ? buildEditForm(activeProduct)
      : subView?.mode === 'create'
        ? buildCreateForm((kpi.total || products.length) + 1, defaultSubId, defaultBrandId)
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
    setFormState(
      buildCreateForm((kpi.total || products.length) + 1, defaultSubId, defaultBrandId),
    )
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
      imageFile: file,
    }))
  }

  const handleSaveForm = async (event) => {
    event.preventDefault()
    if (!resolvedFormState || !subView || isSaving) return

    setIsSaving(true)
    try {
      const formData = new FormData()
      formData.append('name', resolvedFormState.name.trim())
      formData.append('subcategory_id', resolvedFormState.subcategoryId || defaultSubId)
      formData.append('brand_id', resolvedFormState.brandId || defaultBrandId)
      formData.append('price', String(Math.max(0, Number(resolvedFormState.price) || 0)))
      if (resolvedFormState.discountPercent) {
        formData.append('discount_percent', resolvedFormState.discountPercent)
      }
      if (resolvedFormState.warrantyMonths) {
        formData.append('warranty_months', resolvedFormState.warrantyMonths)
      }
      formData.append('description', resolvedFormState.description.trim())
      if (resolvedFormState.sku.trim()) {
        formData.append('sku', resolvedFormState.sku.trim().toUpperCase())
      }
      formData.append(
        'stock_quantity',
        String(Math.max(0, Number.parseInt(resolvedFormState.stock, 10) || 0)),
      )
      if (resolvedFormState.colorId) formData.append('color_id', resolvedFormState.colorId)
      if (resolvedFormState.sizeId) formData.append('size_id', resolvedFormState.sizeId)

      if (resolvedFormState.imageFile) {
        formData.append('image', resolvedFormState.imageFile)
      } else if (subView.mode === 'create' && resolvedFormState.image) {
        formData.append('image_url', resolvedFormState.image)
      }

      const response =
        subView.mode === 'edit' && activeProduct
          ? await updateAdminProductApi(activeProduct.id, formData)
          : await createAdminProductApi(formData)

      await fetchProducts(currentPage)
      closeSubView()
      showToast(response.message || 'Đã lưu thông tin sản phẩm.')
    } catch (error) {
      const validationErrors = error.response?.data?.errors
      const firstError = validationErrors ? Object.values(validationErrors).flat()[0] : null
      showToast(firstError || error.response?.data?.message || 'Không thể lưu sản phẩm.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteProduct = async (id) => {
    try {
      const res = await deleteAdminProductApi(id)
      await fetchProducts(currentPage)
      showToast(res.message || 'Đã xóa sản phẩm.')
    } catch (error) {
      showToast(error.response?.data?.message || 'Không thể xóa sản phẩm.')
    }
  }

  const handleAddVariant = async (event) => {
    event.preventDefault()
    if (!activeProduct) return
    try {
      const res = await createAdminVariantApi(activeProduct.id, {
        sku: newVariant.sku.trim() || undefined,
        color_id: newVariant.colorId ? Number(newVariant.colorId) : null,
        size_id: newVariant.sizeId ? Number(newVariant.sizeId) : null,
        stock_quantity: Math.max(0, Number.parseInt(newVariant.stock, 10) || 0),
      })
      setNewVariant({ sku: '', colorId: '', sizeId: '', stock: '10' })
      await fetchProducts(currentPage)
      showToast(res.message || 'Đã thêm biến thể mới.')
    } catch (error) {
      const validationErrors = error.response?.data?.errors
      const firstError = validationErrors ? Object.values(validationErrors).flat()[0] : null
      showToast(firstError || error.response?.data?.message || 'Không thể thêm biến thể.')
    }
  }

  const handleAdjustVariantStock = async (variant, nextStock) => {
    try {
      await updateAdminVariantApi(variant.id, {
        color_id: variant.color?.id ?? null,
        size_id: variant.size?.id ?? null,
        sku: variant.sku ?? null,
        stock_quantity: Math.max(0, nextStock),
      })
      await fetchProducts(currentPage)
      showToast(`Đã cập nhật tồn kho SKU ${variant.sku || variant.id}.`)
    } catch (error) {
      showToast(error.response?.data?.message || 'Không thể cập nhật tồn kho biến thể.')
    }
  }

  const handleDeleteVariant = async (variantId) => {
    try {
      const res = await deleteAdminVariantApi(variantId)
      await fetchProducts(currentPage)
      showToast(res.message || 'Đã xóa biến thể.')
    } catch (error) {
      showToast(error.response?.data?.message || 'Không thể xóa biến thể.')
    }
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
                <span className="prod-field__label">Mã SKU chính</span>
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
                <div className="prod-field__static">
                  {activeProduct.category}
                  {activeProduct.subcategoryName ? ` · ${activeProduct.subcategoryName}` : ''}
                </div>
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
                Giá niêm yết, tổng tồn kho, biến thể kích cỡ và bảo hành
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
              <span className="prod-field__label">Tổng tồn kho</span>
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

        <section className="prod-card" aria-label="Danh sách biến thể sản phẩm">
          <div className="prod-card__header">
            <span className="prod-card__icon" aria-hidden="true">
              <span className="material-symbols-outlined">style</span>
            </span>
            <div>
              <h2 className="prod-card__title">
                Danh sách biến thể ({activeProduct.variants.length})
              </h2>
              <p className="prod-card__subtitle">
                Quản lý SKU, màu sắc, kích cỡ và tồn kho riêng cho từng phân loại
              </p>
            </div>
          </div>

          <div className="prod-table-wrap">
            <table className="prod-table">
              <thead>
                <tr>
                  <th scope="col">SKU</th>
                  <th scope="col">Màu sắc</th>
                  <th scope="col">Kích cỡ / Phân loại</th>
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
                {activeProduct.variants.length > 0 ? (
                  activeProduct.variants.map((variant) => (
                    <tr key={variant.id}>
                      <td className="is-mono">{variant.sku || '—'}</td>
                      <td>
                        {variant.color ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            <span
                              className="prod-variants__dot"
                              style={{ backgroundColor: variant.color.hex_code || '#ccc' }}
                            />
                            <span>{variant.color.name}</span>
                          </span>
                        ) : (
                          'Mặc định'
                        )}
                      </td>
                      <td>{variant.size ? `${variant.size.value} (${variant.size.group})` : 'Tiêu chuẩn'}</td>
                      <td className="prod-table__stock-cell tabular-nums">
                        {variant.stock_quantity}
                      </td>
                      <td className="prod-table__status-cell">
                        <span
                          className={`prod-stock__badge prod-stock__badge--${
                            variant.stock_quantity > 0 ? 'success' : 'danger'
                          }`}
                        >
                          {variant.is_active ? 'Đang bán' : 'Tạm ẩn'}
                        </span>
                      </td>
                      <td>
                        <div className="prod-actions">
                          <button
                            type="button"
                            className="prod-action-btn"
                            title="Tăng tồn kho +5"
                            onClick={() =>
                              handleAdjustVariantStock(variant, variant.stock_quantity + 5)
                            }
                          >
                            +5
                          </button>
                          <button
                            type="button"
                            className="prod-action-btn prod-action-btn--danger"
                            title="Xóa biến thể"
                            onClick={() => handleDeleteVariant(variant.id)}
                          >
                            <span className="material-symbols-outlined" aria-hidden="true">
                              delete
                            </span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="prod-table__empty">
                      Chưa có biến thể nào.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <form onSubmit={handleAddVariant} className="prod-form-grid-4" style={{ marginTop: '16px' }}>
            <input
              type="text"
              placeholder="SKU mới (VD: YN-AX88-4U)"
              value={newVariant.sku}
              onChange={(e) => setNewVariant((prev) => ({ ...prev, sku: e.target.value }))}
              className="prod-field__input is-mono"
            />
            <select
              value={newVariant.colorId}
              onChange={(e) => setNewVariant((prev) => ({ ...prev, colorId: e.target.value }))}
              className="prod-field__select"
            >
              <option value="">-- Màu sắc --</option>
              {colorOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={newVariant.sizeId}
              onChange={(e) => setNewVariant((prev) => ({ ...prev, sizeId: e.target.value }))}
              className="prod-field__select"
            >
              <option value="">-- Kích cỡ / Trọng lượng --</option>
              {sizeOptions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.value} ({s.group})
                </option>
              ))}
            </select>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="number"
                min={0}
                value={newVariant.stock}
                onChange={(e) => setNewVariant((prev) => ({ ...prev, stock: e.target.value }))}
                className="prod-field__input is-mono"
                style={{ width: '90px' }}
              />
              <button type="submit" className="prod-subpage-btn is-primary">
                Thêm biến thể
              </button>
            </div>
          </form>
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

        {toastMessage && (
          <div role="status" aria-live="polite" className="prod-toast">
            {toastMessage}
          </div>
        )}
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
                  ? 'Nhập tên sản phẩm, mã SKU, danh mục, thương hiệu và mô tả'
                  : 'Cập nhật tên sản phẩm, mã SKU, danh mục, thương hiệu và mô tả'}
              </p>
            </div>
          </div>

          <div className="prod-inner-box">
            <div className="prod-form-grid-2">
              <label className="prod-field">
                <span className="prod-field__label">Mã SKU chính *</span>
                <input
                  type="text"
                  required
                  value={resolvedFormState.sku}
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
                <span className="prod-field__label">Danh mục con *</span>
                <select
                  required
                  value={resolvedFormState.subcategoryId}
                  onChange={(event) =>
                    setFormState((prev) => ({
                      ...(prev ?? resolvedFormState),
                      subcategoryId: event.target.value,
                    }))
                  }
                  className="prod-field__select"
                >
                  {subcategoryOptions.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="prod-form-grid-2">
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
                <span className="prod-field__label">Thương hiệu *</span>
                <select
                  required
                  value={resolvedFormState.brandId}
                  onChange={(event) =>
                    setFormState((prev) => ({
                      ...(prev ?? resolvedFormState),
                      brandId: event.target.value,
                    }))
                  }
                  className="prod-field__select"
                >
                  {brandOptions.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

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
                Tải lên ảnh thật (lưu vào Laravel Storage) hoặc dùng ảnh mặc định
              </p>
            </div>
          </div>

          <div className="prod-image-dashed is-upload">
            {resolvedFormState.image && (
              <img
                src={resolvedFormState.image}
                alt="Preview"
                className="prod-image-dashed__thumb"
                style={{ marginBottom: '8px' }}
              />
            )}
            <p className="prod-upload-label">
              {resolvedFormState.imageName ? `Đã chọn: ${resolvedFormState.imageName} · ` : ''}
              <label className="prod-upload-link">
                chọn file ảnh
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImageUpload}
                  hidden
                />
              </label>
            </p>
            <p className="prod-upload-hint">PNG, JPG, WEBP (tối đa 4MB mỗi ảnh)</p>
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
                Thiết lập giá niêm yết, giảm giá (%), tồn kho biến thể chính và bảo hành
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
              <span className="prod-field__label">Tồn kho biến thể chính *</span>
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
              <span className="prod-field__label">Giảm giá (%)</span>
              <input
                type="number"
                min={0}
                max={100}
                placeholder="0"
                value={resolvedFormState.discountPercent}
                onChange={(event) =>
                  setFormState((prev) => ({
                    ...(prev ?? resolvedFormState),
                    discountPercent: event.target.value,
                  }))
                }
                className="prod-field__input is-mono"
              />
            </label>

            <label className="prod-field">
              <span className="prod-field__label">Bảo hành</span>
              <select
                value={resolvedFormState.warrantyMonths}
                onChange={(event) =>
                  setFormState((prev) => ({
                    ...(prev ?? resolvedFormState),
                    warrantyMonths: event.target.value,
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

          {isCreateMode && (
            <div className="prod-form-grid-2" style={{ marginTop: '12px' }}>
              <label className="prod-field">
                <span className="prod-field__label">Màu sắc biến thể đầu</span>
                <select
                  value={resolvedFormState.colorId}
                  onChange={(event) =>
                    setFormState((prev) => ({
                      ...(prev ?? resolvedFormState),
                      colorId: event.target.value,
                    }))
                  }
                  className="prod-field__select"
                >
                  <option value="">-- Mặc định --</option>
                  {colorOptions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="prod-field">
                <span className="prod-field__label">Kích cỡ / Trọng lượng</span>
                <select
                  value={resolvedFormState.sizeId}
                  onChange={(event) =>
                    setFormState((prev) => ({
                      ...(prev ?? resolvedFormState),
                      sizeId: event.target.value,
                    }))
                  }
                  className="prod-field__select"
                >
                  <option value="">-- Tiêu chuẩn --</option>
                  {sizeOptions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.value} ({s.group})
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
        </section>

        <div className="prod-subpage-actions">
          <button
            type="button"
            onClick={closeSubView}
            className="prod-subpage-btn is-secondary"
          >
            Hủy
          </button>
          <button type="submit" className="prod-subpage-btn is-primary" disabled={isSaving}>
            <span className="material-symbols-outlined" aria-hidden="true">
              save
            </span>
            <span>
              {isSaving ? 'Đang lưu...' : isCreateMode ? 'Thêm sản phẩm' : 'Lưu sản phẩm'}
            </span>
          </button>
        </div>

        {toastMessage && (
          <div role="status" aria-live="polite" className="prod-toast">
            {toastMessage}
          </div>
        )}
      </form>
    )
  }

  const totalCount = Number(kpi.total ?? products.length)
  const inStockCount = Number(kpi.in_stock ?? 0)
  const lowStockCount = Number(kpi.low_stock ?? 0)
  const outOfStockCount = Number(kpi.out_of_stock ?? 0)
  const inStockPercent = totalCount > 0 ? Math.round((inStockCount / totalCount) * 100) : 0
  const lastPage = Math.max(1, Number(paginationMeta.last_page ?? 1))
  const pageNumbers = Array.from({ length: lastPage }, (_, index) => index + 1)

  const kpiStats = [
    {
      id: 'total',
      label: 'Tổng sản phẩm',
      value: totalCount,
      hint: 'Dữ liệu thực từ kho',
      hintVariant: 'primary',
      icon: 'inventory_2',
      iconTone: 'primary',
      valueTone: 'default',
    },
    {
      id: 'selling',
      label: 'Đang mở bán',
      value: inStockCount,
      hint: `${inStockPercent}% danh mục`,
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
          {categoryOptions.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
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
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="prod-table__empty">
                    Đang tải danh sách sản phẩm...
                  </td>
                </tr>
              ) : products.length > 0 ? (
                products.map((product) => {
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
            Hiển thị {products.length} trên {paginationMeta.total ?? totalCount} sản phẩm
          </p>
          <div className="prod-pagination__controls">
            <button
              type="button"
              aria-label="Trang trước"
              className="prod-page-btn"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                chevron_left
              </span>
            </button>
            {pageNumbers.map((page) => (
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
              disabled={currentPage >= lastPage}
              onClick={() => setCurrentPage((prev) => Math.min(lastPage, prev + 1))}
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
