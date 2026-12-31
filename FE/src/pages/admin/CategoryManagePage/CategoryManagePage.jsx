import { useCallback, useEffect, useRef, useState } from 'react'
import {
  createAdminCategoryApi,
  createAdminSubcategoryApi,
  deleteAdminCategoryApi,
  deleteAdminSubcategoryApi,
  getAdminCategoriesApi,
  toggleAdminCategoryVisibilityApi,
  updateAdminCategoryApi,
  updateAdminSubcategoryApi,
} from '../../../api/adminApi'
import { resolveAssetUrl } from '../../../api/axios'
import './CategoryManagePage.css'

const WARRANTY_OPTIONS = [
  { label: '6 tháng', value: '6 tháng' },
  { label: '3 tháng', value: '3 tháng' },
  { label: '12 tháng', value: '12 tháng' },
  { label: 'Không áp dụng (_)', value: '_' },
]

function mapAdminCategory(cat, index) {
  const warranty = cat.common_warranty_months ? `${cat.common_warranty_months} tháng` : '_'
  return {
    id: cat.id,
    code: cat.code || `#CAT-${String(cat.id).padStart(3, '0')}`,
    name: cat.name,
    slug: cat.slug,
    productCount: Number(cat.products_count ?? 0),
    displayOrder: index + 1,
    visible: Boolean(cat.is_visible),
    image: resolveAssetUrl(cat.image_url) || '/images/Categories/racket.jpeg',
    imageName: cat.image_name || 'category.jpeg',
    alt: cat.name,
    warranty,
    displayAreas: cat.is_visible
      ? 'Menu chính, Trang chủ, Bộ lọc cửa hàng'
      : 'Đang ẩn khỏi cửa hàng',
    description: cat.description || '',
    subcategories: cat.subcategories || [],
  }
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
    imageFile: null,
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
    imageFile: null,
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
  const [categories, setCategories] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [formState, setFormState] = useState(null)
  const [newSubName, setNewSubName] = useState('')
  const [feedback, setFeedback] = useState('')
  const timerRef = useRef(null)

  const showFeedback = (msg) => {
    setFeedback(msg)
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setFeedback(''), 3000)
  }

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  const fetchCategories = useCallback(async () => {
    const list = await getAdminCategoriesApi()
    setCategories(list.map(mapAdminCategory))
  }, [])

  useEffect(() => {
    let isMounted = true
    getAdminCategoriesApi()
      .then((list) => {
        if (!isMounted) return
        setCategories(list.map(mapAdminCategory))
      })
      .catch(() => {
        if (!isMounted) return
        setCategories([])
      })
      .finally(() => {
        if (!isMounted) return
        setIsLoading(false)
      })
    return () => {
      isMounted = false
    }
  }, [])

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

  const handleToggleVisible = async (cat) => {
    try {
      const res = await toggleAdminCategoryVisibilityApi(cat.id, !cat.visible)
      await fetchCategories()
      showFeedback(res.message || 'Đã cập nhật trạng thái hiển thị.')
    } catch (error) {
      showFeedback(error.response?.data?.message || 'Không thể cập nhật trạng thái.')
    }
  }

  const handleDeleteCategory = async (id) => {
    try {
      const res = await deleteAdminCategoryApi(id)
      await fetchCategories()
      showFeedback(res.message || 'Đã xóa danh mục.')
    } catch (error) {
      showFeedback(error.response?.data?.message || 'Không thể xóa danh mục.')
    }
  }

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
      formData.append('description', resolvedFormState.description.trim())
      formData.append('is_visible', resolvedFormState.visible ? '1' : '0')
      if (resolvedFormState.imageFile) {
        formData.append('image', resolvedFormState.imageFile)
      } else if (subView.mode === 'create' && resolvedFormState.image) {
        formData.append('image_url', resolvedFormState.image)
      }

      if (subView.mode === 'edit' && activeCategory) {
        const res = await updateAdminCategoryApi(activeCategory.id, formData)
        await fetchCategories()
        showFeedback(res.message || 'Đã cập nhật danh mục.')
        openDetailView(activeCategory)
      } else if (subView.mode === 'create') {
        const res = await createAdminCategoryApi(formData)
        await fetchCategories()
        showFeedback(res.message || 'Đã thêm danh mục mới.')
        closeSubView()
      }
    } catch (error) {
      const validationErrors = error.response?.data?.errors
      const firstError = validationErrors ? Object.values(validationErrors).flat()[0] : null
      showFeedback(firstError || error.response?.data?.message || 'Không thể lưu danh mục.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleAddSubcategory = async (event) => {
    event.preventDefault()
    if (!activeCategory || !newSubName.trim()) return
    try {
      const res = await createAdminSubcategoryApi(activeCategory.id, {
        name: newSubName.trim(),
        is_visible: true,
      })
      setNewSubName('')
      await fetchCategories()
      showFeedback(res.message || 'Đã thêm danh mục con.')
    } catch (error) {
      showFeedback(error.response?.data?.message || 'Không thể thêm danh mục con.')
    }
  }

  const handleToggleSubcategory = async (sub) => {
    try {
      const res = await updateAdminSubcategoryApi(sub.id, {
        name: sub.name,
        is_visible: !sub.is_visible,
      })
      await fetchCategories()
      showFeedback(res.message || 'Đã cập nhật danh mục con.')
    } catch (error) {
      showFeedback(error.response?.data?.message || 'Không thể cập nhật danh mục con.')
    }
  }

  const handleDeleteSubcategory = async (subId) => {
    try {
      const res = await deleteAdminSubcategoryApi(subId)
      await fetchCategories()
      showFeedback(res.message || 'Đã xóa danh mục con.')
    } catch (error) {
      showFeedback(error.response?.data?.message || 'Không thể xóa danh mục con.')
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
                  <span className="cat-detail-label">MÃ DANH MỤC</span>
                  <input
                    type="text"
                    readOnly
                    value={currentForm.code}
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
              {currentForm.image && (
                <img
                  src={currentForm.image}
                  alt={currentForm.name || 'Preview'}
                  className="cat-image-preview"
                  style={{ marginBottom: '8px' }}
                />
              )}

              <p className="cat-upload-prompt">
                {currentForm.imageName ? `Đã chọn: ${currentForm.imageName} · ` : ''}
                <label className="cat-upload-trigger">
                  chọn file
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleImageUpload}
                    hidden
                  />
                </label>
              </p>
              <p className="cat-upload-hint">PNG, JPG, WEBP (tối đa 4MB mỗi ảnh)</p>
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
                  Cấu hình thời hạn bảo hành tham chiếu và thứ tự hiển thị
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

          <button
            type="submit"
            form="cat-upsert-form"
            className="cat-footer-primary-btn"
            disabled={isSaving}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              save
            </span>
            <span>{isSaving ? 'Đang lưu...' : 'Lưu danh mục'}</span>
          </button>
        </div>

        {feedback && (
          <div role="status" className="prod-toast">
            {feedback}
          </div>
        )}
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
                  {activeCategory.description || '—'}
                </div>
              </div>
            </div>
          </section>

          {/* Section 2: Danh mục con (Subcategories CRUD) */}
          <section className="cat-section-card" aria-labelledby="cat-sec-subs">
            <div className="cat-section-head">
              <span className="cat-section-icon" aria-hidden="true">
                <span className="material-symbols-outlined">account_tree</span>
              </span>
              <div>
                <h2 id="cat-sec-subs" className="cat-section-title">
                  DANH MỤC CON ({activeCategory.subcategories.length})
                </h2>
                <p className="cat-section-subtitle">
                  Quản lý danh mục con thuộc {activeCategory.name}
                </p>
              </div>
            </div>

            <form
              onSubmit={handleAddSubcategory}
              style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}
            >
              <input
                type="text"
                placeholder="Tên danh mục con mới..."
                value={newSubName}
                onChange={(e) => setNewSubName(e.target.value)}
                className="cat-form-control"
              />
              <button type="submit" className="cat-footer-primary-btn">
                Thêm danh mục con
              </button>
            </form>

            <div className="cat-table-wrap">
              <table className="cat-table">
                <thead>
                  <tr>
                    <th scope="col">Tên danh mục con</th>
                    <th scope="col">Số sản phẩm</th>
                    <th scope="col">Trạng thái</th>
                    <th scope="col" className="cat-table__th--right">
                      Thao tác
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {activeCategory.subcategories.length > 0 ? (
                    activeCategory.subcategories.map((sub) => (
                      <tr key={sub.id}>
                        <td className="cat-table__name">{sub.name}</td>
                        <td className="cat-table__count tabular-nums">{sub.products_count}</td>
                        <td>
                          <span
                            className={`cat-badge ${
                              sub.is_visible ? 'cat-badge--visible' : 'cat-badge--hidden'
                            }`}
                          >
                            {sub.is_visible ? 'Hiển thị' : 'Ẩn'}
                          </span>
                        </td>
                        <td>
                          <div className="cat-actions">
                            <button
                              type="button"
                              className="cat-action-btn"
                              title={sub.is_visible ? 'Ẩn' : 'Hiện'}
                              onClick={() => handleToggleSubcategory(sub)}
                            >
                              <span className="material-symbols-outlined" aria-hidden="true">
                                {sub.is_visible ? 'visibility_off' : 'visibility'}
                              </span>
                            </button>
                            <button
                              type="button"
                              className="cat-action-btn cat-action-btn--danger"
                              title="Xóa danh mục con"
                              onClick={() => handleDeleteSubcategory(sub.id)}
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
                      <td colSpan={4} className="cat-table__empty">
                        Chưa có danh mục con.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Section 3: Hình ảnh danh mục */}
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

          {/* Section 4: Chính sách bảo hành & sản phẩm */}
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

        {feedback && (
          <div role="status" className="prod-toast">
            {feedback}
          </div>
        )}
      </div>
    )
  }

  if (isLoading && categories.length === 0) {
    return (
      <div className="admin-categories">
        <section className="cat-table-card" style={{ padding: '24px', textAlign: 'center' }}>
          <p>Đang tải danh sách danh mục...</p>
        </section>
      </div>
    )
  }

  return (
    <div className="admin-categories">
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
                        onClick={() => handleToggleVisible(cat)}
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

      {feedback && (
        <div role="status" className="prod-toast">
          {feedback}
        </div>
      )}
    </div>
  )
}

export default CategoryManagePage
