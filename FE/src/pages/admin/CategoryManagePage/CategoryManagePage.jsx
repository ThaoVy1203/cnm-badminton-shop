import { useEffect, useState } from 'react'
import './CategoryManagePage.css'

const INITIAL_CATEGORIES = [
  {
    id: 1,
    code: '#CAT-001',
    name: 'Vợt cầu lông',
    slug: 'vot-cau-long',
    productCount: 48,
    displayOrder: 1,
    visible: true,
    image: '/images/Categories/racket.jpeg',
    imageName: 'racket.jpeg',
    alt: 'Vợt cầu lông',
    warranty: '6 tháng',
    displayAreas: 'Menu chính, Trang chủ, Bộ lọc cửa hàng',
    description:
      'Danh mục chủ lực gồm các dòng vợt cầu lông chính hãng Yonex, Victor, Lining. Áp dụng bảo hành khung vợt 6 tháng theo quy chuẩn Goodminton.',
    performanceSummary:
      'Menu chính, Trang chủ, Bộ lọc cửa hàng · 41 còn hàng, 5 sắp hết, 2 hết hàng · Doanh thu tháng: 184.500.000 ₫',
  },
  {
    id: 2,
    code: '#CAT-002',
    name: 'Giày cầu lông',
    slug: 'giay-cau-long',
    productCount: 32,
    displayOrder: 2,
    visible: true,
    image: '/images/Categories/shoes.jpeg',
    imageName: 'shoes.jpeg',
    alt: 'Giày cầu lông',
    warranty: '_',
    displayAreas: 'Menu chính, Trang chủ, Bộ lọc cửa hàng',
    description:
      'Các dòng giày cầu lông chuyên dụng bám sân thảm, đệm Power Cushion và hỗ trợ cổ chân cho thi đấu phong trào và chuyên nghiệp.',
    performanceSummary:
      'Menu chính, Trang chủ, Bộ lọc cửa hàng · 28 còn hàng, 3 sắp hết, 1 hết hàng · Doanh thu tháng: 112.800.000 ₫',
  },
  {
    id: 3,
    code: '#CAT-003',
    name: 'Quần áo',
    slug: 'quan-ao',
    productCount: 24,
    displayOrder: 3,
    visible: false,
    image: '/images/Categories/clothes.jpeg',
    imageName: 'clothes.jpeg',
    alt: 'Quần áo cầu lông',
    warranty: '_',
    displayAreas: 'Bộ lọc cửa hàng',
    description:
      'Trang phục thi đấu thoáng khí Dry-Fit, áo cầu lông đội tuyển và quần thể thao co giãn 4 chiều.',
    performanceSummary:
      'Bộ lọc cửa hàng · 20 còn hàng, 4 sắp hết, 0 hết hàng · Doanh thu tháng: 36.400.000 ₫',
  },
  {
    id: 4,
    code: '#CAT-004',
    name: 'Phụ kiện',
    slug: 'phu-kien',
    productCount: 44,
    displayOrder: 4,
    visible: true,
    image: '/images/Categories/phukien.jpeg',
    imageName: 'phukien.jpeg',
    alt: 'Phụ kiện cầu lông',
    warranty: '_',
    displayAreas: 'Menu chính, Trang chủ, Bộ lọc cửa hàng',
    description:
      'Phụ kiện thi đấu gồm quấn cán vợt, cước đan vợt, bao vợt đa năng và ống cầu lông tiêu chuẩn.',
    performanceSummary:
      'Menu chính, Trang chủ, Bộ lọc cửa hàng · 38 còn hàng, 4 sắp hết, 2 hết hàng · Doanh thu tháng: 64.200.000 ₫',
  },
]

const WARRANTY_OPTIONS = [
  { label: '6 tháng', value: '6 tháng' },
  { label: '3 tháng', value: '3 tháng' },
  { label: '12 tháng', value: '12 tháng' },
  { label: 'Không áp dụng (_)', value: '_' },
]

