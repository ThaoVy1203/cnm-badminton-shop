import { useEffect, useMemo, useRef, useState } from 'react'
import { products } from '../../../data/products'
import './WarrantyManagePage.css'

const PRODUCT_WARRANTY_SEED = {
  1: {
    category: 'Vợt cầu lông',
    subcategory: 'Vợt thiên công',
    warrantyMonths: 6,
    warrantyNote:
      'Bảo hành 6 tháng lỗi kỹ thuật khung vợt từ nhà sản xuất (không áp dụng va chạm hoặc căng vượt mức kg quy định).',
  },
  2: {
    category: 'Vợt cầu lông',
    subcategory: 'Vợt thiên thủ',
    warrantyMonths: 6,
    warrantyNote: 'Bảo hành 6 tháng lỗi kỹ thuật khung vợt chính hãng.',
  },
  3: {
    category: 'Giày cầu lông',
    subcategory: 'Giày unisex',
    warrantyMonths: null,
    warrantyNote: '',
  },
  4: {
    category: 'Túi & Balo',
    subcategory: 'Balo cầu lông',
    warrantyMonths: 6,
    warrantyNote: 'Bảo hành 6 tháng lỗi đường may và khóa kéo.',
  },
  5: {
    category: 'Thời trang',
    subcategory: 'Áo',
    warrantyMonths: null,
    warrantyNote: '',
  },
  6: {
    category: 'Phụ kiện',
    subcategory: 'Quả cầu',
    warrantyMonths: null,
    warrantyNote: '',
  },
  7: {
    category: 'Vợt cầu lông',
    subcategory: 'Vợt thiên công',
    warrantyMonths: 6,
    warrantyNote: 'Bảo hành 6 tháng lỗi kỹ thuật khung vợt từ nhà sản xuất.',
  },
  8: {
    category: 'Phụ kiện',
    subcategory: 'Dây cước',
    warrantyMonths: null,
    warrantyNote: '',
  },
}

const INITIAL_WARRANTIES = products.map((product) => {
  const seed = PRODUCT_WARRANTY_SEED[product.id] || {
    category: 'Phụ kiện',
    subcategory: 'Khác',
    warrantyMonths: null,
    warrantyNote: '',
  }

  return {
    id: String(product.id),
    name: product.name,
    brand: product.brand,
    category: seed.category,
    subcategory: seed.subcategory,
    image: product.image,
    warrantyMonths: seed.warrantyMonths,
    warrantyNote: seed.warrantyNote,
  }
})

const CATEGORY_FILTER_OPTIONS = Array.from(
  new Set(INITIAL_WARRANTIES.map((item) => item.category)),
)

const DURATION_OPTIONS = [
  { label: 'Không bảo hành (NULL)', value: '' },
  { label: '3 tháng', value: '3' },
  { label: '6 tháng', value: '6' },
  { label: '12 tháng', value: '12' },
  { label: '24 tháng', value: '24' },
]

function parseWarrantySubPath(adminSubPath) {
  if (!adminSubPath) return null
  const parts = adminSubPath.split('/').filter(Boolean)
  const itemId = parts[0]
  if (!itemId) return null
  if (parts[1] === 'edit') return { mode: 'edit', itemId }
  return { mode: 'detail', itemId }
}

function buildEditForm(item) {
  return {
    name: item.name,
    metaLabel: `${item.brand} · ${item.subcategory}`,
    hasWarranty: item.warrantyMonths !== null,
    warrantyMonths: item.warrantyMonths !== null ? String(item.warrantyMonths) : '',
    warrantyNote: item.warrantyNote || '',
  }
}

function formatDuration(months) {
  return months !== null && months > 0 ? `${months} tháng` : '_'
}

