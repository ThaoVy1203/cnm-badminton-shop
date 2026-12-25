import { useEffect, useMemo, useRef, useState } from 'react'
import './WarrantyManagePage.css'

const INITIAL_WARRANTIES = [
  {
    id: 'cat-racket',
    name: 'Vợt cầu lông',
    productCount: 18,
    image: '/images/Categories/racket.jpeg',
    status: 'active',
    duration: '6 tháng',
    note: 'Bảo hành 6 tháng lỗi kỹ thuật khung vợt từ nhà sản xuất (không áp dụng va chạm hoặc căng vượt mức kg quy định).',
    internalNote:
      'Kiểm tra tem bảo hành điện tử và lịch sử căng cước tại cửa hàng trước khi gửi hãng thẩm định.',
  },
  {
    id: 'cat-shoes',
    name: 'Giày cầu lông',
    productCount: 12,
    image: '/images/Categories/shoes.jpeg',
    status: 'none',
    duration: '_',
    note: 'Sản phẩm thuộc danh mục giày không nằm trong chính sách bảo hành định kỳ.',
    internalNote: 'Hỗ trợ kiểm tra keo đế và đổi size trong vòng 7 ngày nếu chưa qua sử dụng.',
  },
  {
    id: 'cat-clothes',
    name: 'Trang phục',
    productCount: 10,
    image: '/images/Categories/clothes.jpeg',
    status: 'none',
    duration: '_',
    note: 'Sản phẩm trang phục chỉ hỗ trợ đổi size trong 7 ngày, không áp dụng bảo hành.',
    internalNote: 'Kiểm tra nguyên tem mác trước khi thực hiện đổi trả.',
  },
  {
    id: 'cat-accessories',
    name: 'Phụ kiện',
    productCount: 8,
    image: '/images/Categories/phukien.jpeg',
    status: 'none',
    duration: '_',
    note: 'Phụ kiện (quấn cán, cước, bao vợt, ống cầu) không áp dụng chính sách bảo hành.',
    internalNote: 'Không áp dụng bảo hành cho phụ kiện tiêu hao.',
  },
]

const DURATION_OPTIONS = [
  { label: '6 tháng (Áp dụng bảo hành)', value: '6 tháng' },
  { label: '3 tháng (Áp dụng bảo hành)', value: '3 tháng' },
  { label: '12 tháng (Áp dụng bảo hành)', value: '12 tháng' },
  { label: 'Không áp dụng (_)', value: '_' },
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
    productCountLabel: `${item.productCount} sản phẩm`,
    status: item.status,
    duration: item.duration,
    note: item.note || '',
    internalNote: item.internalNote || '',
  }
}