function toSlug(value) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function parseCategorySubPath(adminSubPath) {
  if (!adminSubPath) return null
  if (adminSubPath === 'new') return { mode: 'create' }
  const parts = adminSubPath.split('/').filter(Boolean)
  const parsedId = Number(parts[0])
  if (!Number.isFinite(parsedId)) return null
  if (parts[1] === 'edit') return { mode: 'edit', categoryId: parsedId }
  return { mode: 'detail', categoryId: parsedId }
}

function buildEditForm(category) {
  return {
    code: category.code,
    name: category.name,
    warranty: category.warranty,
    displayOrder: String(category.displayOrder ?? 1),
    visible: category.visible,
    image: category.image,
    imageName: category.imageName,
    description: category.description,
    displayAreas: category.displayAreas,
  }
}

function buildCreateForm(nextNumber) {
  return {
    code: `#CAT-${String(nextNumber).padStart(3, '0')}`,
    name: '',
    warranty: '_',
    displayOrder: String(nextNumber),
    visible: true,
    image: '/images/Categories/racket.jpeg',
    imageName: 'racket.jpeg',
    description: '',
    displayAreas: 'Menu chính, Trang chủ, Bộ lọc cửa hàng',
  }
}

function CategoryManagePage({
  adminSubPath = '',
  onNavigateSubPath,
  registerOpenModal,
  registerBackFromSubView,
  onViewCategoryProducts,
}) {
  const [categories, setCategories] = useState(INITIAL_CATEGORIES)
  const [formState, setFormState] = useState(null)

  const subView = parseCategorySubPath(adminSubPath)
  const activeCategory = subView?.categoryId
    ? categories.find((cat) => cat.id === subView.categoryId) || null
    : null

  const resolvedFormState =
    formState ??
    (subView?.mode === 'edit' && activeCategory
      ? buildEditForm(activeCategory)
      : subView?.mode === 'create'
        ? buildCreateForm(categories.length + 1)
        : null)

  const navigateSubView = (nextSubPath) => {
    onNavigateSubPath?.(nextSubPath)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  const openDetailView = (category) => {
    setFormState(null)
    navigateSubView(`${category.id}`)
  }

  const openEditView = (category) => {
    setFormState(buildEditForm(category))
    navigateSubView(`${category.id}/edit`)
  }

  const openCreateView = () => {
    setFormState(buildCreateForm(categories.length + 1))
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

  const handleToggleVisible = (id) => {
    setCategories((prev) =>
      prev.map((cat) => (cat.id === id ? { ...cat, visible: !cat.visible } : cat)),
    )
  }

  const handleDeleteCategory = (id) => {
    setCategories((prev) => prev.filter((cat) => cat.id !== id))
  }

  const handleImageUpload = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    const previewUrl = URL.createObjectURL(file)
    setFormState((prev) => ({
      ...prev,
      image: previewUrl,
      imageName: file.name,
    }))
  }

  const handleSaveForm = (event) => {
    event.preventDefault()
    if (!resolvedFormState || !subView) return

    const cleanName = resolvedFormState.name.trim() || 'Danh mục mới'
    const cleanCode =
      resolvedFormState.code.trim() || `#CAT-00${categories.length + 1}`
    const parsedOrder = Math.max(
      1,
      Number.parseInt(resolvedFormState.displayOrder, 10) || 1,
    )
    const cleanAreas =
      resolvedFormState.displayAreas.trim() ||
      'Menu chính, Trang chủ, Bộ lọc cửa hàng'

    if (subView.mode === 'edit' && activeCategory) {
      setCategories((prev) =>
        prev.map((cat) =>
          cat.id === activeCategory.id
            ? {
                ...cat,
                code: cleanCode,
                name: cleanName,
                slug: toSlug(cleanName) || cat.slug,
                warranty: resolvedFormState.warranty,
                displayOrder: parsedOrder,
                visible: resolvedFormState.visible,
                image: resolvedFormState.image,
                imageName: resolvedFormState.imageName,
                alt: cleanName,
                description: resolvedFormState.description.trim(),
                displayAreas: cleanAreas,
                performanceSummary: `${cleanAreas} · ${cat.productCount} sản phẩm đang quản lý`,
              }
            : cat,
        ),
      )
      openDetailView(activeCategory)
    } else if (subView.mode === 'create') {
      const newCategory = {
        id: Date.now(),
        code: cleanCode,
        name: cleanName,
        slug: toSlug(cleanName) || `danh-muc-${categories.length + 1}`,
        productCount: 0,
        displayOrder: parsedOrder,
        visible: resolvedFormState.visible,
        image: resolvedFormState.image,
        imageName: resolvedFormState.imageName,
        alt: cleanName,
        warranty: resolvedFormState.warranty,
        displayAreas: cleanAreas,
        description:
          resolvedFormState.description.trim() ||
          `Danh mục sản phẩm ${cleanName} thuộc hệ thống cửa hàng Goodminton.`,
        performanceSummary: `${cleanAreas} · 0 sản phẩm đang quản lý`,
      }
      setCategories((prev) => [...prev, newCategory])
      closeSubView()
    }
  }

  if (
    subView &&
    (subView.mode === 'create' || subView.mode === 'edit') &&
    resolvedFormState
  ) {
    const isEditMode = subView.mode === 'edit'
    const currentForm = resolvedFormState

    return (
      <div className="cat-detail-page">
        <form id="cat-upsert-form" onSubmit={handleSaveForm} className="cat-detail-sections">
          {/* Section 1: Thông tin cơ bản */}
          <section className="cat-section-card" aria-labelledby="cat-form-basic">
            <div className="cat-section-head">
              <span className="cat-section-icon" aria-hidden="true">
                <span className="material-symbols-outlined">edit_note</span>
              </span>
              <div>
                <h2 id="cat-form-basic" className="cat-section-title">
                  THÔNG TIN CƠ BẢN
                </h2>
                <p className="cat-section-subtitle">
                  Nhập thông tin chi tiết về danh mục sản phẩm
                </p>
              </div>
            </div>

            <div className="cat-inner-card">
              <div className="cat-detail-grid-2">
                <label className="cat-detail-field">
                  <span className="cat-detail-label">MÃ DANH MỤC *</span>
                  <input
                    type="text"
                    required
                    value={currentForm.code}
                    onChange={(event) =>
                      setFormState({ ...currentForm, code: event.target.value })
                    }
                    placeholder="VD: #CAT-005"
                    className="cat-form-control is-mono"
                  />
                </label>

                <label className="cat-detail-field">
                  <span className="cat-detail-label">TRẠNG THÁI HIỂN THỊ *</span>
                  <select
                    value={currentForm.visible ? 'visible' : 'hidden'}
                    onChange={(event) =>
                      setFormState({
                        ...currentForm,
                        visible: event.target.value === 'visible',
                      })
                    }
                    className="cat-form-control"
                  >
                    <option value="visible">Đang bật (Hiển thị)</option>
                    <option value="hidden">Đang ẩn</option>
                  </select>
                </label>
              </div>

              <label className="cat-detail-field">
                <span className="cat-detail-label">TÊN DANH MỤC *</span>
                <input
                  type="text"
                  required
                  value={currentForm.name}
                  onChange={(event) =>
                    setFormState({ ...currentForm, name: event.target.value })
                  }
                  placeholder="VD: Vợt cầu lông"
                  className="cat-form-control"
                />
              </label>

              <label className="cat-detail-field">
                <span className="cat-detail-label">MÔ TẢ DANH MỤC</span>
                <textarea
                  rows={3}
                  value={currentForm.description}
                  onChange={(event) =>
                    setFormState({
                      ...currentForm,
                      description: event.target.value,
                    })
                  }
                  placeholder="Nhập mô tả ngắn cho danh mục sản phẩm..."
                  className="cat-form-textarea"
                />
              </label>
            </div>
          </section>

          {/* Section 2: Hình ảnh danh mục */}
          <section className="cat-section-card" aria-labelledby="cat-form-image">
            <div className="cat-section-head">
              <span className="cat-section-icon" aria-hidden="true">
                <span className="material-symbols-outlined">image</span>
              </span>
              <div>
                <h2 id="cat-form-image" className="cat-section-title">
                  HÌNH ẢNH DANH MỤC
                </h2>
                <p className="cat-section-subtitle">
                  Tải lên hoặc chọn ảnh đại diện danh mục
                </p>
              </div>
            </div>

            <div className="cat-upload-dropzone">
              <span className="material-symbols-outlined cat-upload-icon" aria-hidden="true">
                upload
              </span>

              <p className="cat-upload-prompt">
                Kéo thả ảnh vào đây hoặc{' '}
                <label className="cat-upload-trigger">
                  chọn file
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/jpg"
                    onChange={handleImageUpload}
                    hidden
                  />
                </label>
              </p>
              <p className="cat-upload-hint">PNG, JPG, JPEG (tối đa 5MB mỗi ảnh)</p>
            </div>
          </section>

          {/* Section 3: Chính sách bảo hành & thứ tự ưu tiên */}
          <section className="cat-section-card" aria-labelledby="cat-form-warranty">
            <div className="cat-section-head">
              <span className="cat-section-icon" aria-hidden="true">
                <span className="material-symbols-outlined">tune</span>
              </span>
              <div>
                <h2 id="cat-form-warranty" className="cat-section-title">
                  CHÍNH SÁCH BẢO HÀNH &amp; THỨ TỰ
                </h2>
                <p className="cat-section-subtitle">
                  Cấu hình thời hạn bảo hành và thứ tự ưu tiên
                </p>
              </div>
            </div>

            <div className="cat-detail-grid-2">
              <label className="cat-detail-field">
                <span className="cat-detail-label">THỜI HẠN BẢO HÀNH</span>
                <select
                  value={currentForm.warranty}
                  onChange={(event) =>
                    setFormState({ ...currentForm, warranty: event.target.value })
                  }
                  className="cat-form-control"
                >
                  {WARRANTY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="cat-detail-field">
                <span className="cat-detail-label">THỨ TỰ HIỂN THỊ</span>
                <input
                  type="number"
                  min="1"
                  value={currentForm.displayOrder}
                  onChange={(event) =>
                    setFormState({
                      ...currentForm,
                      displayOrder: event.target.value,
                    })
                  }
                  className="cat-form-control is-strong"
                />
              </label>
            </div>
          </section>

          {/* Section 4: Vị trí hiển thị */}
          <section className="cat-section-card" aria-labelledby="cat-form-areas">
            <div className="cat-section-head">
              <span className="cat-section-icon" aria-hidden="true">
                <span className="material-symbols-outlined">visibility</span>
              </span>
              <div>
                <h2 id="cat-form-areas" className="cat-section-title">
                  VỊ TRÍ HIỂN THỊ
                </h2>
                <p className="cat-section-subtitle">
                  Chọn các khu vực hiển thị danh mục trên cửa hàng
                </p>
              </div>
            </div>

            <label className="cat-detail-field">
              <span className="cat-detail-label">KHU VỰC HIỂN THỊ</span>
              <input
                type="text"
                value={currentForm.displayAreas}
                onChange={(event) =>
                  setFormState({
                    ...currentForm,
                    displayAreas: event.target.value,
                  })
                }
                placeholder="VD: Menu chính, Trang chủ, Bộ lọc cửa hàng"
                className="cat-form-control"
              />
            </label>
          </section>
        </form>

        <div className="cat-detail-footer">
          <button
            type="button"
            onClick={() => {
              if (isEditMode && activeCategory) {
                openDetailView(activeCategory)
              } else {
                closeSubView()
              }
            }}
            className="cat-footer-back-btn"
          >
            Hủy
          </button>

          <button type="submit" form="cat-upsert-form" className="cat-footer-primary-btn">
            <span className="material-symbols-outlined" aria-hidden="true">
              save
            </span>
            <span>Lưu danh mục</span>
          </button>
        </div>
      </div>
    )
  }

  if (subView?.mode === 'detail' && activeCategory) {
    return (
      <div className="cat-detail-page">
        <div className="cat-detail-sections">
          {/* Section 1: Thông tin cơ bản */}
          <section className="cat-section-card" aria-labelledby="cat-sec-basic">
            <div className="cat-section-head">
              <span className="cat-section-icon" aria-hidden="true">
                <span className="material-symbols-outlined">category</span>
              </span>
              <div>
                <h2 id="cat-sec-basic" className="cat-section-title">
                  THÔNG TIN CƠ BẢN
                </h2>
                <p className="cat-section-subtitle">
                  Thông tin chi tiết về danh mục sản phẩm
                </p>
              </div>
            </div>

            <div className="cat-inner-card">
              <div className="cat-detail-grid-2">
                <div className="cat-detail-field">
                  <span className="cat-detail-label">MÃ DANH MỤC</span>
                  <div className="cat-detail-value is-mono">{activeCategory.code}</div>
                </div>

                <div className="cat-detail-field">
                  <span className="cat-detail-label">TRẠNG THÁI HIỂN THỊ</span>
                  <div className="cat-detail-value cat-detail-value--status">
                    <span>
                      {activeCategory.visible ? 'Đang bật (Hiển thị)' : 'Đang ẩn'}
                    </span>
                    <span
                      className={`cat-badge ${
                        activeCategory.visible
                          ? 'cat-badge--visible'
                          : 'cat-badge--hidden'
                      }`}
                    >
                      {activeCategory.visible ? 'Đang bật' : 'Đang ẩn'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="cat-detail-field">
                <span className="cat-detail-label">TÊN DANH MỤC</span>
                <div className="cat-detail-value is-strong">{activeCategory.name}</div>
              </div>

              <div className="cat-detail-field">
                <span className="cat-detail-label">MÔ TẢ DANH MỤC</span>
                <div className="cat-detail-value is-multiline">
                  {activeCategory.description}
                </div>
              </div>
            </div>
          </section>

          {/* Section 2: Hình ảnh danh mục */}
          <section className="cat-section-card" aria-labelledby="cat-sec-image">
            <div className="cat-section-head">
              <span className="cat-section-icon" aria-hidden="true">
                <span className="material-symbols-outlined">image</span>
              </span>
              <div>
                <h2 id="cat-sec-image" className="cat-section-title">
                  HÌNH ẢNH DANH MỤC
                </h2>
                <p className="cat-section-subtitle">
                  Ảnh đại diện hiển thị trên trang quản lý và cửa hàng
                </p>
              </div>
            </div>

            <div className="cat-image-box">
              <img
                src={activeCategory.image}
                alt={activeCategory.alt}
                className="cat-image-preview"
              />
              <div className="cat-image-meta">
                <p className="cat-image-filename">{activeCategory.imageName}</p>
                <p className="cat-image-caption">
                  Đang sử dụng làm ảnh đại diện cho danh mục trên thanh điều hướng và thẻ danh mục.
                </p>
              </div>
            </div>
          </section>

          {/* Section 3: Chính sách bảo hành & sản phẩm (không có đường dẫn) */}
          <section className="cat-section-card" aria-labelledby="cat-sec-config">
            <div className="cat-section-head">
              <span className="cat-section-icon" aria-hidden="true">
                <span className="material-symbols-outlined">tune</span>
              </span>
              <div>
                <h2 id="cat-sec-config" className="cat-section-title">
                  CHÍNH SÁCH BẢO HÀNH &amp; SẢN PHẨM
                </h2>
                <p className="cat-section-subtitle">
                  Chính sách bảo hành, thứ tự ưu tiên và số lượng sản phẩm
                </p>
              </div>
            </div>

            <div className="cat-detail-grid-3">
              <div className="cat-detail-field">
                <span className="cat-detail-label">THỜI HẠN BẢO HÀNH</span>
                <div className="cat-detail-value is-strong">
                  {activeCategory.warranty}
                </div>
              </div>

              <div className="cat-detail-field">
                <span className="cat-detail-label">THỨ TỰ HIỂN THỊ</span>
                <div className="cat-detail-value is-strong">
                  {activeCategory.displayOrder ?? 1}
                </div>
              </div>

              <div className="cat-detail-field">
                <span className="cat-detail-label">SỐ LƯỢNG SẢN PHẨM</span>
                <div className="cat-detail-value is-strong">
                  {activeCategory.productCount} sản phẩm
                </div>
              </div>
            </div>

            <div className="cat-detail-link-row">
              <button
                type="button"
                onClick={() => onViewCategoryProducts?.()}
                className="cat-products-link-btn"
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  inventory_2
                </span>
                <span>Xem sản phẩm thuộc danh mục</span>
              </button>
            </div>
          </section>
        </div>

        <div className="cat-detail-footer">
          <button type="button" onClick={closeSubView} className="cat-footer-back-btn">
            Quay lại
          </button>

          <a
            href={`#/admin/categories/${activeCategory.id}/edit`}
            onClick={(event) => {
              event.preventDefault()
              openEditView(activeCategory)
            }}
            className="cat-footer-primary-btn"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              edit
            </span>
            <span>Chỉnh sửa danh mục</span>
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="admin-categories">
      {/* 4 Category Cards */}
      <section aria-label="Danh sách thẻ danh mục" className="cat-cards-grid">
        {categories.map((cat) => (
          <article key={cat.id} className="cat-card">
            <img src={cat.image} alt={cat.alt} className="cat-card__img" />
            <div className="cat-card__body">
              <div className="cat-card__head">
                <h2 className="cat-card__title">{cat.name}</h2>
                <span
                  className={`cat-badge ${cat.visible ? 'cat-badge--visible' : 'cat-badge--hidden'}`}
                >
                  {cat.visible ? 'Hiển thị' : 'Ẩn'}
                </span>
              </div>
              <p className="cat-card__meta">
                {cat.productCount} sản phẩm · Thứ tự: {cat.displayOrder ?? 1}
              </p>
            </div>
          </article>
        ))}
      </section>

      {/* Category Configuration Table */}
      <section aria-labelledby="cat-table-heading" className="cat-table-card">
        <div className="cat-table-card__head">
          <h2 id="cat-table-heading" className="cat-table-card__title">
            Bảng cấu hình danh mục
          </h2>
          <span className="cat-table-card__count">{categories.length} danh mục chính</span>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="cat-table-heading"
          className="cat-table-wrap"
        >
          <table className="cat-table">
            <thead>
              <tr>
                <th scope="col">Tên danh mục</th>
                <th scope="col">Số sản phẩm</th>
                <th scope="col">Trạng thái</th>
                <th scope="col">Hiển thị</th>
                <th scope="col" className="cat-table__th--right">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody>
              {categories.length > 0 ? (
                categories.map((cat) => (
                  <tr key={cat.id}>
                    <th scope="row" className="cat-table__name">
                      {cat.name}
                    </th>
                    <td className="cat-table__count tabular-nums">{cat.productCount}</td>
                    <td>
                      <span
                        className={`cat-badge ${
                          cat.visible ? 'cat-badge--visible' : 'cat-badge--hidden'
                        }`}
                      >
                        {cat.visible ? 'Đang bật' : 'Đang ẩn'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={cat.visible}
                        aria-label={`Bật hoặc tắt hiển thị ${cat.name}`}
                        className={`cat-switch ${cat.visible ? 'cat-switch--on' : ''}`}
                        onClick={() => handleToggleVisible(cat.id)}
                      >
                        <span className="cat-switch__thumb" />
                      </button>
                    </td>
                    <td>
                      <div className="cat-actions">
                        <button
                          type="button"
                          aria-label={`Xem ${cat.name}`}
                          className="cat-action-btn"
                          onClick={() => openDetailView(cat)}
                        >
                          <span className="material-symbols-outlined" aria-hidden="true">
                            visibility
                          </span>
                        </button>
                        <button
                          type="button"
                          aria-label={`Sửa ${cat.name}`}
                          className="cat-action-btn"
                          onClick={() => openEditView(cat)}
                        >
                          <span className="material-symbols-outlined" aria-hidden="true">
                            edit
                          </span>
                        </button>
                        <button
                          type="button"
                          aria-label={`Xóa ${cat.name}`}
                          className="cat-action-btn cat-action-btn--danger"
                          onClick={() => handleDeleteCategory(cat.id)}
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
                  <td colSpan={5} className="cat-table__empty">
                    Chưa có danh mục nào.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

export default CategoryManagePage
