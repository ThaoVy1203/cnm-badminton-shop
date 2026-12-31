import { useCallback, useEffect, useState } from 'react'
import {
  createAdminCouponApi,
  deleteAdminCouponApi,
  getAdminCouponsApi,
  updateAdminCouponApi,
  updateAdminCouponStatusApi,
} from '../../../api/adminApi'
import { formatPrice } from '../../../data/products'
import './CouponManagePage.css'

const STATUS_TABS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'active', label: 'Đang hoạt động' },
  { id: 'inactive', label: 'Đang tắt' },
  { id: 'expired', label: 'Hết hạn / hết lượt' },
]

const EMPTY_FORM = {
  code: '',
  discount_type: 'percent',
  discount_value: '10',
  min_order_amount: '0',
  usage_limit: '',
  starts_at: '',
  expires_at: '',
  is_active: true,
}

function toDatetimeLocal(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function formatDateLabel(isoString) {
  if (!isoString) return 'Không giới hạn'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function extractApiError(error, fallback) {
  const errors = error?.response?.data?.errors
  const first = errors ? Object.values(errors).flat()[0] : null
  return first || error?.response?.data?.message || fallback
}

function CouponManagePage({ registerOpenModal }) {
  const [coupons, setCoupons] = useState([])
  const [kpi, setKpi] = useState({
    total_coupons: 0,
    active_coupons: 0,
    expired_coupons: 0,
    total_used: 0,
  })
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [feedback, setFeedback] = useState('')
  const [busyId, setBusyId] = useState(null)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingCoupon, setEditingCoupon] = useState(null)
  const [formState, setFormState] = useState(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const loadCoupons = useCallback(async () => {
    try {
      const res = await getAdminCouponsApi({
        search: search.trim() || undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        discount_type: typeFilter !== 'all' ? typeFilter : undefined,
        per_page: 50,
      })
      setCoupons(res.items || [])
      setKpi(res.kpi || {})
      setErrorMessage('')
    } catch {
      setErrorMessage('Không thể tải danh sách mã giảm giá.')
    } finally {
      setIsLoading(false)
    }
  }, [search, statusFilter, typeFilter])

  useEffect(() => {
    let active = true
    getAdminCouponsApi({
      search: search.trim() || undefined,
      status: statusFilter !== 'all' ? statusFilter : undefined,
      discount_type: typeFilter !== 'all' ? typeFilter : undefined,
      per_page: 50,
    })
      .then((res) => {
        if (!active) return
        setCoupons(res.items || [])
        setKpi(res.kpi || {})
        setErrorMessage('')
      })
      .catch(() => {
        if (!active) return
        setErrorMessage('Không thể tải danh sách mã giảm giá.')
      })
      .finally(() => {
        if (!active) return
        setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [search, statusFilter, typeFilter])

  const openCreateModal = useCallback(() => {
    setEditingCoupon(null)
    setFormState(EMPTY_FORM)
    setFormError('')
    setIsModalOpen(true)
  }, [])

  useEffect(() => {
    registerOpenModal?.(openCreateModal)
    return () => registerOpenModal?.(null)
  }, [registerOpenModal, openCreateModal])

  const openEditModal = (coupon) => {
    setEditingCoupon(coupon)
    setFormState({
      code: coupon.code || '',
      discount_type: coupon.discount_type || 'percent',
      discount_value: String(coupon.discount_value ?? ''),
      min_order_amount: String(coupon.min_order_amount ?? 0),
      usage_limit: coupon.usage_limit != null ? String(coupon.usage_limit) : '',
      starts_at: toDatetimeLocal(coupon.starts_at),
      expires_at: toDatetimeLocal(coupon.expires_at),
      is_active: Boolean(coupon.is_active),
    })
    setFormError('')
    setIsModalOpen(true)
  }

  const closeModal = () => {
    if (isSubmitting) return
    setIsModalOpen(false)
    setEditingCoupon(null)
    setFormError('')
  }

  const handleFieldChange = (field) => (event) => {
    const value = field === 'is_active' ? event.target.checked : event.target.value
    setFormState((prev) => ({
      ...prev,
      [field]: field === 'code' ? value.toUpperCase() : value,
    }))
  }

  const handleSubmitForm = async (event) => {
    event.preventDefault()
    if (isSubmitting) return

    setFormError('')
    setIsSubmitting(true)
    try {
      const payload = {
        code: formState.code.trim().toUpperCase(),
        discount_type: formState.discount_type,
        discount_value: Number(formState.discount_value),
        min_order_amount: Number(formState.min_order_amount || 0),
        usage_limit: formState.usage_limit.trim() === '' ? null : Number(formState.usage_limit),
        starts_at: formState.starts_at || null,
        expires_at: formState.expires_at || null,
        is_active: formState.is_active,
      }

      const response = editingCoupon
        ? await updateAdminCouponApi(editingCoupon.id, payload)
        : await createAdminCouponApi(payload)

      setFeedback(response.message || 'Đã lưu mã giảm giá.')
      setIsModalOpen(false)
      setEditingCoupon(null)
      await loadCoupons()
    } catch (error) {
      setFormError(extractApiError(error, 'Không thể lưu mã giảm giá.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleToggleStatus = async (coupon) => {
    if (busyId !== null) return
    setBusyId(coupon.id)
    setFeedback('')
    try {
      const response = await updateAdminCouponStatusApi(coupon.id, !coupon.is_active)
      setFeedback(response.message || 'Đã cập nhật trạng thái mã giảm giá.')
      await loadCoupons()
    } catch (error) {
      setErrorMessage(extractApiError(error, 'Không thể cập nhật trạng thái mã giảm giá.'))
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async (coupon) => {
    if (busyId !== null) return
    if (!window.confirm(`Xác nhận xóa mã giảm giá "${coupon.code}"?`)) {
      return
    }
    setBusyId(coupon.id)
    setFeedback('')
    try {
      const response = await deleteAdminCouponApi(coupon.id)
      setFeedback(response.message || 'Đã xóa mã giảm giá.')
      await loadCoupons()
    } catch (error) {
      setErrorMessage(extractApiError(error, 'Không thể xóa mã giảm giá.'))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="coupon-manage-page">
      {/* KPI Cards */}
      <section className="kpi-grid" aria-label="Thống kê mã giảm giá">
        <article className="kpi-card">
          <div className="kpi-card__head">
            <span className="kpi-card__label">Tổng mã giảm giá</span>
            <span className="kpi-card__icon-box" aria-hidden="true">
              <span className="material-symbols-outlined">confirmation_number</span>
            </span>
          </div>
          <span className="kpi-card__value tabular-nums">{kpi.total_coupons ?? 0}</span>
          <span className="kpi-card__trend">Toàn hệ thống</span>
        </article>

        <article className="kpi-card">
          <div className="kpi-card__head">
            <span className="kpi-card__label">Đang hoạt động</span>
            <span className="kpi-card__icon-box" aria-hidden="true">
              <span className="material-symbols-outlined">check_circle</span>
            </span>
          </div>
          <span className="kpi-card__value kpi-card__value--primary tabular-nums">
            {kpi.active_coupons ?? 0}
          </span>
          <span className="kpi-card__trend">Khách có thể áp dụng</span>
        </article>

        <article className="kpi-card">
          <div className="kpi-card__head">
            <span className="kpi-card__label">Tổng lượt sử dụng</span>
            <span className="kpi-card__icon-box" aria-hidden="true">
              <span className="material-symbols-outlined">redeem</span>
            </span>
          </div>
          <span className="kpi-card__value tabular-nums">{kpi.total_used ?? 0}</span>
          <span className="kpi-card__trend">Đơn đã áp mã</span>
        </article>

        <article className="kpi-card">
          <div className="kpi-card__head">
            <span className="kpi-card__label">Đã hết hạn</span>
            <span className="kpi-card__icon-box" aria-hidden="true">
              <span className="material-symbols-outlined">event_busy</span>
            </span>
          </div>
          <span className="kpi-card__value tabular-nums">{kpi.expired_coupons ?? 0}</span>
          <span className="kpi-card__trend">Quá hạn hiệu lực</span>
        </article>
      </section>

      {feedback && (
        <div className="coupon-feedback" role="status">
          <span>{feedback}</span>
          <button type="button" className="coupon-feedback__close" onClick={() => setFeedback('')}>
            ×
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="coupon-error" role="alert">
          {errorMessage}
        </div>
      )}

      {/* Filter Bar */}
      <section className="coupon-toolbar" aria-label="Bộ lọc mã giảm giá">
        <div className="coupon-tabs" role="tablist">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab.id}
              className={`coupon-tab-btn ${statusFilter === tab.id ? 'is-active' : ''}`}
              onClick={() => setStatusFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="coupon-toolbar__right">
          <select
            aria-label="Lọc theo loại giảm"
            className="coupon-select"
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
          >
            <option value="all">Tất cả loại giảm</option>
            <option value="percent">Giảm theo %</option>
            <option value="fixed">Giảm tiền cố định</option>
          </select>

          <label className="coupon-search">
            <span className="material-symbols-outlined" aria-hidden="true">
              search
            </span>
            <input
              type="search"
              placeholder="Tìm mã (VD: GOOD10)..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
        </div>
      </section>

      {/* Coupons Table */}
      <section className="dashboard-card">
        {isLoading ? (
          <p className="dashboard-empty">Đang tải danh sách mã giảm giá...</p>
        ) : coupons.length === 0 ? (
          <div className="coupon-empty">
            <p className="coupon-empty__title">Chưa có mã giảm giá nào phù hợp.</p>
            <button type="button" className="admin-add-btn" onClick={openCreateModal}>
              <span className="material-symbols-outlined" aria-hidden="true">
                add
              </span>
              <span>Tạo mã giảm giá đầu tiên</span>
            </button>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table coupon-table">
              <thead>
                <tr>
                  <th scope="col">Mã ưu đãi</th>
                  <th scope="col">Mức giảm</th>
                  <th scope="col">Đơn tối thiểu</th>
                  <th scope="col">Lượt dùng</th>
                  <th scope="col">Hiệu lực</th>
                  <th scope="col">Trạng thái</th>
                  <th scope="col">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {coupons.map((coupon) => {
                  const statusLabel =
                    coupon.effective_status === 'active'
                      ? 'Đang hoạt động'
                      : coupon.effective_status === 'expired'
                        ? 'Hết hạn / hết lượt'
                        : 'Đang tắt'

                  const statusClass =
                    coupon.effective_status === 'active'
                      ? 'coupon-pill--active'
                      : coupon.effective_status === 'expired'
                        ? 'coupon-pill--expired'
                        : 'coupon-pill--inactive'

                  return (
                    <tr key={coupon.id}>
                      <th scope="row" className="admin-table__code">
                        <span className="coupon-code-badge">{coupon.code}</span>
                      </th>
                      <td className="coupon-discount-cell tabular-nums">
                        {coupon.discount_type === 'percent'
                          ? `Giảm ${coupon.discount_value}%`
                          : `Giảm ${formatPrice(coupon.discount_value)}`}
                      </td>
                      <td className="tabular-nums">
                        {coupon.min_order_amount > 0
                          ? formatPrice(coupon.min_order_amount)
                          : 'Không yêu cầu'}
                      </td>
                      <td className="tabular-nums">
                        {coupon.used_count} / {coupon.usage_limit ?? '∞'}
                      </td>
                      <td className="coupon-dates-cell">
                        {coupon.starts_at || coupon.expires_at
                          ? `${formatDateLabel(coupon.starts_at)} → ${formatDateLabel(coupon.expires_at)}`
                          : 'Vô thời hạn'}
                      </td>
                      <td>
                        <button
                          type="button"
                          disabled={busyId === coupon.id}
                          className={`coupon-pill ${statusClass}`}
                          onClick={() => handleToggleStatus(coupon)}
                          title="Nhấn để bật / tắt mã giảm giá"
                        >
                          {statusLabel}
                        </button>
                      </td>
                      <td>
                        <div className="coupon-actions">
                          <button
                            type="button"
                            className="coupon-icon-btn"
                            title="Chỉnh sửa"
                            aria-label={`Chỉnh sửa mã ${coupon.code}`}
                            onClick={() => openEditModal(coupon)}
                          >
                            <span className="material-symbols-outlined" aria-hidden="true">
                              edit
                            </span>
                          </button>
                          <button
                            type="button"
                            className="coupon-icon-btn coupon-icon-btn--danger"
                            title="Xóa mã"
                            aria-label={`Xóa mã ${coupon.code}`}
                            disabled={busyId === coupon.id}
                            onClick={() => handleDelete(coupon)}
                          >
                            <span className="material-symbols-outlined" aria-hidden="true">
                              delete
                            </span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div
          className="coupon-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="coupon-modal-title"
          onClick={closeModal}
        >
          <div className="coupon-modal" onClick={(event) => event.stopPropagation()}>
            <div className="coupon-modal__head">
              <h2 id="coupon-modal-title" className="coupon-modal__title">
                {editingCoupon ? `Chỉnh sửa mã ${editingCoupon.code}` : 'Thêm mã giảm giá mới'}
              </h2>
              <button
                type="button"
                className="coupon-modal__close"
                aria-label="Đóng"
                onClick={closeModal}
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <form className="coupon-form" onSubmit={handleSubmitForm}>
              {formError && (
                <div className="coupon-error" role="alert">
                  {formError}
                </div>
              )}

              <div className="coupon-form__grid">
                <label className="coupon-field">
                  <span>Mã ưu đãi *</span>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={30}
                    placeholder="VD: GOOD20, TET2026"
                    value={formState.code}
                    onChange={handleFieldChange('code')}
                  />
                </label>

                <label className="coupon-field">
                  <span>Loại giảm giá *</span>
                  <select
                    value={formState.discount_type}
                    onChange={handleFieldChange('discount_type')}
                  >
                    <option value="percent">Giảm theo phần trăm (%)</option>
                    <option value="fixed">Giảm số tiền cố định (VNĐ)</option>
                  </select>
                </label>

                <label className="coupon-field">
                  <span>
                    Mức giảm ({formState.discount_type === 'percent' ? '%' : 'VNĐ'}) *
                  </span>
                  <input
                    type="number"
                    required
                    min={1}
                    max={formState.discount_type === 'percent' ? 100 : undefined}
                    value={formState.discount_value}
                    onChange={handleFieldChange('discount_value')}
                  />
                </label>

                <label className="coupon-field">
                  <span>Đơn hàng tối thiểu (VNĐ)</span>
                  <input
                    type="number"
                    min={0}
                    step={10000}
                    value={formState.min_order_amount}
                    onChange={handleFieldChange('min_order_amount')}
                  />
                </label>

                <label className="coupon-field">
                  <span>Giới hạn số lượt dùng (để trống = không giới hạn)</span>
                  <input
                    type="number"
                    min={1}
                    placeholder="VD: 100"
                    value={formState.usage_limit}
                    onChange={handleFieldChange('usage_limit')}
                  />
                </label>

                <label className="coupon-field coupon-field--checkbox">
                  <input
                    type="checkbox"
                    checked={formState.is_active}
                    onChange={handleFieldChange('is_active')}
                  />
                  <span>Kích hoạt mã ngay sau khi lưu</span>
                </label>

                <label className="coupon-field">
                  <span>Bắt đầu áp dụng (tùy chọn)</span>
                  <input
                    type="datetime-local"
                    value={formState.starts_at}
                    onChange={handleFieldChange('starts_at')}
                  />
                </label>

                <label className="coupon-field">
                  <span>Kết thúc áp dụng (tùy chọn)</span>
                  <input
                    type="datetime-local"
                    value={formState.expires_at}
                    onChange={handleFieldChange('expires_at')}
                  />
                </label>
              </div>

              <div className="coupon-modal__actions">
                <button type="button" className="cat-back-btn" onClick={closeModal}>
                  Hủy
                </button>
                <button type="submit" className="admin-add-btn" disabled={isSubmitting}>
                  {isSubmitting
                    ? 'Đang lưu...'
                    : editingCoupon
                      ? 'Lưu thay đổi'
                      : 'Tạo mã giảm giá'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default CouponManagePage
