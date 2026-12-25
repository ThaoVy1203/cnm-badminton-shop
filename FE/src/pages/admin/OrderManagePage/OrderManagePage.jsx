import { useEffect, useMemo, useState } from 'react'
import './OrderManagePage.css'

const INITIAL_ORDERS = [
  {
    code: 'GC-2026-0850',
    createdAt: '09:15 ngày 25/12/2026',
    customer: 'Nguyễn Minh Tuấn',
    initials: 'MT',
    email: 'minhtuan@gmail.com',
    phone: '0908 456 789',
    address: '120 Cách Mạng Tháng 8, Quận 3, TP. HCM',
    product: 'Giày Power Cushion 65Z3 (x2 món)',
    spec: 'Size 41 · SL: 2',
    image: '/images/Categories/shoes.jpeg',
    productPrice: '3.420.000₫',
    stringingFee: '0₫',
    shippingFee: '30.000₫',
    total: '3.450.000₫',
    channel: 'COD',
    paymentStatus: 'Chờ thu hộ',
    status: 'pending',
    statusLabel: 'Chờ xác nhận',
    carrier: 'Giao hàng nội thành',
    trackingCode: 'NT-GC-20260850',
    estimatedDate: '27/12/2026',
    note: 'Kiểm tra đúng size 41 và đóng gói hộp giày nguyên tem.',
  },
  {
    code: 'GC-2026-0842',
    createdAt: '10:32 ngày 24/12/2026',
    customer: 'Trần Thu Hà',
    initials: 'TH',
    email: 'thuha.sport@gmail.com',
    phone: '0912 334 890',
    address: '45 Nguyễn Thị Minh Khai, Quận 1, TP. HCM',
    product: 'Yonex Astrox 77 Pro (Căng 11kg)',
    spec: 'Thông số: Căng 11kg · SL: 1',
    image: '/images/Categories/racket.jpeg',
    productPrice: '3.620.000₫',
    stringingFee: '0₫',
    shippingFee: '30.000₫',
    total: '3.650.000₫',
    channel: 'Stripe',
    paymentStatus: 'Đã thanh toán',
    status: 'shipping',
    statusLabel: 'Đang giao',
    carrier: 'Giao Hàng Nhanh (GHN)',
    trackingCode: 'GHN-GC-20260842',
    estimatedDate: '26/12/2026',
    note: 'Kiểm tra tem chống giả, căng cước 11kg và đóng gói hộp cứng chống va đập.',
  },
  {
    code: 'GC-2026-0839',
    createdAt: '16:40 ngày 23/12/2026',
    customer: 'Lê Quốc Bảo',
    initials: 'QB',
    email: 'quocbao@gmail.com',
    phone: '0978 112 456',
    address: '88 Lê Văn Sỹ, Phú Nhuận, TP. HCM',
    product: 'Bao vợt Pro 9 ngăn & Quấn cán',
    spec: 'Màu Xanh Rêu · SL: 1',
    image: '/images/Categories/phukien.jpeg',
    productPrice: '2.020.000₫',
    stringingFee: '0₫',
    shippingFee: '30.000₫',
    total: '2.050.000₫',
    channel: 'Stripe',
    paymentStatus: 'Đã thanh toán',
    status: 'shipping',
    statusLabel: 'Đang giao',
    carrier: 'Giao Hàng Nhanh (GHN)',
    trackingCode: 'GHN-GC-20260839',
    estimatedDate: '26/12/2026',
    note: 'Tặng kèm 2 quấn cán màu đen theo chương trình tháng 12.',
  },
  {
    code: 'GC-2026-0791',
    createdAt: '14:12 ngày 20/12/2026',
    customer: 'Phạm Gia Huy',
    initials: 'GH',
    email: 'giahuy.bdm@gmail.com',
    phone: '0934 789 221',
    address: '210 Hai Bà Trưng, Quận 1, TP. HCM',
    product: 'Yonex Nanoflare 800 Pro (4U)',
    spec: 'Trọng lượng 4U · Căng 10.5kg · SL: 1',
    image: '/images/Categories/racket.jpeg',
    productPrice: '4.920.000₫',
    stringingFee: '0₫',
    shippingFee: '30.000₫',
    total: '4.950.000₫',
    channel: 'Stripe',
    paymentStatus: 'Đã thanh toán',
    status: 'delivered',
    statusLabel: 'Đã giao',
    carrier: 'Giao Hàng Nhanh (GHN)',
    trackingCode: 'GHN-GC-20260791',
    estimatedDate: '22/12/2026',
    note: 'Đã bàn giao thành công, khách đã kiểm tra tem bảo hành.',
  },
  {
    code: 'GC-2026-0784',
    createdAt: '11:05 ngày 18/12/2026',
    customer: 'Vũ Anh Thư',
    initials: 'AT',
    email: 'anhthu.vu@gmail.com',
    phone: '0903 551 908',
    address: '15 Trần Hưng Đạo, Quận 5, TP. HCM',
    product: 'Áo thi đấu Green Court Dry-Fit (x3)',
    spec: 'Size M, L · SL: 3',
    image: '/images/Categories/clothes.jpeg',
    productPrice: '1.320.000₫',
    stringingFee: '0₫',
    shippingFee: '30.000₫',
    total: '1.350.000₫',
    channel: 'COD',
    paymentStatus: 'Đã thanh toán',
    status: 'delivered',
    statusLabel: 'Đã giao',
    carrier: 'Giao Hàng Tiết Kiệm (GHTK)',
    trackingCode: 'GHTK-GC-20260784',
    estimatedDate: '20/12/2026',
    note: 'Đã thu hộ đủ 1.350.000₫.',
  },
  {
    code: 'GC-2026-0762',
    createdAt: '08:50 ngày 15/12/2026',
    customer: 'Đỗ Hoàng Nam',
    initials: 'HN',
    email: 'hoangnam.do@gmail.com',
    phone: '0918 223 645',
    address: '302 Nguyễn Trãi, Thanh Xuân, Hà Nội',
    product: 'Vợt Yonex Arcsaber 11 Pro (3U)',
    spec: 'Trọng lượng 3U · SL: 1',
    image: '/images/Categories/racket.jpeg',
    productPrice: '3.760.000₫',
    stringingFee: '0₫',
    shippingFee: '30.000₫',
    total: '3.790.000₫',
    channel: 'COD',
    paymentStatus: 'Đã hủy',
    status: 'cancelled',
    statusLabel: 'Đã huỷ',
    carrier: 'Giao Hàng Nhanh (GHN)',
    trackingCode: 'GHN-GC-20260762',
    estimatedDate: '18/12/2026',
    note: 'Khách yêu cầu hủy do đổi sang mẫu 4U.',
  },
]

