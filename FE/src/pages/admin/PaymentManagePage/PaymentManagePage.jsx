import { useEffect, useMemo, useState } from 'react'
import { getAdminPaymentsApi } from '../../../api/adminApi'
import { formatDateTimeVN } from '../../../api/customerApi'
import { formatPrice } from '../../../data/products'
import './PaymentManagePage.css'

const PAYMENT_STATUS_META = {
  succeeded: { label: 'Thành công', text: 'Đã xác nhận thanh toán', variant: 'success' },
  pending: { label: 'Chờ thu hộ', text: 'Đang chờ xác nhận / thu hộ', variant: 'pending' },
  failed: { label: 'Thất bại', text: 'Giao dịch thanh toán thất bại', variant: 'pending' },
  cancelled: { label: 'Đã hủy', text: 'Giao dịch đã bị hủy theo đơn hàng', variant: 'pending' },
  refunded: { label: 'Đã hoàn tiền', text: 'Đã hoàn tiền cho khách hàng', variant: 'pending' },
}

const PAYMENT_FILTERS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'stripe', label: 'Stripe' },
  { key: 'cod', label: 'COD' },
]

function mapPaymentFromApi(payment) {
  const statusMeta = PAYMENT_STATUS_META[payment.status] || PAYMENT_STATUS_META.pending
  const isStripe = payment.method === 'stripe'
  const amountNum = Number(payment.amount || 0)

  return {
    id: String(payment.id),
    transactionCode: payment.transaction_code || `PAY-${payment.id}`,
    orderCode: payment.order_code ? `#${payment.order_code}` : `#GM-${payment.order_id}`,
    orderParam: payment.order_code || String(payment.order_id),
    customer: payment.customer_name || '—',
    email: payment.customer_email || '—',
    phone: payment.customer_phone || '—',
    method: payment.method,
    methodDetail: isStripe ? 'Stripe (Thẻ quốc tế)' : 'COD (Thu hộ)',
    amount: formatPrice(amountNum),
    statusKey: payment.status,
    status: statusMeta.label,
    statusText: statusMeta.text,
    isSuccess: statusMeta.variant === 'success',
    time: formatDateTimeVN(payment.paid_at || payment.created_at) || '—',
    notes: isStripe
      ? `Giao dịch Stripe cho đơn hàng ${payment.order_code ? `#${payment.order_code}` : `#${payment.order_id}`}.`
      : `Giao dịch thu hộ (COD) cho đơn hàng ${payment.order_code ? `#${payment.order_code}` : `#${payment.order_id}`}.`,
  }
}