export default function WarrantyManagePage({
  adminSubPath = '',
  onNavigateSubPath,
  registerBackFromSubView,
}) {
  const [warranties, setWarranties] = useState(INITIAL_WARRANTIES)
  const [searchQuery, setSearchQuery] = useState('')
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
      const matchesQuery =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.note.toLowerCase().includes(query) ||
        item.duration.toLowerCase().includes(query)
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter
      return matchesQuery && matchesStatus
    })
  }, [warranties, searchQuery, statusFilter])

  const activeItems = warranties.filter((item) => item.status === 'active')
  const activeCount = activeItems.length
  const inactiveCount = warranties.length - activeCount
  const activeNamesLabel =
    activeItems.length > 0
      ? `Chỉ áp dụng: ${activeItems.map((item) => item.name).join(', ')}`
      : 'Chưa có danh mục nào áp dụng'

  const handleResetFilters = () => {
    setSearchQuery('')
    setStatusFilter('all')
  }

  const handleStatusChange = (nextStatus) => {
    setFormState((prev) => {
      const current = prev ?? resolvedFormState
      if (!current) return null
      return {
        ...current,
        status: nextStatus,
        duration:
          nextStatus === 'active'
            ? current.duration === '_' || !current.duration.trim()
              ? '6 tháng'
              : current.duration
            : '_',
      }
    })
  }

  const handleDurationChange = (nextDuration) => {
    setFormState((prev) => {
      const current = prev ?? resolvedFormState
      if (!current) return null
      return {
        ...current,
        duration: nextDuration,
        status: nextDuration === '_' ? 'none' : 'active',
      }
    })
  }

  const handleSave = (event) => {
    event.preventDefault()
    if (!activeItem || !resolvedFormState) return

    const nextStatus = resolvedFormState.status
    const nextDuration =
      nextStatus === 'active'
        ? resolvedFormState.duration === '_'
          ? '6 tháng'
          : resolvedFormState.duration
        : '_'
    const nextNote = resolvedFormState.note.trim()
    const nextInternalNote = resolvedFormState.internalNote.trim()

    setWarranties((prev) =>
      prev.map((item) =>
        item.id === activeItem.id
          ? {
              ...item,
              status: nextStatus,
              duration: nextDuration,
              note: nextNote,
              internalNote: nextInternalNote,
            }
          : item
      )
    )
    closeSubView()
    showToast(`Đã lưu chính sách bảo hành cho danh mục ${activeItem.name}`)
  }

  if (subView?.mode === 'detail' && activeItem) {
    const isActive = activeItem.status === 'active'
    return (
      <div className="warranty-subpage">
        <section className="warranty-card" aria-label="Thông tin chính sách bảo hành">
          <div className="warranty-card__header">
            <span className="warranty-card__icon" aria-hidden="true">
              <span className="material-symbols-outlined">verified_user</span>
            </span>
            <div>
              <h2 className="warranty-card__title">Thông tin chính sách bảo hành</h2>
              <p className="warranty-card__subtitle">
                Phạm vi áp dụng theo danh mục sản phẩm và thời hạn tiêu chuẩn
              </p>
            </div>
          </div>

          <div className="warranty-inner-box">
            <div className="warranty-form-grid-2">
              <div className="warranty-field">
                <span className="warranty-field__label">Danh mục sản phẩm</span>
                <div className="warranty-field__static is-name">{activeItem.name}</div>
              </div>

              <div className="warranty-field">
                <span className="warranty-field__label">
                  Số lượng sản phẩm trong danh mục
                </span>
                <div className="warranty-field__static is-count">
                  {activeItem.productCount} sản phẩm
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
                    {isActive ? 'Áp dụng bảo hành' : 'Không bảo hành'}
                  </span>
                </div>
              </div>

              <div className="warranty-field">
                <span className="warranty-field__label">Thời hạn bảo hành</span>
                <div className="warranty-field__static is-duration">
                  {isActive ? activeItem.duration : '_'}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="warranty-card" aria-label="Danh mục áp dụng">
          <div className="warranty-card__header">
            <span className="warranty-card__icon" aria-hidden="true">
              <span className="material-symbols-outlined">category</span>
            </span>
            <div>
              <h2 className="warranty-card__title">Danh mục áp dụng</h2>
              <p className="warranty-card__subtitle">
                Hình ảnh đại diện và thông tin nhận diện danh mục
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
                  ? `Áp dụng cho toàn bộ ${activeItem.productCount} sản phẩm thuộc danh mục ${activeItem.name} tính từ ngày mua trên hóa đơn.`
                  : `Hiện không áp dụng bảo hành cho ${activeItem.productCount} sản phẩm thuộc danh mục ${activeItem.name}.`}
              </p>
            </div>
          </div>
        </section>

        <section className="warranty-card" aria-label="Điều kiện và ghi chú">
          <div className="warranty-card__header">
            <span className="warranty-card__icon" aria-hidden="true">
              <span className="material-symbols-outlined">description</span>
            </span>
            <div>
              <h2 className="warranty-card__title">Điều kiện &amp; Ghi chú</h2>
              <p className="warranty-card__subtitle">
                Quy định tiếp nhận bảo hành và các trường hợp ngoại lệ
              </p>
            </div>
          </div>

          <div className="warranty-field">
            <span className="warranty-field__label">Điều kiện áp dụng</span>
            <div className="warranty-field__static is-multiline">
              {activeItem.note || 'Chưa có điều kiện áp dụng.'}
            </div>
          </div>

          <div className="warranty-field">
            <span className="warranty-field__label">Lưu ý xử lý nội bộ</span>
            <div className="warranty-field__static">
              {activeItem.internalNote || 'Chưa có lưu ý nội bộ.'}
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
        <section className="warranty-card" aria-label="Cấu hình chính sách bảo hành">
          <div className="warranty-card__header">
            <span className="warranty-card__icon" aria-hidden="true">
              <span className="material-symbols-outlined">edit_note</span>
            </span>
            <div>
              <h2 className="warranty-card__title">Cấu hình chính sách bảo hành</h2>
              <p className="warranty-card__subtitle">
                Cập nhật trạng thái áp dụng và thời hạn bảo hành theo danh mục sản phẩm
              </p>
            </div>
          </div>

          <div className="warranty-inner-box">
            <div className="warranty-form-grid-2">
              <label className="warranty-field">
                <span className="warranty-field__label">Danh mục sản phẩm *</span>
                <input
                  type="text"
                  value={resolvedFormState.name}
                  readOnly
                  className="warranty-field__input is-strong"
                />
              </label>

              <label className="warranty-field">
                <span className="warranty-field__label">Số lượng sản phẩm</span>
                <input
                  type="text"
                  value={resolvedFormState.productCountLabel}
                  readOnly
                  className="warranty-field__input is-strong"
                />
              </label>
            </div>

            <div className="warranty-form-grid-2">
              <label className="warranty-field">
                <span className="warranty-field__label">Trạng thái bảo hành *</span>
                <select
                  value={resolvedFormState.status}
                  onChange={(event) => handleStatusChange(event.target.value)}
                  className="warranty-field__select"
                >
                  <option value="active">Áp dụng bảo hành</option>
                  <option value="none">Không áp dụng bảo hành</option>
                </select>
              </label>

              <label className="warranty-field">
                <span className="warranty-field__label">Thời hạn bảo hành *</span>
                <select
                  value={resolvedFormState.duration}
                  onChange={(event) => handleDurationChange(event.target.value)}
                  className="warranty-field__select"
                >
                  {DURATION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        </section>

        <section className="warranty-card" aria-label="Điều kiện và ghi chú">
          <div className="warranty-card__header">
            <span className="warranty-card__icon" aria-hidden="true">
              <span className="material-symbols-outlined">description</span>
            </span>
            <div>
              <h2 className="warranty-card__title">Điều kiện &amp; Ghi chú</h2>
              <p className="warranty-card__subtitle">
                Chỉnh sửa mô tả điều kiện bảo hành và lưu ý tiếp nhận tại cửa hàng
              </p>
            </div>
          </div>

          <label className="warranty-field">
            <span className="warranty-field__label">Điều kiện áp dụng</span>
            <textarea
              rows={3}
              value={resolvedFormState.note}
              onChange={(event) =>
                setFormState((prev) => ({
                  ...(prev ?? resolvedFormState),
                  note: event.target.value,
                }))
              }
              placeholder="Nhập điều kiện áp dụng bảo hành..."
              className="warranty-field__textarea"
            />
          </label>

          <label className="warranty-field">
            <span className="warranty-field__label">Lưu ý xử lý nội bộ</span>
            <textarea
              rows={2}
              value={resolvedFormState.internalNote}
              onChange={(event) =>
                setFormState((prev) => ({
                  ...(prev ?? resolvedFormState),
                  internalNote: event.target.value,
                }))
              }
              placeholder="Nhập lưu ý tiếp nhận tại cửa hàng..."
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
            <span>Lưu chính sách</span>
          </button>
        </div>
      </form>
    )
  }

  return (
    <div className="warranty-manage-page">
      <section aria-label="Tổng quan bảo hành danh mục" className="warranty-kpi-grid">
        <article className="warranty-kpi-card">
          <div className="warranty-kpi-text">
            <p className="warranty-kpi-label">Danh mục được bảo hành</p>
            <p className="warranty-kpi-value is-primary">
              {activeCount} / {warranties.length}
            </p>
            <p className="warranty-kpi-note is-primary">{activeNamesLabel}</p>
          </div>
          <span className="warranty-kpi-icon is-primary-container" aria-hidden="true">
            <span className="material-symbols-outlined">verified_user</span>
          </span>
        </article>

        <article className="warranty-kpi-card">
          <div className="warranty-kpi-text">
            <p className="warranty-kpi-label">Thời hạn tiêu chuẩn</p>
            <p className="warranty-kpi-value">6 tháng</p>
            <p className="warranty-kpi-note">Tính từ ngày mua trên hóa đơn</p>
          </div>
          <span className="warranty-kpi-icon is-neutral-green" aria-hidden="true">
            <span className="material-symbols-outlined">schedule</span>
          </span>
        </article>

        <article className="warranty-kpi-card">
          <div className="warranty-kpi-text">
            <p className="warranty-kpi-label">Danh mục không bảo hành</p>
            <p className="warranty-kpi-value">{inactiveCount}</p>
            <p className="warranty-kpi-note">Giá trị mặc định: _</p>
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
            placeholder="Tìm theo tên danh mục hoặc điều kiện..."
            aria-label="Tìm theo tên danh mục hoặc điều kiện"
            className="warranty-search-input"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          aria-label="Lọc theo trạng thái bảo hành"
          className="warranty-filter-select"
        >
          <option value="all">Tất cả danh mục ({warranties.length})</option>
          <option value="active">Có bảo hành (6 tháng)</option>
          <option value="none">Không áp dụng (_)</option>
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
            Chính sách bảo hành theo danh mục sản phẩm
          </h2>
          <span className="warranty-table-scope">Phạm vi: Danh mục sản phẩm</span>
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
                <th>Danh mục sản phẩm</th>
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
                    Không tìm thấy danh mục phù hợp với bộ lọc hiện tại.
                  </td>
                </tr>
              ) : (
                filteredWarranties.map((item) => {
                  const isActive = item.status === 'active'
                  return (
                    <tr key={item.id}>
                      <td data-label="Danh mục sản phẩm">
                        <div className="warranty-cat-cell">
                          <img
                            src={item.image}
                            alt={item.name}
                            className="warranty-cat-thumb"
                          />
                          <div className="warranty-cat-info">
                            <span className="warranty-cat-name">{item.name}</span>
                            <span className="warranty-cat-count">
                              {item.productCount} sản phẩm trong danh mục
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
                          {isActive ? 'Áp dụng bảo hành' : 'Không bảo hành'}
                        </span>
                      </td>

                      <td data-label="Thời hạn" className="is-center">
                        {isActive ? (
                          <span className="warranty-duration-pill">{item.duration}</span>
                        ) : (
                          <span className="warranty-duration-empty">_</span>
                        )}
                      </td>

                      <td data-label="Điều kiện & Ghi chú" className="warranty-note-cell">
                        {item.note}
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
