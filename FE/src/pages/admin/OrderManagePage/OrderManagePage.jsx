import { useCallback, useEffect, useState } from 'react'
import {
  getAdminOrdersApi,
  updateAdminOrderApi,
  updateAdminOrderShippingApi,
  updateAdminOrderStatusApi,
} from '../../../api/adminApi'
import { resolveAssetUrl } from '../../../api/axios'
import { formatDateOnlyVN, formatDateTimeVN } from '../../../api/customerApi'
import { formatPrice } from '../../../data/products'
import './OrderManagePage.css'

const STATUS_KEY_TO_LABEL = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  shipping: 'Đang giao',
  completed: 'Hoàn thành',
  cancelled: 'Đã huỷ',
}

const STATUS_LABEL_TO_KEY = {
  'Chờ xác nhận': 'pending',
  'Đã xác nhận': 'confirmed',
  'Đang giao': 'shipping',
  'Hoàn thành': 'completed',
  'Đã giao': 'completed',
  'Đã huỷ': 'cancelled',
}

const PAYMENT_STATUS_LABELS = {
  pending: 'Chờ thu hộ',
  succeeded: 'Đã thanh toán',
  failed: 'Thanh toán lỗi',
  cancelled: 'Đã hủy',
  refunded: 'Đã hoàn tiền',
}

const ORDER_FILTERS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'pending', label: 'Chờ xác nhận' },
  { key: 'confirmed', label: 'Đã xác nhận' },
  { key: 'shipping', label: 'Đang giao' },
  { key: 'completed', label: 'Hoàn thành' },
  { key: 'cancelled', label: 'Đã huỷ' },
]

const ADMIN_CANCEL_REASON_PRESETS = [
  'Hết hàng trong kho',
  'Không liên hệ được khách hàng',
  'Khách hàng yêu cầu hủy đơn',
  'Thông tin địa chỉ giao hàng chưa hợp lệ',
]