export default function WarrantyManagePage({
  adminSubPath = '',
  onNavigateSubPath,
  registerBackFromSubView,
}) {
  const [warranties, setWarranties] = useState(INITIAL_WARRANTIES)
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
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

  const subView = parseWarrantySubPath(adminSubPath)
  const activeItem = subView?.itemId
    ? warranties.find((item) => item.id === subView.itemId) || null
    : null

  const resolvedFormState =
    formState ??
    (subView?.mode === 'edit' && activeItem ? buildEditForm(activeItem) : null)

  const navigateSubView = (nextSubPath) => {
    onNavigateSubPath?.(nextSubPath)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  const openDetailView = (item) => {
    setFormState(null)
    navigateSubView(item.id)
  }

  const openEditView = (item) => {
    setFormState(buildEditForm(item))
    navigateSubView(`${item.id}/edit`)
  }

  const closeSubView = () => {
    setFormState(null)
    navigateSubView('')
  }

  useEffect(() => {
    registerBackFromSubView?.(closeSubView)
    return () => registerBackFromSubView?.(null)
  })

  const filteredWarranties = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return warranties.filter((item) => {
      const hasWarranty = item.warrantyMonths !== null
      const durationText = formatDuration(item.warrantyMonths).toLowerCase()
      const matchesQuery =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.brand.toLowerCase().includes(query) ||
        item.subcategory.toLowerCase().includes(query) ||
        item.warrantyNote.toLowerCase().includes(query) ||
        durationText.includes(query)
      const matchesCategory =
        categoryFilter === 'all' || item.category === categoryFilter
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && hasWarranty) ||
        (statusFilter === 'none' && !hasWarranty)
      return matchesQuery && matchesCategory && matchesStatus
    })
  }, [warranties, searchQuery, categoryFilter, statusFilter])

  const activeItems = warranties.filter((item) => item.warrantyMonths !== null)
  const activeCount = activeItems.length
  const inactiveCount = warranties.length - activeCount

  const mostCommonDuration = useMemo(() => {
    if (activeItems.length === 0) return '_'
    const counts = {}
    activeItems.forEach((item) => {
      counts[item.warrantyMonths] = (counts[item.warrantyMonths] || 0) + 1
    })
    const topMonths = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0]
    return `${topMonths} tháng`
  }, [activeItems])

  const handleResetFilters = () => {
    setSearchQuery('')
    setCategoryFilter('all')
    setStatusFilter('all')
  }

  const handleStatusChange = (nextStatus) => {
    const nextHasWarranty = nextStatus === 'active'
    setFormState((prev) => {
      const current = prev ?? resolvedFormState
      if (!current) return null
      return {
        ...current,
        hasWarranty: nextHasWarranty,
        warrantyMonths: nextHasWarranty
          ? current.warrantyMonths || '6'
          : '',
      }
    })
  }

  const handleDurationChange = (nextValue) => {
    setFormState((prev) => {
      const current = prev ?? resolvedFormState
      if (!current) return null
      return {
        ...current,
        warrantyMonths: nextValue,
        hasWarranty: Boolean(nextValue),
      }
    })
  }

  const handleSave = (event) => {
    event.preventDefault()
    if (!activeItem || !resolvedFormState) return

    const parsedMonths = resolvedFormState.hasWarranty
      ? Math.max(1, Number.parseInt(resolvedFormState.warrantyMonths, 10) || 6)
      : null
    const nextNote = parsedMonths !== null ? resolvedFormState.warrantyNote.trim() : ''

    setWarranties((prev) =>
      prev.map((item) =>
        item.id === activeItem.id
          ? {
              ...item,
              warrantyMonths: parsedMonths,
              warrantyNote: nextNote,
            }
          : item,
      ),
    )
    closeSubView()
    showToast(`Đã lưu bảo hành cho sản phẩm: ${activeItem.name}`)
  }

  if (subView?.mode === 'detail' && activeItem) {
    const isActive = activeItem.warrantyMonths !== null
    return (
      <div className="warranty-subpage">
        <section className="warranty-card" aria-label="Thông tin bảo hành sản phẩm">
          <div className="warranty-card__header">
            <span className="warranty-card__icon" aria-hidden="true">
              <span className="material-symbols-outlined">verified_user</span>
            </span>
            <div>
              <h2 className="warranty-card__title">Thông tin bảo hành sản phẩm</h2>
              <p className="warranty-card__subtitle">
                Cấu hình trực tiếp theo cột warranty_months &amp; warranty_note của bảng products
              </p>
            </div>
          </div>

          <div className="warranty-inner-box">
            <div className="warranty-form-grid-2">
              <div className="warranty-field">
                <span className="warranty-field__label">Tên sản phẩm</span>
                <div className="warranty-field__static is-name">{activeItem.name}</div>
              </div>

              <div className="warranty-field">
                <span className="warranty-field__label">Thương hiệu · Danh mục con</span>
                <div className="warranty-field__static is-count">
                  {activeItem.brand} · {activeItem.subcategory}
                </div>
              </div>
            </div>

            <div className="warranty-form-grid-2">
              <div className="warranty-field">
                <span className="warranty-field__label">Trạng thái bảo hành</span>
                <div className="warranty-field__static">
                  <span>
                    {isActive ? 'Đang áp dụng bảo hành' : 'Không áp dụng bảo hành'}
                  </span>
                  <span
                    className={`warranty-status-pill ${
                      isActive ? 'is-active' : 'is-none'
                    }`}
                  >
                    {isActive ? 'Có bảo hành' : 'Không bảo hành'}
                  </span>
                </div>
              </div>

              <div className="warranty-field">
                <span className="warranty-field__label">Thời hạn bảo hành</span>
                <div className="warranty-field__static is-duration">
                  {formatDuration(activeItem.warrantyMonths)}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="warranty-card" aria-label="Sản phẩm áp dụng">
          <div className="warranty-card__header">
            <span className="warranty-card__icon" aria-hidden="true">
              <span className="material-symbols-outlined">inventory_2</span>
            </span>
            <div>
              <h2 className="warranty-card__title">Sản phẩm áp dụng</h2>
              <p className="warranty-card__subtitle">
                Hình ảnh đại diện và phân loại sản phẩm
              </p>
            </div>
          </div>

          <div className="warranty-cat-dashed">
            <img
              src={activeItem.image}
              alt={activeItem.name}
              className="warranty-cat-dashed__thumb"
            />
            <div>
              <p className="warranty-cat-dashed__name">{activeItem.name}</p>
              <p className="warranty-cat-dashed__desc">
                {isActive
                  ? `Sản phẩm được bảo hành ${activeItem.warrantyMonths} tháng tính từ ngày mua trên hóa đơn.`
                  : 'Sản phẩm này hiện không áp dụng chính sách bảo hành (warranty_months = NULL).'}
              </p>
            </div>
          </div>
        </section>

        <section className="warranty-card" aria-label="Điều kiện và ghi chú bảo hành">
          <div className="warranty-card__header">
            <span className="warranty-card__icon" aria-hidden="true">
              <span className="material-symbols-outlined">description</span>
            </span>
            <div>
              <h2 className="warranty-card__title">Điều kiện &amp; Ghi chú</h2>
              <p className="warranty-card__subtitle">
                Quy định tiếp nhận bảo hành hiển thị cho sản phẩm này
              </p>
            </div>
          </div>

          <div className="warranty-field">
            <span className="warranty-field__label">Điều kiện áp dụng (warranty_note)</span>
            <div className="warranty-field__static is-multiline">
              {activeItem.warrantyNote || 'Chưa có điều kiện bảo hành cho sản phẩm này.'}
            </div>
          </div>
        </section>

        <div className="warranty-subpage-actions">
          <button
            type="button"
            onClick={closeSubView}
            className="warranty-subpage-btn is-secondary"
          >
            Quay lại
          </button>

          <a
            href={`#/admin/warranty/${activeItem.id}/edit`}
            onClick={(event) => {
              event.preventDefault()
              openEditView(activeItem)
            }}
            className="warranty-subpage-btn is-primary"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              edit
            </span>
            <span>Chỉnh sửa bảo hành</span>
          </a>
        </div>
      </div>
    )
  }

  if (subView?.mode === 'edit' && activeItem && resolvedFormState) {
    return (
      <form className="warranty-subpage" onSubmit={handleSave}>
        <section className="warranty-card" aria-label="Cấu hình bảo hành sản phẩm">
          <div className="warranty-card__header">
            <span className="warranty-card__icon" aria-hidden="true">
              <span className="material-symbols-outlined">edit_note</span>
            </span>
            <div>
              <h2 className="warranty-card__title">Cấu hình bảo hành sản phẩm</h2>
              <p className="warranty-card__subtitle">
                Điền số tháng là có bảo hành, chọn không bảo hành để lưu giá trị trống (NULL)
              </p>
            </div>
          </div>

          <div className="warranty-inner-box">
            <div className="warranty-form-grid-2">
              <label className="warranty-field">
                <span className="warranty-field__label">Sản phẩm</span>
                <input
                  type="text"
                  value={resolvedFormState.name}
                  readOnly
                  className="warranty-field__input is-strong"
                />
              </label>

              <label className="warranty-field">
                <span className="warranty-field__label">Thương hiệu · Danh mục con</span>
                <input
                  type="text"
                  value={resolvedFormState.metaLabel}
                  readOnly
                  className="warranty-field__input is-strong"
                />
              </label>
            </div>

            <div className="warranty-form-grid-2">
              <label className="warranty-field">
                <span className="warranty-field__label">Trạng thái bảo hành *</span>
                <select
                  value={resolvedFormState.hasWarranty ? 'active' : 'none'}
                  onChange={(event) => handleStatusChange(event.target.value)}
                  className="warranty-field__select"
                >
                  <option value="active">Áp dụng bảo hành</option>
                  <option value="none">Không áp dụng bảo hành</option>
                </select>
              </label>

              <label className="warranty-field">
                <span className="warranty-field__label">Thời hạn bảo hành (warranty_months) *</span>
                <select
                  value={resolvedFormState.warrantyMonths}
                  onChange={(event) => handleDurationChange(event.target.value)}
                  className="warranty-field__select"
                >
                  {DURATION_OPTIONS.map((opt) => (
                    <option key={opt.label} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        </section>

        <section className="warranty-card" aria-label="Điều kiện và ghi chú bảo hành">
          <div className="warranty-card__header">
            <span className="warranty-card__icon" aria-hidden="true">
              <span className="material-symbols-outlined">description</span>
            </span>
            <div>
              <h2 className="warranty-card__title">Điều kiện &amp; Ghi chú</h2>
              <p className="warranty-card__subtitle">
                Nội dung lưu vào trường warranty_note của sản phẩm (tự xóa trống nếu không bảo hành)
              </p>
            </div>
          </div>

          <label className="warranty-field">
            <span className="warranty-field__label">Điều kiện áp dụng</span>
            <textarea
              rows={3}
              disabled={!resolvedFormState.hasWarranty}
              value={resolvedFormState.warrantyNote}
              onChange={(event) =>
                setFormState((prev) => ({
                  ...(prev ?? resolvedFormState),
                  warrantyNote: event.target.value,
                }))
              }
              placeholder={
                resolvedFormState.hasWarranty
                  ? 'VD: Bảo hành lỗi kỹ thuật khung vợt từ nhà sản xuất...'
                  : 'Sản phẩm không áp dụng bảo hành.'
              }
              className="warranty-field__textarea"
            />
          </label>
        </section>

        <div className="warranty-subpage-actions">
          <button
            type="button"
            onClick={closeSubView}
            className="warranty-subpage-btn is-secondary"
          >
            Hủy
          </button>
          <button type="submit" className="warranty-subpage-btn is-primary">
            <span className="material-symbols-outlined" aria-hidden="true">
              save
            </span>
            <span>Lưu bảo hành</span>
          </button>
        </div>
      </form>
    )
  }

  return (
    <div className="warranty-manage-page">
      <section aria-label="Tổng quan bảo hành sản phẩm" className="warranty-kpi-grid">
        <article className="warranty-kpi-card">
          <div className="warranty-kpi-text">
            <p className="warranty-kpi-label">Sản phẩm có bảo hành</p>
            <p className="warranty-kpi-value is-primary">
              {activeCount} / {warranties.length}
            </p>
            <p className="warranty-kpi-note is-primary">
              {warranties.length > 0
                ? `${Math.round((activeCount / warranties.length) * 100)}% tổng sản phẩm`
                : 'Chưa có sản phẩm'}
            </p>
          </div>
          <span className="warranty-kpi-icon is-primary-container" aria-hidden="true">
            <span className="material-symbols-outlined">verified_user</span>
          </span>
        </article>

        <article className="warranty-kpi-card">
          <div className="warranty-kpi-text">
            <p className="warranty-kpi-label">Thời hạn phổ biến</p>
            <p className="warranty-kpi-value">{mostCommonDuration}</p>
            <p className="warranty-kpi-note">Tính từ ngày mua trên hóa đơn</p>
          </div>
          <span className="warranty-kpi-icon is-neutral-green" aria-hidden="true">
            <span className="material-symbols-outlined">schedule</span>
          </span>
        </article>

        <article className="warranty-kpi-card">
          <div className="warranty-kpi-text">
            <p className="warranty-kpi-label">Không bảo hành</p>
            <p className="warranty-kpi-value">{inactiveCount}</p>
            <p className="warranty-kpi-note">Hiển thị mặc định: _</p>
          </div>
          <span className="warranty-kpi-icon is-neutral" aria-hidden="true">
            <span className="material-symbols-outlined">block</span>
          </span>
        </article>
      </section>

      <section aria-label="Bộ lọc bảo hành" className="warranty-filter-bar">
        <div className="warranty-search-field">
          <span className="material-symbols-outlined warranty-search-icon" aria-hidden="true">
            search
          </span>
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Tìm theo tên sản phẩm, thương hiệu hoặc điều kiện..."
            aria-label="Tìm theo tên sản phẩm, thương hiệu hoặc điều kiện"
            className="warranty-search-input"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
          aria-label="Lọc theo danh mục"
          className="warranty-filter-select"
        >
          <option value="all">Tất cả danh mục</option>
          {CATEGORY_FILTER_OPTIONS.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          aria-label="Lọc theo trạng thái bảo hành"
          className="warranty-filter-select"
        >
          <option value="all">Tất cả trạng thái ({warranties.length})</option>
          <option value="active">Có bảo hành</option>
          <option value="none">Không bảo hành (_)</option>
        </select>

        <button
          type="button"
          onClick={handleResetFilters}
          className="warranty-reset-btn"
        >
          Đặt lại
        </button>
      </section>

      <section aria-labelledby="warranty-table-heading" className="warranty-table-card">
        <div className="warranty-table-header">
          <h2 id="warranty-table-heading" className="warranty-table-title">
            Chính sách bảo hành theo sản phẩm
          </h2>
          <span className="warranty-table-scope">Phạm vi: Từng sản phẩm</span>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="warranty-table-heading"
          className="warranty-table-region"
        >
          <table className="warranty-table">
            <thead>
              <tr>
                <th>Sản phẩm</th>
                <th className="is-center">Trạng thái bảo hành</th>
                <th className="is-center">Thời hạn</th>
                <th>Điều kiện &amp; Ghi chú</th>
                <th className="is-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredWarranties.length === 0 ? (
                <tr>
                  <td colSpan={5} className="warranty-empty-cell">
                    Không tìm thấy sản phẩm phù hợp với bộ lọc hiện tại.
                  </td>
                </tr>
              ) : (
                filteredWarranties.map((item) => {
                  const isActive = item.warrantyMonths !== null
                  return (
                    <tr key={item.id}>
                      <td data-label="Sản phẩm">
                        <div className="warranty-cat-cell">
                          <img
                            src={item.image}
                            alt={item.name}
                            className="warranty-cat-thumb"
                          />
                          <div className="warranty-cat-info">
                            <span className="warranty-cat-name">{item.name}</span>
                            <span className="warranty-cat-count">
                              {item.brand} · {item.subcategory}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td data-label="Trạng thái bảo hành" className="is-center">
                        <span
                          className={`warranty-status-pill ${
                            isActive ? 'is-active' : 'is-none'
                          }`}
                        >
                          {isActive ? 'Có bảo hành' : 'Không bảo hành'}
                        </span>
                      </td>

                      <td data-label="Thời hạn" className="is-center">
                        {isActive ? (
                          <span className="warranty-duration-pill">
                            {formatDuration(item.warrantyMonths)}
                          </span>
                        ) : (
                          <span className="warranty-duration-empty">_</span>
                        )}
                      </td>

                      <td data-label="Điều kiện & Ghi chú" className="warranty-note-cell">
                        {item.warrantyNote || '—'}
                      </td>

                      <td data-label="Thao tác" className="is-right">
                        <div className="warranty-row-actions">
                          <button
                            type="button"
                            onClick={() => openDetailView(item)}
                            aria-label={`Xem chi tiết bảo hành ${item.name}`}
                            title="Xem chi tiết"
                            className="warranty-icon-btn"
                          >
                            <span className="material-symbols-outlined" aria-hidden="true">
                              visibility
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditView(item)}
                            aria-label={`Chỉnh sửa bảo hành ${item.name}`}
                            title="Chỉnh sửa"
                            className="warranty-icon-btn"
                          >
                            <span className="material-symbols-outlined" aria-hidden="true">
                              edit
                            </span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {toastMessage && (
        <div role="status" aria-live="polite" className="warranty-toast">
          {toastMessage}
        </div>
      )}
    </div>
  )
}