export default function PaymentManagePage({
  adminSubPath = '',
  onNavigateSubPath,
  registerBackFromSubView,
  onViewLinkedOrder,
}) {
  const [payments, setPayments] = useState([])
  const [kpi, setKpi] = useState({
    stripe_total: 0,
    cod_total: 0,
    pending_or_refunded_total: 0,
    pending_or_refunded_count: 0,
    stripe_percent: 0,
    cod_percent: 0,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [methodFilter, setMethodFilter] = useState('all')

  useEffect(() => {
    let isMounted = true
    getAdminPaymentsApi()
      .then(({ items, kpi: apiKpi }) => {
        if (!isMounted) return
        setPayments(items.map(mapPaymentFromApi))
        if (apiKpi) setKpi(apiKpi)
      })
      .catch(() => {
        if (!isMounted) return
        setPayments([])
      })
      .finally(() => {
        if (!isMounted) return
        setIsLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [])

  const activePayment = adminSubPath
    ? payments.find(
        (item) => item.id === adminSubPath || item.transactionCode === adminSubPath,
      ) || null
    : null

  const navigateSubView = (nextSubPath) => {
    onNavigateSubPath?.(nextSubPath)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  const openDetailView = (payment) => {
    navigateSubView(payment.id)
  }

  const closeSubView = () => {
    navigateSubView('')
  }

  useEffect(() => {
    registerBackFromSubView?.(closeSubView)
    return () => registerBackFromSubView?.(null)
  })

  const filteredPayments = useMemo(() => {
    if (methodFilter === 'all') return payments
    return payments.filter((item) => item.method === methodFilter)
  }, [payments, methodFilter])

  if (activePayment) {
    return (
      <div className="payment-subpage">
        <section className="payment-card" aria-label="Thông tin giao dịch">
          <div className="payment-card__header">
            <span className="payment-card__icon" aria-hidden="true">
              <span className="material-symbols-outlined">receipt</span>
            </span>
            <div>
              <h2 className="payment-card__title">Thông tin giao dịch</h2>
              <p className="payment-card__subtitle">
                Mã giao dịch, đơn hàng liên kết và trạng thái đối soát
              </p>
            </div>
          </div>

          <div className="payment-inner-box">
            <div className="payment-form-grid-2">
              <div className="payment-field">
                <span className="payment-field__label">Mã giao dịch</span>
                <div className="payment-field__static is-mono">
                  {activePayment.transactionCode}
                </div>
              </div>

              <div className="payment-field">
                <span className="payment-field__label">Mã đơn hàng</span>
                <div className="payment-field__static is-order">
                  {activePayment.orderCode}
                </div>
              </div>
            </div>

            <div className="payment-form-grid-2">
              <div className="payment-field">
                <span className="payment-field__label">Trạng thái thanh toán</span>
                <div className="payment-field__static">
                  <span>{activePayment.statusText}</span>
                  <span
                    className={`payment-status-pill ${
                      activePayment.isSuccess ? 'is-success' : 'is-pending'
                    }`}
                  >
                    {activePayment.status}
                  </span>
                </div>
              </div>

              <div className="payment-field">
                <span className="payment-field__label">Thời gian ghi nhận</span>
                <div className="payment-field__static is-mono">{activePayment.time}</div>
              </div>
            </div>
          </div>
        </section>

        <section className="payment-card" aria-label="Cổng thanh toán và giá trị">
          <div className="payment-card__header">
            <span className="payment-card__icon" aria-hidden="true">
              <span className="material-symbols-outlined">credit_card</span>
            </span>
            <div>
              <h2 className="payment-card__title">Cổng thanh toán &amp; Giá trị</h2>
              <p className="payment-card__subtitle">
                Phương thức thanh toán và tổng giá trị giao dịch
              </p>
            </div>
          </div>

          <div className="payment-form-grid-2">
            <div className="payment-field">
              <span className="payment-field__label">Cổng thanh toán</span>
              <div className="payment-field__static is-method">
                {activePayment.methodDetail}
              </div>
            </div>

            <div className="payment-field">
              <span className="payment-field__label">Số tiền giao dịch</span>
              <div className="payment-field__static is-amount">
                {activePayment.amount}
              </div>
            </div>
          </div>
        </section>

        <section className="payment-card" aria-label="Thông tin khách hàng">
          <div className="payment-card__header">
            <span className="payment-card__icon" aria-hidden="true">
              <span className="material-symbols-outlined">person</span>
            </span>
            <div>
              <h2 className="payment-card__title">Thông tin khách hàng</h2>
              <p className="payment-card__subtitle">
                Người thực hiện thanh toán và thông tin liên hệ
              </p>
            </div>
          </div>

          <div className="payment-form-grid-3">
            <div className="payment-field">
              <span className="payment-field__label">Họ và tên</span>
              <div className="payment-field__static is-name">
                {activePayment.customer}
              </div>
            </div>

            <div className="payment-field">
              <span className="payment-field__label">Email</span>
              <div className="payment-field__static">{activePayment.email}</div>
            </div>

            <div className="payment-field">
              <span className="payment-field__label">Số điện thoại</span>
              <div className="payment-field__static is-mono">{activePayment.phone}</div>
            </div>
          </div>
        </section>

        <section className="payment-card" aria-label="Ghi chú đối soát">
          <div className="payment-card__header">
            <span className="payment-card__icon" aria-hidden="true">
              <span className="material-symbols-outlined">sticky_note_2</span>
            </span>
            <div>
              <h2 className="payment-card__title">Ghi chú đối soát</h2>
              <p className="payment-card__subtitle">
                Thông tin ghi nhận theo đơn hàng từ hệ thống
              </p>
            </div>
          </div>

          <div className="payment-field">
            <span className="payment-field__label">Chi tiết đối soát</span>
            <div className="payment-field__static is-multiline">
              {activePayment.notes}
            </div>
          </div>
        </section>

        <div className="payment-subpage-actions">
          <button
            type="button"
            onClick={closeSubView}
            className="payment-subpage-btn is-secondary"
          >
            Quay lại
          </button>

          <a
            href={`#/admin/orders/${activePayment.orderParam}`}
            onClick={(event) => {
              event.preventDefault()
              onViewLinkedOrder?.(activePayment.orderParam)
            }}
            className="payment-subpage-btn is-primary"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              receipt_long
            </span>
            <span>Xem đơn hàng liên kết</span>
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="payment-manage-page">
      <section aria-label="Thống kê thanh toán" className="payment-kpi-grid">
        <article className="payment-kpi-card">
          <span className="payment-kpi-label">Doanh thu qua Stripe</span>
          <p className="payment-kpi-value is-primary">{formatPrice(kpi.stripe_total || 0)}</p>
          <span className="payment-kpi-note is-primary">
            {kpi.stripe_percent || 0}% tổng giao dịch hiệu lực
          </span>
        </article>

        <article className="payment-kpi-card">
          <span className="payment-kpi-label">Thanh toán khi nhận hàng (COD)</span>
          <p className="payment-kpi-value">{formatPrice(kpi.cod_total || 0)}</p>
          <span className="payment-kpi-note">
            {kpi.cod_percent || 0}% tổng giao dịch hiệu lực
          </span>
        </article>

        <article className="payment-kpi-card">
          <span className="payment-kpi-label">Chờ thu hộ / Hoàn tiền</span>
          <p className="payment-kpi-value">
            {formatPrice(kpi.pending_or_refunded_total || 0)}
          </p>
          <span className="payment-kpi-note">
            {kpi.pending_or_refunded_count || 0} giao dịch cần theo dõi
          </span>
        </article>
      </section>

      <section aria-labelledby="payment-table-heading" className="payment-table-card">
        <div className="payment-table-header">
          <h2 id="payment-table-heading" className="payment-table-title">
            Nhật ký giao dịch gần đây
          </h2>
          <div
            className="payment-filter-pills"
            role="group"
            aria-label="Lọc theo phương thức thanh toán"
          >
            {PAYMENT_FILTERS.map((filter) => (
              <button
                key={filter.key}
                type="button"
                onClick={() => setMethodFilter(filter.key)}
                className={`payment-filter-pill ${
                  methodFilter === filter.key ? 'is-active' : ''
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="payment-table-heading"
          className="payment-table-region"
        >
          <table className="payment-table">
            <thead>
              <tr>
                <th>Mã giao dịch</th>
                <th>Đơn hàng</th>
                <th>Khách hàng</th>
                <th>Cổng TT</th>
                <th>Số tiền</th>
                <th>Trạng thái</th>
                <th className="is-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '24px' }}>
                    Đang tải danh sách giao dịch thanh toán...
                  </td>
                </tr>
              ) : filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '24px' }}>
                    Không có giao dịch thanh toán phù hợp.
                  </td>
                </tr>
              ) : (
                filteredPayments.map((payment) => (
                  <tr key={payment.id}>
                    <td data-label="Mã giao dịch" className="payment-id-cell">
                      {payment.transactionCode}
                    </td>
                    <td data-label="Đơn hàng" className="payment-order-cell">
                      {payment.orderCode}
                    </td>
                    <td data-label="Khách hàng" className="payment-customer-cell">
                      {payment.customer}
                    </td>
                    <td
                      data-label="Cổng TT"
                      className={`payment-method-cell ${
                        payment.method === 'stripe' ? 'is-stripe' : ''
                      }`}
                    >
                      {payment.methodDetail}
                    </td>
                    <td data-label="Số tiền" className="payment-amount-cell">
                      {payment.amount}
                    </td>
                    <td data-label="Trạng thái">
                      <span
                        className={`payment-status-pill ${
                          payment.isSuccess ? 'is-success' : 'is-pending'
                        }`}
                      >
                        {payment.status}
                      </span>
                    </td>
                    <td data-label="Thao tác" className="is-right">
                      <button
                        type="button"
                        onClick={() => openDetailView(payment)}
                        aria-label={`Xem chi tiết giao dịch ${payment.transactionCode}`}
                        title="Xem chi tiết"
                        className="payment-icon-btn"
                      >
                        <span className="material-symbols-outlined" aria-hidden="true">
                          visibility
                        </span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