function getNameInitials(name) {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'KH'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[parts.length - 2][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function mapAdminOrder(order) {
  const firstItem = order.items?.[0]
  const totalQty = (order.items || []).reduce((sum, item) => sum + (item.quantity || 1), 0)
  const paymentMethod = order.payment?.method === 'stripe' ? 'Stripe' : 'COD'
  const paymentStatus = PAYMENT_STATUS_LABELS[order.payment?.status] || 'Chờ thu hộ'
  const statusKey = order.status || 'pending'

  return {
    id: order.id,
    code: order.code || `GM-${String(order.id).padStart(4, '0')}`,
    createdAt: formatDateTimeVN(order.placed_at) || '—',
    customer: order.recipient_name || order.user?.name || 'Khách hàng',
    initials: getNameInitials(order.recipient_name || order.user?.name),
    email: order.recipient_email || order.user?.email || '',
    phone: order.recipient_phone || '',
    address: order.shipping_address || '',
    product: order.primary_product_summary || firstItem?.product_name || '—',
    spec: firstItem
      ? `${firstItem.variant_summary || 'Tiêu chuẩn'} · SL: ${totalQty}`
      : `SL: ${totalQty}`,
    image:
      resolveAssetUrl(order.primary_image || firstItem?.product_image) ||
      '/images/Categories/racket.jpeg',
    items: (order.items || []).map((item) => ({
      id: item.id,
      name: item.product_name,
      variant: item.variant_summary || 'Tiêu chuẩn',
      quantity: Number(item.quantity ?? 1),
      unitPrice: Number(item.unit_price ?? 0),
      lineTotal: Number(item.line_total ?? 0),
      image: resolveAssetUrl(item.product_image) || '/images/Categories/racket.jpeg',
    })),
    productPrice: formatPrice(order.subtotal ?? 0),
    stringingFee: order.discount_amount > 0 ? `-${formatPrice(order.discount_amount)}` : '0₫',
    shippingFee: formatPrice(order.shipping_fee ?? 0),
    total: formatPrice(order.total_amount ?? 0),
    channel: paymentMethod,
    paymentStatus,
    status: statusKey,
    statusLabel: STATUS_KEY_TO_LABEL[statusKey] || 'Chờ xác nhận',
    carrier: order.carrier || 'Giao Hàng Nhanh (GHN)',
    trackingCode: order.tracking_code || '',
    estimatedDateRaw: order.estimated_delivery_date || '',
    estimatedDate: formatDateOnlyVN(order.estimated_delivery_date) || 'Chưa cập nhật',
    customerNote: order.customer_note || '',
    cancelReason: order.cancel_reason || '',
    cancelledAt: formatDateTimeVN(order.cancelled_at) || '',
    note: order.admin_note || order.customer_note || '',
  }
}

function parseOrderSubPath(adminSubPath) {
  if (!adminSubPath) return null
  const parts = adminSubPath.split('/').filter(Boolean)
  if (!parts[0]) return null
  if (parts[1] === 'edit') return { mode: 'edit', code: parts[0] }
  return { mode: 'detail', code: parts[0] }
}

function buildEditForm(order) {
  return {
    product: order.product,
    productPrice: order.productPrice,
    shippingFee: order.shippingFee,
    total: order.total,
    customer: order.customer,
    phone: order.phone,
    email: order.email,
    address: order.address,
    statusLabel: order.statusLabel,
    channel: order.channel,
    paymentStatus: order.paymentStatus,
    carrier: order.carrier,
    trackingCode: order.trackingCode,
    estimatedDate: order.estimatedDateRaw || '',
    cancelReason: order.cancelReason || '',
    note: order.note,
  }
}

export default function OrderManagePage({
  adminSubPath = '',
  onNavigateSubPath,
  registerBackFromSubView,
  onViewCustomerProfile,
}) {
  const [orders, setOrders] = useState([])
  const [counts, setCounts] = useState({ all: 0, pending: 0, confirmed: 0, shipping: 0, completed: 0, cancelled: 0 })
  const [paginationMeta, setPaginationMeta] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [currentPage, setCurrentPage] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [orderStatusFilter, setOrderStatusFilter] = useState('all')
  const [orderSearchQuery, setOrderSearchQuery] = useState('')
  const [toastMessage, setToastMessage] = useState('')

  const [detailDrafts, setDetailDrafts] = useState({})
  const [editForm, setEditForm] = useState(null)

  const showToast = (msg) => {
    setToastMessage(msg)
    window.setTimeout(() => setToastMessage(''), 2800)
  }

  const fetchOrders = useCallback(
    async (page = currentPage) => {
      const { items, meta, counts: apiCounts } = await getAdminOrdersApi({
        page,
        per_page: 12,
        status: orderStatusFilter !== 'all' ? orderStatusFilter : undefined,
        search: orderSearchQuery.trim() || undefined,
      })
      setOrders(items.map(mapAdminOrder))
      if (meta) setPaginationMeta(meta)
      if (apiCounts) setCounts(apiCounts)
    },
    [currentPage, orderStatusFilter, orderSearchQuery],
  )

  useEffect(() => {
    let isMounted = true
    getAdminOrdersApi({
      page: currentPage,
      per_page: 12,
      status: orderStatusFilter !== 'all' ? orderStatusFilter : undefined,
      search: orderSearchQuery.trim() || undefined,
    })
      .then(({ items, meta, counts: apiCounts }) => {
        if (!isMounted) return
        setOrders(items.map(mapAdminOrder))
        if (meta) setPaginationMeta(meta)
        if (apiCounts) setCounts(apiCounts)
      })
      .catch(() => {
        if (!isMounted) return
        setOrders([])
      })
      .finally(() => {
        if (!isMounted) return
        setIsLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [currentPage, orderStatusFilter, orderSearchQuery])

  const parsedSubView = parseOrderSubPath(adminSubPath)
  const activeOrder = parsedSubView
    ? orders.find((item) => item.code === parsedSubView.code) || null
    : null

  const currentEditForm =
    editForm ?? (parsedSubView?.mode === 'edit' && activeOrder ? buildEditForm(activeOrder) : null)

  const navigateSubView = (nextSubPath) => {
    onNavigateSubPath?.(nextSubPath)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  const openDetailView = (order) => {
    setEditForm(null)
    navigateSubView(order.code)
  }

  const openEditView = (order) => {
    setEditForm(buildEditForm(order))
    navigateSubView(`${order.code}/edit`)
  }

  const closeSubView = () => {
    setEditForm(null)
    navigateSubView('')
  }

  useEffect(() => {
    registerBackFromSubView?.(closeSubView)
    return () => registerBackFromSubView?.(null)
  })

  const handleSaveStatus = async (orderCode, nextStatusKey, message, cancelReason = '') => {
    const cleanCancelReason = cancelReason.trim()
    if (nextStatusKey === 'cancelled' && !cleanCancelReason) {
      showToast('Vui lòng nhập lý do hủy đơn hàng.')
      return false
    }

    try {
      const res = await updateAdminOrderStatusApi(orderCode, {
        status: nextStatusKey,
        cancelReason: nextStatusKey === 'cancelled' ? cleanCancelReason : undefined,
      })
      await fetchOrders(currentPage)
      showToast(res.message || message)
      return true
    } catch (error) {
      const validationErrors = error.response?.data?.errors
      const firstError = validationErrors ? Object.values(validationErrors).flat()[0] : null
      showToast(firstError || error.response?.data?.message || 'Không thể cập nhật trạng thái.')
      return false
    }
  }

  const handleSaveShipping = async (orderCode, payload, message) => {
    try {
      const res = await updateAdminOrderShippingApi(orderCode, payload)
      await fetchOrders(currentPage)
      showToast(res.message || message)
    } catch (error) {
      showToast(error.response?.data?.message || 'Không thể cập nhật vận đơn.')
    }
  }

  const handleSaveDetails = async (orderCode, payload, message) => {
    try {
      const res = await updateAdminOrderApi(orderCode, payload)
      await fetchOrders(currentPage)
      showToast(res.message || message)
    } catch (error) {
      const validationErrors = error.response?.data?.errors
      const firstError = validationErrors ? Object.values(validationErrors).flat()[0] : null
      showToast(firstError || error.response?.data?.message || 'Không thể cập nhật đơn hàng.')
    }
  }

  if (parsedSubView?.mode === 'detail' && activeOrder) {
    const draft = detailDrafts[activeOrder.code] || {}
    const draftStatusLabel = draft.statusLabel ?? activeOrder.statusLabel
    const draftStatusKey = STATUS_LABEL_TO_KEY[draftStatusLabel] || activeOrder.status
    const draftCancelReason = draft.cancelReason ?? activeOrder.cancelReason
    const draftTrackingCode = draft.trackingCode ?? activeOrder.trackingCode
    const draftNote = draft.note ?? activeOrder.note

    const timelineStep =
      activeOrder.status === 'completed'
        ? 4
        : activeOrder.status === 'shipping'
          ? 3
          : activeOrder.status === 'confirmed'
            ? 2
            : 1

    return (
      <div className="order-subpage">
        {activeOrder.status === 'cancelled' && (
          <section
            className="order-cancel-banner"
            role="status"
            aria-label="Thông tin hủy đơn hàng"
          >
            <span className="material-symbols-outlined order-cancel-banner__icon" aria-hidden="true">
              cancel
            </span>
            <div className="order-cancel-banner__body">
              <div className="order-cancel-banner__head">
                <h2 className="order-cancel-banner__title">ĐƠN HÀNG ĐÃ BỊ HỦY</h2>
                {activeOrder.cancelledAt && (
                  <span className="order-cancel-banner__time">{activeOrder.cancelledAt}</span>
                )}
              </div>
              <p className="order-cancel-banner__reason">
                <strong>Lý do hủy:</strong>{' '}
                {activeOrder.cancelReason || 'Không có lý do cụ thể.'}
              </p>
            </div>
          </section>
        )}

        <div className="order-subpage-grid-2">
          {/* Card 1: Thông tin đơn hàng (hiển thị đầy đủ items[]) */}
          <section className="order-card" aria-labelledby="od-info-title">
            <div className="order-card-head">
              <span className="order-card-icon" aria-hidden="true">
                <span className="material-symbols-outlined">shopping_cart</span>
              </span>
              <div>
                <h2 id="od-info-title" className="order-card-title">
                  THÔNG TIN ĐƠN HÀNG
                </h2>
                <p className="order-card-subtitle">
                  Danh sách sản phẩm ({activeOrder.items.length}) và chi tiết thanh toán
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '12px' }}>
              {activeOrder.items.map((item, index) => (
                <div key={item.id || `${activeOrder.code}-item-${index}`} className="order-prod-summary">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="order-prod-thumb"
                  />
                  <div className="order-prod-meta">
                    <p className="order-prod-name">{item.name}</p>
                    <p className="order-prod-spec">
                      {item.variant} · SL: {item.quantity} × {formatPrice(item.unitPrice)}
                    </p>
                    <p className="order-prod-channel">
                      Thành tiền: <strong>{formatPrice(item.lineTotal)}</strong>
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="order-breakdown">
              <div className="order-breakdown-row">
                <span>Tạm tính</span>
                <strong>{activeOrder.productPrice}</strong>
              </div>
              <div className="order-breakdown-row">
                <span>Giảm giá</span>
                <strong>{activeOrder.stringingFee}</strong>
              </div>
              <div className="order-breakdown-row">
                <span>Phí vận chuyển</span>
                <strong>{activeOrder.shippingFee}</strong>
              </div>
              <div className="order-breakdown-row is-total">
                <span>Tổng thanh toán</span>
                <strong className="is-primary">{activeOrder.total}</strong>
              </div>
              <div className="order-breakdown-row is-payment-state">
                <span className="is-primary">Trạng thái thanh toán</span>
                <span className="is-primary">
                  {activeOrder.paymentStatus} ({activeOrder.channel})
                </span>
              </div>
            </div>
          </section>

          {/* Card 2: Khách hàng */}
          <section className="order-card order-card--spaced" aria-labelledby="od-cust-title">
            <div>
              <div className="order-card-head">
                <span className="order-card-icon" aria-hidden="true">
                  <span className="material-symbols-outlined">person</span>
                </span>
                <div>
                  <h2 id="od-cust-title" className="order-card-title">
                    KHÁCH HÀNG
                  </h2>
                  <p className="order-card-subtitle">Thông tin người đặt hàng</p>
                </div>
              </div>

              <div className="order-cust-profile">
                <span className="order-cust-avatar" aria-hidden="true">
                  {activeOrder.initials}
                </span>
                <div>
                  <p className="order-cust-name">{activeOrder.customer}</p>
                  <p className="order-cust-role">Khách hàng</p>
                </div>
              </div>

              <div className="order-cust-contacts">
                <p className="order-cust-contact-row">
                  <span className="material-symbols-outlined" aria-hidden="true">
                    mail
                  </span>
                  <span>{activeOrder.email}</span>
                </p>
                <p className="order-cust-contact-row">
                  <span className="material-symbols-outlined" aria-hidden="true">
                    call
                  </span>
                  <span>{activeOrder.phone}</span>
                </p>
                <p className="order-cust-contact-row">
                  <span className="material-symbols-outlined" aria-hidden="true">
                    location_on
                  </span>
                  <span>{activeOrder.address}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onViewCustomerProfile?.()}
              className="order-outline-action-btn"
            >
              <span>Xem hồ sơ khách hàng</span>
              <span className="material-symbols-outlined" aria-hidden="true">
                arrow_forward
              </span>
            </button>
          </section>

          {/* Card 3: Trạng thái đơn hàng */}
          <section className="order-card" aria-labelledby="od-status-title">
            <div className="order-card-head">
              <span className="order-card-icon" aria-hidden="true">
                <span className="material-symbols-outlined">sync</span>
              </span>
              <div>
                <h2 id="od-status-title" className="order-card-title">
                  TRẠNG THÁI ĐƠN HÀNG
                </h2>
                <p className="order-card-subtitle">
                  Cập nhật tiến trình xử lý vận đơn
                </p>
              </div>
            </div>

            <ol className="order-timeline">
              <li className={`order-timeline-item ${timelineStep >= 1 ? 'is-done' : ''}`}>
                <span className="order-timeline-dot" aria-hidden="true" />
                <div>
                  <p className="order-timeline-title">Đã đặt hàng</p>
                  <p className="order-timeline-time">{activeOrder.createdAt}</p>
                </div>
              </li>
              <li className={`order-timeline-item ${timelineStep >= 2 ? 'is-done' : ''}`}>
                <span className="order-timeline-dot" aria-hidden="true" />
                <div>
                  <p className="order-timeline-title">Đã xác nhận &amp; đóng gói</p>
                  <p className="order-timeline-time">
                    {timelineStep >= 2 ? 'Đã hoàn tất kiểm tra' : 'Chờ xử lý'}
                  </p>
                </div>
              </li>
              <li
                className={`order-timeline-item ${
                  timelineStep === 3 ? 'is-current' : timelineStep > 3 ? 'is-done' : ''
                }`}
              >
                <span className="order-timeline-dot" aria-hidden="true" />
                <div>
                  <p className="order-timeline-title">
                    {activeOrder.status === 'cancelled' ? 'Đã huỷ' : 'Đang giao'}
                  </p>
                  <p className="order-timeline-time">
                    {timelineStep >= 3 ? activeOrder.carrier : 'Chờ cập nhật'}
                  </p>
                </div>
              </li>
              <li className={`order-timeline-item ${timelineStep >= 4 ? 'is-done' : ''}`}>
                <span className="order-timeline-dot" aria-hidden="true" />
                <div>
                  <p className="order-timeline-title">Đã giao hàng</p>
                  <p className="order-timeline-time">
                    {timelineStep >= 4 ? 'Giao thành công' : 'Chờ cập nhật'}
                  </p>
                </div>
              </li>
            </ol>

            <div className="order-inline-save-block">
              <label className="order-field">
                <span className="order-field-label">CẬP NHẬT TRẠNG THÁI</span>
                <select
                  value={draftStatusLabel}
                  disabled={activeOrder.status === 'cancelled'}
                  onChange={(event) =>
                    setDetailDrafts((prev) => ({
                      ...prev,
                      [activeOrder.code]: {
                        ...draft,
                        statusLabel: event.target.value,
                      },
                    }))
                  }
                  className="order-field-control"
                >
                  <option value="Chờ xác nhận">Chờ xác nhận</option>
                  <option value="Đã xác nhận">Đã xác nhận</option>
                  <option value="Đang giao">Đang giao</option>
                  <option value="Hoàn thành">Hoàn thành</option>
                  <option value="Đã huỷ">Đã huỷ</option>
                </select>
              </label>

              {draftStatusKey === 'cancelled' && (
                <div className="order-cancel-reason-box">
                  <label className="order-field">
                    <span className="order-field-label">
                      LÝ DO HỦY ĐƠN *
                    </span>
                    <textarea
                      rows={2}
                      value={draftCancelReason}
                      placeholder="Nhập lý do hủy đơn (VD: Hết hàng trong kho, khách yêu cầu hủy...)"
                      onChange={(event) =>
                        setDetailDrafts((prev) => ({
                          ...prev,
                          [activeOrder.code]: {
                            ...draft,
                            cancelReason: event.target.value,
                          },
                        }))
                      }
                      className="order-field-control order-cancel-reason-input"
                    />
                  </label>
                  <div className="order-cancel-presets" role="group" aria-label="Gợi ý lý do hủy">
                    {ADMIN_CANCEL_REASON_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        className="order-cancel-preset-chip"
                        onClick={() =>
                          setDetailDrafts((prev) => ({
                            ...prev,
                            [activeOrder.code]: {
                              ...draft,
                              cancelReason: preset,
                            },
                          }))
                        }
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="order-card-save-row">
                <button
                  type="button"
                  onClick={() =>
                    handleSaveStatus(
                      activeOrder.code,
                      draftStatusKey,
                      draftStatusKey === 'cancelled'
                        ? 'Đã hủy đơn hàng và lưu lý do hủy'
                        : 'Đã lưu trạng thái đơn hàng',
                      draftCancelReason,
                    )
                  }
                  className={`order-save-btn ${draftStatusKey === 'cancelled' ? 'is-danger' : ''}`}
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    {draftStatusKey === 'cancelled' ? 'cancel' : 'check'}
                  </span>
                  <span>
                    {draftStatusKey === 'cancelled'
                      ? activeOrder.status === 'cancelled'
                        ? 'Cập nhật lý do hủy'
                        : 'Xác nhận hủy đơn'
                      : 'Lưu trạng thái'}
                  </span>
                </button>
              </div>
            </div>
          </section>

          {/* Card 4: Vận chuyển */}
          <section className="order-card order-card--spaced" aria-labelledby="od-ship-title">
            <div>
              <div className="order-card-head">
                <span className="order-card-icon" aria-hidden="true">
                  <span className="material-symbols-outlined">local_shipping</span>
                </span>
                <div>
                  <h2 id="od-ship-title" className="order-card-title">
                    VẬN CHUYỂN
                  </h2>
                  <p className="order-card-subtitle">
                    Thông tin giao hàng và mã vận đơn
                  </p>
                </div>
              </div>

              <div className="order-cust-contacts">
                <p className="order-cust-contact-row">
                  <span className="material-symbols-outlined" aria-hidden="true">
                    location_on
                  </span>
                  <span>{activeOrder.address}</span>
                </p>
                <p className="order-cust-contact-row">
                  <span className="material-symbols-outlined" aria-hidden="true">
                    local_shipping
                  </span>
                  <span>
                    Đơn vị: <strong>{activeOrder.carrier}</strong>
                  </span>
                </p>
                <p className="order-cust-contact-row">
                  <span className="material-symbols-outlined" aria-hidden="true">
                    qr_code_2
                  </span>
                  <span>
                    Mã vận đơn:{' '}
                    <span className="order-mono-inline">
                      {activeOrder.trackingCode || 'Chưa cập nhật'}
                    </span>
                  </span>
                </p>
                <p className="order-cust-contact-row">
                  <span className="material-symbols-outlined" aria-hidden="true">
                    calendar_today
                  </span>
                  <span>
                    Dự kiến giao: <strong>{activeOrder.estimatedDate}</strong>
                  </span>
                </p>
              </div>
            </div>

            <div className="order-inline-save-block">
              <label className="order-field">
                <span className="order-field-label">CẬP NHẬT MÃ VẬN ĐƠN</span>
                <input
                  type="text"
                  placeholder="VD: GHN-884129"
                  value={draftTrackingCode}
                  onChange={(event) =>
                    setDetailDrafts((prev) => ({
                      ...prev,
                      [activeOrder.code]: {
                        ...draft,
                        trackingCode: event.target.value,
                      },
                    }))
                  }
                  className="order-field-control is-mono"
                />
              </label>

              <div className="order-card-save-row">
                <button
                  type="button"
                  onClick={() =>
                    handleSaveShipping(
                      activeOrder.code,
                      { tracking_code: draftTrackingCode.trim() },
                      'Đã lưu mã vận đơn',
                    )
                  }
                  className="order-save-btn"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    check
                  </span>
                  <span>Lưu vận đơn</span>
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Card 5: Ghi chú đơn hàng */}
        <section className="order-card" aria-labelledby="od-note-title">
          <div className="order-card-head">
            <span className="order-card-icon" aria-hidden="true">
              <span className="material-symbols-outlined">description</span>
            </span>
            <div>
              <h2 id="od-note-title" className="order-card-title">
                GHI CHÚ ĐƠN HÀNG
              </h2>
              <p className="order-card-subtitle">
                Ghi chú kỹ thuật &amp; nội bộ từ admin
              </p>
            </div>
          </div>

          <textarea
            rows={3}
            value={draftNote}
            onChange={(event) =>
              setDetailDrafts((prev) => ({
                ...prev,
                [activeOrder.code]: {
                  ...draft,
                  note: event.target.value,
                },
              }))
            }
            aria-label="Ghi chú đơn hàng"
            className="order-note-textarea"
          />

          <div className="order-card-save-row">
            <button
              type="button"
              onClick={() =>
                handleSaveDetails(
                  activeOrder.code,
                  {
                    recipient_name: activeOrder.customer,
                    recipient_phone: activeOrder.phone,
                    recipient_email: activeOrder.email,
                    shipping_address: activeOrder.address,
                    admin_note: draftNote,
                  },
                  'Đã lưu ghi chú đơn hàng',
                )
              }
              className="order-save-btn"
            >
              Lưu ghi chú
            </button>
          </div>
        </section>

        <div className="order-subpage-footer">
          <a
            href={`#/admin/orders/${activeOrder.code}/edit`}
            onClick={(event) => {
              event.preventDefault()
              openEditView(activeOrder)
            }}
            className="order-edit-link-btn"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              edit
            </span>
            <span>Chỉnh sửa đơn hàng</span>
          </a>
        </div>

        {toastMessage && (
          <div role="status" aria-live="polite" className="order-toast">
            {toastMessage}
          </div>
        )}
      </div>
    )
  }

  if (parsedSubView?.mode === 'edit' && activeOrder && currentEditForm) {
    const saveAllEdit = async (event) => {
      event.preventDefault()
      try {
        await updateAdminOrderApi(activeOrder.code, {
          recipient_name: currentEditForm.customer,
          recipient_phone: currentEditForm.phone,
          recipient_email: currentEditForm.email,
          shipping_address: currentEditForm.address,
          carrier: currentEditForm.carrier,
          tracking_code: currentEditForm.trackingCode,
          estimated_delivery_date: currentEditForm.estimatedDate || null,
          admin_note: currentEditForm.note,
        })

        const targetStatus = STATUS_LABEL_TO_KEY[currentEditForm.statusLabel] || activeOrder.status
        const cleanCancelReason = (currentEditForm.cancelReason || '').trim()
        if (targetStatus === 'cancelled' && !cleanCancelReason) {
          showToast('Vui lòng nhập lý do hủy đơn hàng.')
          return
        }

        if (
          targetStatus !== activeOrder.status ||
          (targetStatus === 'cancelled' && cleanCancelReason !== activeOrder.cancelReason)
        ) {
          await updateAdminOrderStatusApi(activeOrder.code, {
            status: targetStatus,
            cancelReason: targetStatus === 'cancelled' ? cleanCancelReason : undefined,
          })
        }

        await fetchOrders(currentPage)
        showToast('Đã lưu thay đổi đơn hàng')
        openDetailView(activeOrder)
      } catch (error) {
        const validationErrors = error.response?.data?.errors
        const firstError = validationErrors ? Object.values(validationErrors).flat()[0] : null
        showToast(firstError || error.response?.data?.message || 'Không thể lưu đơn hàng.')
      }
    }

    return (
      <div className="order-subpage">
        <form onSubmit={saveAllEdit} className="order-subpage">
          <div className="order-subpage-grid-2">
            {/* Card 1: Thông tin đơn hàng */}
            <section className="order-card" aria-labelledby="oe-info-title">
              <div className="order-card-head">
                <span className="order-card-icon" aria-hidden="true">
                  <span className="material-symbols-outlined">shopping_cart</span>
                </span>
                <div>
                  <h2 id="oe-info-title" className="order-card-title">
                    THÔNG TIN ĐƠN HÀNG
                  </h2>
                  <p className="order-card-subtitle">
                    Sản phẩm, số lượng và chi phí đơn hàng
                  </p>
                </div>
              </div>

              <div className="order-prod-edit-box">
                <img
                  src={activeOrder.image}
                  alt={currentEditForm.product}
                  className="order-prod-thumb"
                />
                <label className="order-field is-grow">
                  <span className="order-field-label">SẢN PHẨM CHÍNH</span>
                  <input
                    type="text"
                    readOnly
                    value={currentEditForm.product}
                    className="order-field-control is-white"
                  />
                </label>
              </div>

              <div className="order-edit-grid-2">
                <label className="order-field">
                  <span className="order-field-label">TẠM TÍNH</span>
                  <input
                    type="text"
                    readOnly
                    value={currentEditForm.productPrice}
                    className="order-field-control is-strong"
                  />
                </label>

                <label className="order-field">
                  <span className="order-field-label">PHÍ VẬN CHUYỂN</span>
                  <input
                    type="text"
                    readOnly
                    value={currentEditForm.shippingFee}
                    className="order-field-control is-strong"
                  />
                </label>
              </div>

              <div className="order-breakdown-row is-total">
                <span>Tổng thanh toán</span>
                <strong className="is-primary">{currentEditForm.total}</strong>
              </div>
            </section>

            {/* Card 2: Khách hàng */}
            <section className="order-card" aria-labelledby="oe-cust-title">
              <div className="order-card-head">
                <span className="order-card-icon" aria-hidden="true">
                  <span className="material-symbols-outlined">person</span>
                </span>
                <div>
                  <h2 id="oe-cust-title" className="order-card-title">
                    KHÁCH HÀNG
                  </h2>
                  <p className="order-card-subtitle">
                    Cập nhật thông tin người nhận hàng
                  </p>
                </div>
              </div>

              <div className="order-edit-grid-2">
                <label className="order-field">
                  <span className="order-field-label">HỌ VÀ TÊN</span>
                  <input
                    type="text"
                    required
                    value={currentEditForm.customer}
                    onChange={(event) =>
                      setEditForm({ ...currentEditForm, customer: event.target.value })
                    }
                    className="order-field-control"
                  />
                </label>

                <label className="order-field">
                  <span className="order-field-label">SỐ ĐIỆN THOẠI</span>
                  <input
                    type="text"
                    required
                    value={currentEditForm.phone}
                    onChange={(event) =>
                      setEditForm({ ...currentEditForm, phone: event.target.value })
                    }
                    className="order-field-control"
                  />
                </label>
              </div>

              <label className="order-field">
                <span className="order-field-label">EMAIL</span>
                <input
                  type="email"
                  required
                  value={currentEditForm.email}
                  onChange={(event) =>
                    setEditForm({ ...currentEditForm, email: event.target.value })
                  }
                  className="order-field-control"
                />
              </label>

              <label className="order-field">
                <span className="order-field-label">ĐỊA CHỈ NHẬN HÀNG</span>
                <input
                  type="text"
                  required
                  value={currentEditForm.address}
                  onChange={(event) =>
                    setEditForm({ ...currentEditForm, address: event.target.value })
                  }
                  className="order-field-control"
                />
              </label>

              <div className="order-card-save-row is-bordered">
                <button
                  type="button"
                  onClick={() =>
                    handleSaveDetails(
                      activeOrder.code,
                      {
                        recipient_name: currentEditForm.customer,
                        recipient_phone: currentEditForm.phone,
                        recipient_email: currentEditForm.email,
                        shipping_address: currentEditForm.address,
                      },
                      'Đã lưu thông tin khách hàng',
                    )
                  }
                  className="order-save-btn"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    check
                  </span>
                  <span>Lưu khách hàng</span>
                </button>
              </div>
            </section>

            {/* Card 3: Trạng thái & Thanh toán */}
            <section className="order-card" aria-labelledby="oe-status-title">
              <div className="order-card-head">
                <span className="order-card-icon" aria-hidden="true">
                  <span className="material-symbols-outlined">sync</span>
                </span>
                <div>
                  <h2 id="oe-status-title" className="order-card-title">
                    TRẠNG THÁI &amp; THANH TOÁN
                  </h2>
                  <p className="order-card-subtitle">
                    Điều chỉnh trạng thái xử lý đơn hàng
                  </p>
                </div>
              </div>

              <label className="order-field">
                <span className="order-field-label">TRẠNG THÁI ĐƠN HÀNG</span>
                <select
                  value={currentEditForm.statusLabel}
                  disabled={activeOrder.status === 'cancelled'}
                  onChange={(event) =>
                    setEditForm({ ...currentEditForm, statusLabel: event.target.value })
                  }
                  className="order-field-control"
                >
                  <option value="Chờ xác nhận">Chờ xác nhận</option>
                  <option value="Đã xác nhận">Đã xác nhận</option>
                  <option value="Đang giao">Đang giao</option>
                  <option value="Hoàn thành">Hoàn thành</option>
                  <option value="Đã huỷ">Đã huỷ</option>
                </select>
              </label>

              {(STATUS_LABEL_TO_KEY[currentEditForm.statusLabel] || activeOrder.status) ===
                'cancelled' && (
                <div className="order-cancel-reason-box">
                  <label className="order-field">
                    <span className="order-field-label">LÝ DO HỦY ĐƠN *</span>
                    <textarea
                      rows={2}
                      required
                      value={currentEditForm.cancelReason || ''}
                      placeholder="Nhập lý do hủy đơn hàng..."
                      onChange={(event) =>
                        setEditForm({ ...currentEditForm, cancelReason: event.target.value })
                      }
                      className="order-field-control order-cancel-reason-input"
                    />
                  </label>
                  <div className="order-cancel-presets" role="group" aria-label="Gợi ý lý do hủy">
                    {ADMIN_CANCEL_REASON_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        className="order-cancel-preset-chip"
                        onClick={() =>
                          setEditForm({ ...currentEditForm, cancelReason: preset })
                        }
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="order-card-save-row is-bordered">
                <button
                  type="button"
                  onClick={() =>
                    handleSaveStatus(
                      activeOrder.code,
                      STATUS_LABEL_TO_KEY[currentEditForm.statusLabel] || activeOrder.status,
                      'Đã lưu trạng thái đơn hàng',
                      currentEditForm.cancelReason || '',
                    )
                  }
                  className="order-save-btn"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    check
                  </span>
                  <span>Lưu trạng thái</span>
                </button>
              </div>
            </section>

            {/* Card 4: Vận chuyển */}
            <section className="order-card" aria-labelledby="oe-ship-title">
              <div className="order-card-head">
                <span className="order-card-icon" aria-hidden="true">
                  <span className="material-symbols-outlined">local_shipping</span>
                </span>
                <div>
                  <h2 id="oe-ship-title" className="order-card-title">
                    VẬN CHUYỂN
                  </h2>
                  <p className="order-card-subtitle">
                    Đơn vị giao hàng, mã vận đơn và ngày dự kiến
                  </p>
                </div>
              </div>

              <label className="order-field">
                <span className="order-field-label">ĐƠN VỊ VẬN CHUYỂN</span>
                <select
                  value={currentEditForm.carrier}
                  onChange={(event) =>
                    setEditForm({ ...currentEditForm, carrier: event.target.value })
                  }
                  className="order-field-control"
                >
                  <option value="Giao Hàng Nhanh (GHN)">Giao Hàng Nhanh (GHN)</option>
                  <option value="Giao Hàng Tiết Kiệm (GHTK)">
                    Giao Hàng Tiết Kiệm (GHTK)
                  </option>
                  <option value="Viettel Post">Viettel Post</option>
                  <option value="Giao hàng nội thành">Giao hàng nội thành</option>
                </select>
              </label>

              <div className="order-edit-grid-2">
                <label className="order-field">
                  <span className="order-field-label">MÃ VẬN ĐƠN</span>
                  <input
                    type="text"
                    value={currentEditForm.trackingCode}
                    onChange={(event) =>
                      setEditForm({ ...currentEditForm, trackingCode: event.target.value })
                    }
                    className="order-field-control is-mono"
                  />
                </label>

                <label className="order-field">
                  <span className="order-field-label">DỰ KIẾN GIAO</span>
                  <input
                    type="date"
                    value={currentEditForm.estimatedDate}
                    onChange={(event) =>
                      setEditForm({ ...currentEditForm, estimatedDate: event.target.value })
                    }
                    className="order-field-control"
                  />
                </label>
              </div>

              <div className="order-card-save-row is-bordered">
                <button
                  type="button"
                  onClick={() =>
                    handleSaveShipping(
                      activeOrder.code,
                      {
                        carrier: currentEditForm.carrier,
                        tracking_code: currentEditForm.trackingCode,
                        estimated_delivery_date: currentEditForm.estimatedDate || null,
                      },
                      'Đã lưu thông tin vận chuyển',
                    )
                  }
                  className="order-save-btn"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    check
                  </span>
                  <span>Lưu vận đơn</span>
                </button>
              </div>
            </section>
          </div>

          {/* Card 5: Ghi chú đơn hàng */}
          <section className="order-card" aria-labelledby="oe-note-title">
            <div className="order-card-head">
              <span className="order-card-icon" aria-hidden="true">
                <span className="material-symbols-outlined">description</span>
              </span>
              <div>
                <h2 id="oe-note-title" className="order-card-title">
                  GHI CHÚ ĐƠN HÀNG
                </h2>
                <p className="order-card-subtitle">
                  Ghi chú kỹ thuật căng cước &amp; lưu ý đóng gói từ admin
                </p>
              </div>
            </div>

            <textarea
              rows={3}
              value={currentEditForm.note}
              onChange={(event) =>
                setEditForm({ ...currentEditForm, note: event.target.value })
              }
              aria-label="Ghi chú đơn hàng"
              className="order-note-textarea"
            />

            <div className="order-edit-footer">
              <button
                type="button"
                onClick={() => openDetailView(activeOrder)}
                className="order-cancel-btn"
              >
                Hủy thay đổi
              </button>
              <button type="submit" className="order-save-btn">
                <span className="material-symbols-outlined" aria-hidden="true">
                  save
                </span>
                <span>Lưu thay đổi</span>
              </button>
            </div>
          </section>
        </form>

        {toastMessage && (
          <div role="status" aria-live="polite" className="order-toast">
            {toastMessage}
          </div>
        )}
      </div>
    )
  }

  const lastPage = Math.max(1, Number(paginationMeta.last_page ?? 1))
  const pageNumbers = Array.from({ length: lastPage }, (_, index) => index + 1)

  return (
    <div className="order-manage-page">
      <section aria-label="Thống kê đơn hàng" className="order-kpi-grid">
        <article className="order-kpi-card">
          <div className="order-kpi-top">
            <span className="order-kpi-label">Tổng đơn hàng</span>
            <span className="material-symbols-outlined order-kpi-icon is-primary" aria-hidden="true">
              receipt_long
            </span>
          </div>
          <p className="order-kpi-value">{counts.all ?? orders.length}</p>
          <span className="order-kpi-note is-primary">Tổng hợp từ hệ thống</span>
        </article>

        <article className="order-kpi-card">
          <div className="order-kpi-top">
            <span className="order-kpi-label">Chờ xác nhận</span>
            <span className="material-symbols-outlined order-kpi-icon is-rating" aria-hidden="true">
              hourglass_top
            </span>
          </div>
          <p className="order-kpi-value">{counts.pending ?? 0}</p>
          <span className="order-kpi-note">Cần xác nhận xử lý</span>
        </article>

        <article className="order-kpi-card">
          <div className="order-kpi-top">
            <span className="order-kpi-label">Đang giao hàng</span>
            <span className="material-symbols-outlined order-kpi-icon is-primary" aria-hidden="true">
              local_shipping
            </span>
          </div>
          <p className="order-kpi-value is-primary">{counts.shipping ?? 0}</p>
          <span className="order-kpi-note">GHN &amp; Giao hàng nội thành</span>
        </article>

        <article className="order-kpi-card">
          <div className="order-kpi-top">
            <span className="order-kpi-label">Hoàn tất</span>
            <span className="material-symbols-outlined order-kpi-icon is-primary" aria-hidden="true">
              check_circle
            </span>
          </div>
          <p className="order-kpi-value">{counts.completed ?? 0}</p>
          <span className="order-kpi-note is-primary">Đơn giao thành công</span>
        </article>
      </section>

      <section aria-label="Bộ lọc và tìm kiếm đơn hàng" className="order-filter-bar">
        <div className="order-filter-pills" role="group" aria-label="Lọc trạng thái đơn hàng">
          {ORDER_FILTERS.map((filter) => {
            const isActive = orderStatusFilter === filter.key
            const label =
              filter.key === 'all' ? `${filter.label} (${counts.all ?? orders.length})` : filter.label
            return (
              <button
                key={filter.key}
                type="button"
                onClick={() => {
                  setOrderStatusFilter(filter.key)
                  setCurrentPage(1)
                }}
                className={`order-filter-pill ${isActive ? 'is-active' : ''}`}
              >
                {label}
              </button>
            )
          })}
        </div>

        <div className="order-search-field">
          <span className="material-symbols-outlined order-search-icon" aria-hidden="true">
            search
          </span>
          <input
            type="search"
            value={orderSearchQuery}
            onChange={(event) => {
              setOrderSearchQuery(event.target.value)
              setCurrentPage(1)
            }}
            placeholder="Tìm mã đơn, tên khách hàng..."
            aria-label="Tìm đơn hàng"
            className="order-search-input"
          />
        </div>
      </section>

      <section aria-label="Danh sách đơn hàng" className="order-table-card">
        <div
          tabIndex={0}
          role="region"
          aria-label="Bảng đơn hàng"
          className="order-table-region"
        >
          <table className="order-table">
            <thead>
              <tr>
                <th>Mã đơn</th>
                <th>Khách hàng</th>
                <th>Sản phẩm chính</th>
                <th>Tổng tiền</th>
                <th>Kênh TT</th>
                <th>Trạng thái</th>
                <th className="is-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="order-empty-cell">
                    Đang tải danh sách đơn hàng...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="order-empty-cell">
                    Không tìm thấy đơn hàng phù hợp với bộ lọc hiện tại.
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr key={order.code}>
                    <td data-label="Mã đơn" className="order-code-cell">
                      #{order.code}
                    </td>
                    <td data-label="Khách hàng">
                      <div className="order-customer-cell">
                        <span className="order-customer-name">{order.customer}</span>
                        <span className="order-customer-phone">{order.phone}</span>
                      </div>
                    </td>
                    <td data-label="Sản phẩm chính" className="order-product-cell">
                      <div>{order.product}</div>
                      {order.status === 'cancelled' && order.cancelReason && (
                        <p className="order-table-cancel-note">
                          Lý do hủy: {order.cancelReason}
                        </p>
                      )}
                    </td>
                    <td data-label="Tổng tiền" className="order-total-cell">
                      {order.total}
                    </td>
                    <td data-label="Kênh TT">
                      <span
                        className={`order-channel-text ${
                          order.channel === 'Stripe' ? 'is-stripe' : ''
                        }`}
                      >
                        {order.channel}
                      </span>
                    </td>
                    <td data-label="Trạng thái">
                      <span
                        className={`order-status-pill is-${
                          order.status === 'completed' ? 'delivered' : order.status
                        }`}
                      >
                        {order.statusLabel}
                      </span>
                    </td>
                    <td data-label="Thao tác" className="is-right">
                      <div className="order-row-actions">
                        <button
                          type="button"
                          onClick={() => openDetailView(order)}
                          aria-label={`Xem chi tiết đơn ${order.code}`}
                          title="Xem chi tiết"
                          className="order-icon-btn"
                        >
                          <span className="material-symbols-outlined" aria-hidden="true">
                            visibility
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditView(order)}
                          aria-label={`Chỉnh sửa đơn ${order.code}`}
                          title="Chỉnh sửa đơn hàng"
                          className="order-icon-btn is-edit"
                        >
                          <span className="material-symbols-outlined" aria-hidden="true">
                            edit
                          </span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {lastPage > 1 && (
          <div className="prod-pagination" style={{ padding: '12px 16px' }}>
            <p className="prod-pagination__summary">
              Hiển thị {orders.length} trên {paginationMeta.total ?? counts.all} đơn hàng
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
        )}
      </section>

      {toastMessage && (
        <div role="status" aria-live="polite" className="order-toast">
          {toastMessage}
        </div>
      )}
    </div>
  )
}