const STATUS_LABEL_TO_KEY = {
  'Chờ xác nhận': 'pending',
  'Đang giao': 'shipping',
  'Đã giao': 'delivered',
  'Đã huỷ': 'cancelled',
}

const ORDER_FILTERS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'pending', label: 'Chờ xác nhận' },
  { key: 'shipping', label: 'Đang giao' },
  { key: 'delivered', label: 'Đã giao' },
  { key: 'cancelled', label: 'Đã huỷ' },
]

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
    estimatedDate: order.estimatedDate,
    note: order.note,
  }
}

export default function OrderManagePage({
  adminSubPath = '',
  onNavigateSubPath,
  registerBackFromSubView,
  onViewCustomerProfile,
}) {
  const [orders, setOrders] = useState(INITIAL_ORDERS)
  const [orderStatusFilter, setOrderStatusFilter] = useState('all')
  const [orderSearchQuery, setOrderSearchQuery] = useState('')
  const [toastMessage, setToastMessage] = useState('')

  const [detailDrafts, setDetailDrafts] = useState({})
  const [editForm, setEditForm] = useState(null)

  const parsedSubView = parseOrderSubPath(adminSubPath)
  const activeOrder = parsedSubView
    ? orders.find((item) => item.code === parsedSubView.code) || null
    : null

  const currentEditForm =
    editForm ?? (parsedSubView?.mode === 'edit' && activeOrder ? buildEditForm(activeOrder) : null)

  const showToast = (msg) => {
    setToastMessage(msg)
    window.setTimeout(() => setToastMessage(''), 2500)
  }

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

  const filteredOrders = useMemo(() => {
    const query = orderSearchQuery.trim().toLowerCase()
    return orders.filter((order) => {
      const matchesStatus =
        orderStatusFilter === 'all' || order.status === orderStatusFilter
      const matchesQuery =
        !query ||
        order.code.toLowerCase().includes(query) ||
        order.customer.toLowerCase().includes(query) ||
        order.product.toLowerCase().includes(query) ||
        order.phone.toLowerCase().includes(query)
      return matchesStatus && matchesQuery
    })
  }, [orders, orderStatusFilter, orderSearchQuery])

  const updateOrderFields = (orderCode, patch, message) => {
    setOrders((prev) =>
      prev.map((item) => (item.code === orderCode ? { ...item, ...patch } : item))
    )
    if (message) showToast(message)
  }

  if (parsedSubView?.mode === 'detail' && activeOrder) {
    const draft = detailDrafts[activeOrder.code] || {}
    const draftStatusLabel = draft.statusLabel ?? activeOrder.statusLabel
    const draftTrackingCode = draft.trackingCode ?? activeOrder.trackingCode
    const draftNote = draft.note ?? activeOrder.note

    const timelineStep =
      activeOrder.status === 'delivered'
        ? 4
        : activeOrder.status === 'shipping'
          ? 3
          : activeOrder.status === 'pending'
            ? 2
            : 1

    return (
      <div className="order-subpage">
        <div className="order-subpage-grid-2">
          {/* Card 1: Thông tin đơn hàng */}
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
                  Sản phẩm đặt mua và chi tiết thanh toán
                </p>
              </div>
            </div>

            <div className="order-prod-summary">
              <img
                src={activeOrder.image}
                alt={activeOrder.product}
                className="order-prod-thumb"
              />
              <div className="order-prod-meta">
                <p className="order-prod-name">{activeOrder.product}</p>
                <p className="order-prod-spec">{activeOrder.spec}</p>
                <p className="order-prod-channel">
                  Kênh thanh toán: {activeOrder.channel}
                </p>
              </div>
            </div>

            <div className="order-breakdown">
              <div className="order-breakdown-row">
                <span>Giá sản phẩm</span>
                <strong>{activeOrder.productPrice}</strong>
              </div>
              <div className="order-breakdown-row">
                <span>Công căng cước &amp; đóng gói</span>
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
                  <p className="order-timeline-title">Đã xác nhận &amp; căng cước</p>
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
                  <option value="Đang giao">Đang giao</option>
                  <option value="Đã giao">Đã giao</option>
                  <option value="Đã huỷ">Đã huỷ</option>
                </select>
              </label>

              <div className="order-card-save-row">
                <button
                  type="button"
                  onClick={() =>
                    updateOrderFields(
                      activeOrder.code,
                      {
                        statusLabel: draftStatusLabel,
                        status: STATUS_LABEL_TO_KEY[draftStatusLabel] || 'pending',
                      },
                      'Đã lưu trạng thái đơn hàng',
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
                    <span className="order-mono-inline">{activeOrder.trackingCode}</span>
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
                    updateOrderFields(
                      activeOrder.code,
                      { trackingCode: draftTrackingCode.trim() || activeOrder.trackingCode },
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
                updateOrderFields(
                  activeOrder.code,
                  { note: draftNote },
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
    const saveAllEdit = (event) => {
      event.preventDefault()
      updateOrderFields(
        activeOrder.code,
        {
          ...currentEditForm,
          status: STATUS_LABEL_TO_KEY[currentEditForm.statusLabel] || activeOrder.status,
        },
        'Đã lưu thay đổi đơn hàng',
      )
      openDetailView(activeOrder)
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
                    Chỉnh sửa sản phẩm, số lượng và chi phí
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
                    value={currentEditForm.product}
                    onChange={(event) =>
                      setEditForm({ ...currentEditForm, product: event.target.value })
                    }
                    className="order-field-control is-white"
                  />
                </label>
              </div>

              <div className="order-edit-grid-2">
                <label className="order-field">
                  <span className="order-field-label">GIÁ SẢN PHẨM</span>
                  <input
                    type="text"
                    value={currentEditForm.productPrice}
                    onChange={(event) =>
                      setEditForm({ ...currentEditForm, productPrice: event.target.value })
                    }
                    className="order-field-control is-strong"
                  />
                </label>

                <label className="order-field">
                  <span className="order-field-label">PHÍ VẬN CHUYỂN</span>
                  <input
                    type="text"
                    value={currentEditForm.shippingFee}
                    onChange={(event) =>
                      setEditForm({ ...currentEditForm, shippingFee: event.target.value })
                    }
                    className="order-field-control is-strong"
                  />
                </label>
              </div>

              <div className="order-breakdown-row is-total">
                <span>Tổng thanh toán</span>
                <strong className="is-primary">{currentEditForm.total}</strong>
              </div>

              <div className="order-card-save-row is-bordered">
                <button
                  type="button"
                  onClick={() =>
                    updateOrderFields(
                      activeOrder.code,
                      {
                        product: currentEditForm.product,
                        productPrice: currentEditForm.productPrice,
                        shippingFee: currentEditForm.shippingFee,
                      },
                      'Đã lưu thông tin đơn',
                    )
                  }
                  className="order-save-btn"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    check
                  </span>
                  <span>Lưu thông tin đơn</span>
                </button>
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
                    updateOrderFields(
                      activeOrder.code,
                      {
                        customer: currentEditForm.customer,
                        phone: currentEditForm.phone,
                        email: currentEditForm.email,
                        address: currentEditForm.address,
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
                    Điều chỉnh trạng thái xử lý và kênh thanh toán
                  </p>
                </div>
              </div>

              <label className="order-field">
                <span className="order-field-label">TRẠNG THÁI ĐƠN HÀNG</span>
                <select
                  value={currentEditForm.statusLabel}
                  onChange={(event) =>
                    setEditForm({ ...currentEditForm, statusLabel: event.target.value })
                  }
                  className="order-field-control"
                >
                  <option value="Chờ xác nhận">Chờ xác nhận</option>
                  <option value="Đang giao">Đang giao</option>
                  <option value="Đã giao">Đã giao</option>
                  <option value="Đã huỷ">Đã huỷ</option>
                </select>
              </label>

              <div className="order-edit-grid-2">
                <label className="order-field">
                  <span className="order-field-label">KÊNH THANH TOÁN</span>
                  <select
                    value={currentEditForm.channel}
                    onChange={(event) =>
                      setEditForm({ ...currentEditForm, channel: event.target.value })
                    }
                    className="order-field-control"
                  >
                    <option value="Stripe">Stripe</option>
                    <option value="COD">COD</option>
                  </select>
                </label>

                <label className="order-field">
                  <span className="order-field-label">TÌNH TRẠNG THANH TOÁN</span>
                  <select
                    value={currentEditForm.paymentStatus}
                    onChange={(event) =>
                      setEditForm({ ...currentEditForm, paymentStatus: event.target.value })
                    }
                    className="order-field-control"
                  >
                    <option value="Đã thanh toán">Đã thanh toán</option>
                    <option value="Chờ thu hộ">Chờ thu hộ</option>
                    <option value="Đã hoàn tiền">Đã hoàn tiền</option>
                    <option value="Đã hủy">Đã hủy</option>
                  </select>
                </label>
              </div>

              <div className="order-card-save-row is-bordered">
                <button
                  type="button"
                  onClick={() =>
                    updateOrderFields(
                      activeOrder.code,
                      {
                        statusLabel: currentEditForm.statusLabel,
                        status:
                          STATUS_LABEL_TO_KEY[currentEditForm.statusLabel] ||
                          activeOrder.status,
                        channel: currentEditForm.channel,
                        paymentStatus: currentEditForm.paymentStatus,
                      },
                      'Đã lưu trạng thái & thanh toán',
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
                    type="text"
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
                    updateOrderFields(
                      activeOrder.code,
                      {
                        carrier: currentEditForm.carrier,
                        trackingCode: currentEditForm.trackingCode,
                        estimatedDate: currentEditForm.estimatedDate,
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

  return (
    <div className="order-manage-page">
      <section aria-label="Thống kê đơn hàng" className="order-kpi-grid">
            <article className="order-kpi-card">
              <div className="order-kpi-top">
                <span className="order-kpi-label">Tổng đơn tháng 12</span>
                <span className="material-symbols-outlined order-kpi-icon is-primary" aria-hidden="true">
                  receipt_long
                </span>
              </div>
              <p className="order-kpi-value">184</p>
              <span className="order-kpi-note is-primary">+14% so với tháng trước</span>
            </article>

            <article className="order-kpi-card">
              <div className="order-kpi-top">
                <span className="order-kpi-label">Chờ xác nhận</span>
                <span className="material-symbols-outlined order-kpi-icon is-rating" aria-hidden="true">
                  hourglass_top
                </span>
              </div>
              <p className="order-kpi-value">12</p>
              <span className="order-kpi-note">Cần duyệt trong 2 giờ</span>
            </article>

            <article className="order-kpi-card">
              <div className="order-kpi-top">
                <span className="order-kpi-label">Đang giao hàng</span>
                <span className="material-symbols-outlined order-kpi-icon is-primary" aria-hidden="true">
                  local_shipping
                </span>
              </div>
              <p className="order-kpi-value is-primary">28</p>
              <span className="order-kpi-note">GHN &amp; Giao hàng nội thành</span>
            </article>

            <article className="order-kpi-card">
              <div className="order-kpi-top">
                <span className="order-kpi-label">Hoàn tất</span>
                <span className="material-symbols-outlined order-kpi-icon is-primary" aria-hidden="true">
                  check_circle
                </span>
              </div>
              <p className="order-kpi-value">144</p>
              <span className="order-kpi-note is-primary">Tỷ lệ giao thành công 98.4%</span>
            </article>
          </section>

          <section aria-label="Bộ lọc và tìm kiếm đơn hàng" className="order-filter-bar">
            <div className="order-filter-pills" role="group" aria-label="Lọc trạng thái đơn hàng">
              {ORDER_FILTERS.map((filter) => {
                const isActive = orderStatusFilter === filter.key
                const label =
                  filter.key === 'all' ? `${filter.label} (${orders.length})` : filter.label
                return (
                  <button
                    key={filter.key}
                    type="button"
                    onClick={() => setOrderStatusFilter(filter.key)}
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
                onChange={(event) => setOrderSearchQuery(event.target.value)}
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
                  {filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="order-empty-cell">
                        Không tìm thấy đơn hàng phù hợp với bộ lọc hiện tại.
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((order) => (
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
                          {order.product}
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
                          <span className={`order-status-pill is-${order.status}`}>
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
          </section>

      {toastMessage && (
        <div role="status" aria-live="polite" className="order-toast">
          {toastMessage}
        </div>
      )}
    </div>
  )
}
