import { useEffect, useRef, useState } from 'react'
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
import { playStyles } from '../../../data/products'
import './CategoryManagePage.css'

function DeleteCategoryDialog({ item, onCancel, onConfirm }) {
  const dialog = useRef(null)
  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="cat-dialog"
      aria-labelledby="cat-delete-title"
      aria-describedby="cat-delete-text"
      onCancel={onCancel}
    >
      <div className="cat-dialog__header">
        <h2 id="cat-delete-title" className="cat-dialog__title">
          {item.subcategories ? 'Xóa danh mục' : 'Xóa danh mục con'}
        </h2>
      </div>
      <div className="cat-dialog__body">
        <p id="cat-delete-text">
          Bạn muốn xóa “{item.name}”{item.subcategories?.length > 0
            ? ` và cả ${item.subcategories.length} danh mục con`
            : ''}? Thao tác này không thể hoàn tác.
        </p>
        <div className="cat-dialog__actions">
          <button type="button" className="cat-dialog__btn cat-dialog__btn--secondary" onClick={onCancel}>
            Hủy
          </button>
          <button type="button" className="cat-dialog__btn cat-dialog__btn--danger" onClick={onConfirm}>
            Xác nhận xóa
          </button>
        </div>
      </div>
    </dialog>
  )
}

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
    visible: category.visible,
    image: category.image,
    imageName: category.imageName,
    imageFile: null,
    description: category.description,
  }
}

function buildCreateForm() {
  return {
    code: 'Tự động tạo khi lưu',
    name: '',
    visible: true,
    image: '/images/Categories/racket.jpeg',
    imageName: 'racket.jpeg',
    imageFile: null,
    description: '',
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
  const [previousPath, setPreviousPath] = useState(adminSubPath)
  const [formState, setFormState] = useState(null)
  const [subStyle, setSubStyle] = useState('')
  const [subName, setSubName] = useState('')
  const [editingSubId, setEditingSubId] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  const subInput = useRef(null)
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

  useEffect(() => {
    let isMounted = true
    getAdminCategoriesApi()
      .then((list) => {
        if (!isMounted) return
        setCategories(list.map(mapAdminCategory))
      })
      .catch(() => {
        if (!isMounted) return
        setLoadFailed(true)
      })
      .finally(() => {
        if (!isMounted) return
        setIsLoading(false)
      })
    return () => {
      isMounted = false
    }
  }, [retry])

  const previewUrl = formState?.imageFile ? formState.image : null
  useEffect(() => {
    if (previewUrl) return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  if (previousPath !== adminSubPath) {
    setPreviousPath(adminSubPath)
    setFormState(null)
    setSubStyle('')
    setSubName('')
    setEditingSubId(null)
    setDeleteTarget(null)
  }

  const subView = parseCategorySubPath(adminSubPath)
  const activeCategory = subView?.categoryId
    ? categories.find((cat) => cat.id === subView.categoryId) || null
    : null

  const resolvedFormState =
    formState ??
    (subView?.mode === 'edit' && activeCategory
      ? buildEditForm(activeCategory)
      : subView?.mode === 'create'
        ? buildCreateForm()
        : null)

  const navigateSubView = (nextSubPath) => {
    onNavigateSubPath?.(nextSubPath)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  const openDetailView = (category) => {
    navigateSubView(`${category.id}`)
  }

  const openEditView = (category) => {
    navigateSubView(`${category.id}/edit`)
  }

  const openCreateView = () => {
    navigateSubView('new')
  }

  const closeSubView = () => {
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

  const runAction = async (request, onSuccess) => {
    if (isSaving) return
    setIsSaving(true)
    try {
      const result = await request()
      onSuccess(result.data)
      showFeedback(result.message || 'Đã lưu thay đổi.')
    } catch (error) {
      const data = error.response?.data
      const validationError = Object.values(data?.errors || {}).flat()[0]
      showFeedback(validationError || data?.message || 'Không thể lưu thay đổi. Vui lòng thử lại.')
    } finally {
      setIsSaving(false)
    }
  }

  const saveCategory = (data) => {
    setCategories((list) => {
      if (!list.some((cat) => cat.id === data.id)) return [...list, mapAdminCategory(data, list.length)]
      return list.map((cat, i) => cat.id === data.id ? mapAdminCategory(data, i) : cat)
    })
  }

  const updateChildren = (transform) => {
    setCategories((list) => list.map((cat) => cat.id === activeCategory.id
      ? { ...cat, subcategories: transform(cat.subcategories) }
      : cat))
  }

  const requestDelete = (item) => {
    if (item.productCount || item.products_count) {
      showFeedback('Không thể xóa danh mục đang có sản phẩm. Bạn có thể ẩn danh mục này.')
      return
    }
    setDeleteTarget(item)
  }

  const resetSubForm = () => {
    setSubStyle('')
    setSubName('')
    setEditingSubId(null)
  }

  const confirmDelete = () => {
    const { id, subcategories } = deleteTarget
    setDeleteTarget(null)
    if (subcategories) {
      runAction(() => deleteAdminCategoryApi(id), () => {
        setCategories((list) => list.filter((cat) => cat.id !== id)
          .map((cat, index) => ({ ...cat, displayOrder: index + 1 })))
      })
    } else {
      runAction(() => deleteAdminSubcategoryApi(id), () => {
        updateChildren((items) => items.filter((sub) => sub.id !== id))
        if (editingSubId === id) resetSubForm()
      })
    }
  }

  const deleteDialog = deleteTarget && (
    <DeleteCategoryDialog
      item={deleteTarget}
      onCancel={() => setDeleteTarget(null)}
      onConfirm={confirmDelete}
    />
  )

  const handleImageUpload = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    event.target.value = ''
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 4 * 1024 * 1024) {
      showFeedback('Vui lòng chọn ảnh JPG, PNG hoặc WEBP tối đa 4 MB.')
      return
    }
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

    if (!resolvedFormState.name.trim()) {
      showFeedback('Vui lòng nhập tên danh mục.')
      return
    }
    const formData = new FormData()
    formData.append('name', resolvedFormState.name.trim())
    formData.append('description', resolvedFormState.description.trim())
    formData.append('is_visible', resolvedFormState.visible ? '1' : '0')
    if (resolvedFormState.imageFile) {
      formData.append('image', resolvedFormState.imageFile)
    } else if (subView.mode === 'create') {
      formData.append('image_url', resolvedFormState.image)
    }

    runAction(
      () => activeCategory
        ? updateAdminCategoryApi(activeCategory.id, formData)
        : createAdminCategoryApi(formData),
      (data) => {
        saveCategory(data)
        openDetailView(data)
      },
    )
  }

  const saveChild = (data) => {
    updateChildren((items) => items.some((sub) => sub.id === data.id)
      ? items.map((sub) => sub.id === data.id ? data : sub)
      : [...items, data])
  }

  const handleSaveSubcategory = (event) => {
    event.preventDefault()
    const name = subName.trim()
    if (!name) return
    const fields = { name, play_style: subStyle || null }
    runAction(
      () => editingSubId
        ? updateAdminSubcategoryApi(editingSubId, fields)
        : createAdminSubcategoryApi(activeCategory.id, fields),
      (data) => {
        saveChild(data)
        resetSubForm()
      },
    )
  }

  if (isLoading) return <p role="status">Đang tải danh mục...</p>
  if (loadFailed || (subView?.categoryId != null && !activeCategory)) {
    return (
      <section className="cat-section-card">
        <p role="alert">{loadFailed ? 'Không thể tải danh mục.' : 'Không tìm thấy danh mục.'}</p>
        {loadFailed ? (
          <button className="cat-back-btn" onClick={() => {
            setLoadFailed(false)
            setIsLoading(true)
            setRetry(retry + 1)
          }}>Thử lại</button>
        ) : (
          <button className="cat-back-btn" onClick={closeSubView}>Quay lại danh sách</button>
        )}
      </section>
    )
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
                  maxLength={255}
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
                  maxLength={5000}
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
            disabled={isSaving || !currentForm.name.trim()}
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

          {deleteDialog}
          {/* Section 2: Danh mục con */}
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

            <form onSubmit={handleSaveSubcategory} className="cat-sub-form">
              <input
                ref={subInput}
                type="text"
                aria-label="Tên danh mục con"
                placeholder="Tên danh mục con..."
                value={subName}
                onChange={(event) => setSubName(event.target.value)}
                className="cat-form-control"
                maxLength={255}
                required
                disabled={isSaving}
              />
              <select className="cat-form-control" aria-label="Lối chơi của danh mục con"
                value={subStyle} onChange={(event) => setSubStyle(event.target.value)} disabled={isSaving}>
                <option value="">Không phân loại lối chơi</option>
                {Object.entries(playStyles).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
              {editingSubId && (
                <button type="button" className="cat-footer-back-btn" onClick={resetSubForm}>
                  Hủy
                </button>
              )}
              <button type="submit" disabled={isSaving || !subName.trim()} className="cat-footer-primary-btn">
                {editingSubId ? 'Lưu thay đổi' : 'Thêm danh mục con'}
              </button>
            </form>

            <div className="cat-table-wrap">
              <table className="cat-table cat-sub-table">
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
                        <th scope="row" className="cat-table__name">
                          {sub.name}
                          {sub.play_style && <small> · {playStyles[sub.play_style]}</small>}
                        </th>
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
                              disabled={isSaving}
                              title="Sửa danh mục con"
                              aria-label={`Sửa ${sub.name}`}
                              onClick={() => {
                                setEditingSubId(sub.id)
                                setSubName(sub.name)
                                setSubStyle(sub.play_style ?? '')
                                subInput.current?.focus()
                                subInput.current?.select()
                              }}
                            >
                              <span className="material-symbols-outlined" aria-hidden="true">edit</span>
                            </button>
                            <button
                              type="button"
                              className="cat-action-btn"
                              disabled={isSaving}
                              title={sub.is_visible ? 'Ẩn' : 'Hiện'}
                              aria-label={`${sub.is_visible ? 'Ẩn' : 'Hiện'} ${sub.name}`}
                              onClick={() => runAction(() => updateAdminSubcategoryApi(sub.id, {
                                name: sub.name,
                                is_visible: !sub.is_visible,
                              }), saveChild)}
                            >
                              <span className="material-symbols-outlined" aria-hidden="true">
                                {sub.is_visible ? 'visibility_off' : 'visibility'}
                              </span>
                            </button>
                            <button
                              type="button"
                              className="cat-action-btn cat-action-btn--danger"
                              title="Xóa danh mục con"
                              disabled={isSaving}
                              aria-label={`Xóa ${sub.name}`}
                              onClick={() => requestDelete(sub)}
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

  return (
    <div className="admin-categories">
      {deleteDialog}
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
                        disabled={isSaving}
                        onClick={() => runAction(() => toggleAdminCategoryVisibilityApi(cat.id, !cat.visible), saveCategory)}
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
                          disabled={isSaving}
                          onClick={() => requestDelete(cat)}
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
