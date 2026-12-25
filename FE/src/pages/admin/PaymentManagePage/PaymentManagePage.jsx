import { useEffect, useMemo, useState } from 'react'
import './PaymentManagePage.css'

const INITIAL_PAYMENTS = [
  {
    id: 'pi_3Q8x9GreenCourt',
    orderCode: '#GC-2026-0842',
    orderParam: 'GC-2026-0842',
    customer: 'Trần Thu Hà',
    email: 'thuha.sport@gmail.com',
    phone: '0912 334 890',
    method: 'Stripe',
    methodDetail: 'Stripe (Visa •••• 4242)',
    amount: '3.650.000₫',
    fee: '73.000₫',
    net: '3.577.000₫',
    status: 'Thành công',
    statusText: 'Đã xác nhận thanh toán',
    time: '24/12/2026 · 10:34:18',
    notes:
      'Thanh toán thẻ Visa qua cổng Stripe thành công, đã tự động đối soát khớp với đơn hàng #GC-2026-0842.',
  },
  {
    id: 'cod_2026_0850',
    orderCode: '#GC-2026-0850',
    orderParam: 'GC-2026-0850',
    customer: 'Nguyễn Minh Tuấn',
    email: 'minhtuan@gmail.com',
    phone: '0908 456 789',
    method: 'COD',
    methodDetail: 'COD (Thu hộ)',
    amount: '3.450.000₫',
    fee: '0₫',
    net: '3.450.000₫',
    status: 'Chờ thu hộ',
    statusText: 'Đang chờ đơn vị vận chuyển thu hộ',
    time: '24/12/2026 · 11:15:02',
    notes:
      'Đơn hàng thanh toán khi nhận hàng (COD). Tiền sẽ được đối soát sau khi Giao Hàng Nhanh giao thành công.',
  },
  {
    id: 'pi_3Q8x2Nanoflare',
    orderCode: '#GC-2026-0791',
    orderParam: 'GC-2026-0791',
    customer: 'Phạm Gia Huy',
    email: 'giahuy.bdm@gmail.com',
    phone: '0934 789 221',
    method: 'Stripe',
    methodDetail: 'Stripe (Mastercard •••• 8810)',
    amount: '4.950.000₫',
    fee: '99.000₫',
    net: '4.851.000₫',
    status: 'Thành công',
    statusText: 'Đã xác nhận thanh toán',
    time: '22/12/2026 · 16:48:55',
    notes:
      'Thanh toán thẻ Mastercard qua cổng Stripe thành công, đã hoàn tất đối soát kỳ tháng 12.',
  },
]

const PAYMENT_FILTERS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'Stripe', label: 'Stripe' },
  { key: 'COD', label: 'COD' },
]

export default function PaymentManagePage({
  adminSubPath = '',
  onNavigateSubPath,
  registerBackFromSubView,
  onViewLinkedOrder,
}) {
  const [methodFilter, setMethodFilter] = useState('all')

  const activePayment = adminSubPath
    ? INITIAL_PAYMENTS.find((item) => item.id === adminSubPath) || null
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
    if (methodFilter === 'all') return INITIAL_PAYMENTS
    return INITIAL_PAYMENTS.filter((item) => item.method === methodFilter)
  }, [methodFilter])

  if (activePayment) {
    const isSuccess = activePayment.status === 'Thành công'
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
                <div className="payment-field__static is-mono">{activePayment.id}</div>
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
                      isSuccess ? 'is-success' : 'is-pending'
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
                Phương thức thanh toán, phí cổng và số tiền thực nhận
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

            <div className="payment-field">
              <span className="payment-field__label">Phí xử lý cổng thanh toán</span>
              <div className="payment-field__static is-money">{activePayment.fee}</div>
            </div>

            <div className="payment-field">
              <span className="payment-field__label">Số tiền thực nhận</span>
              <div className="payment-field__static is-money">{activePayment.net}</div>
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
                Thông tin xác thực từ cổng thanh toán hoặc đơn vị vận chuyển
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
          <span className="payment-kpi-label">Doanh thu qua Stripe (Tháng 12)</span>
          <p className="payment-kpi-value is-primary">342.500.000₫</p>
          <span className="payment-kpi-note is-primary">70.5% tổng giao dịch</span>
        </article>

        <article className="payment-kpi-card">
          <span className="payment-kpi-label">Thanh toán khi nhận hàng (COD)</span>
          <p className="payment-kpi-value">143.400.000₫</p>
          <span className="payment-kpi-note">29.5% tổng giao dịch</span>
        </article>

        <article className="payment-kpi-card">
          <span className="payment-kpi-label">Hoàn tiền / Chờ đối soát</span>
          <p className="payment-kpi-value">1.800.000₫</p>
          <span className="payment-kpi-note">1 giao dịch trong tháng</span>
        </article>
      </section>

      <section aria-labelledby="payment-table-heading" className="payment-table-card">
        <div className="payment-table-header">
          <h2 id="payment-table-heading" className="payment-table-title">
            Nhật ký giao dịch gần đây
          </h2>
          <div className="payment-filter-pills" role="group" aria-label="Lọc theo phương thức thanh toán">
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
              {filteredPayments.map((payment) => {
                const isSuccess = payment.status === 'Thành công'
                return (
                  <tr key={payment.id}>
                    <td data-label="Mã giao dịch" className="payment-id-cell">
                      {payment.id}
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
                        payment.method === 'Stripe' ? 'is-stripe' : ''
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
                          isSuccess ? 'is-success' : 'is-pending'
                        }`}
                      >
                        {payment.status}
                      </span>
                    </td>
                    <td data-label="Thao tác" className="is-right">
                      <button
                        type="button"
                        onClick={() => openDetailView(payment)}
                        aria-label={`Xem chi tiết giao dịch ${payment.id}`}
                        title="Xem chi tiết"
                        className="payment-icon-btn"
                      >
                        <span className="material-symbols-outlined" aria-hidden="true">
                          visibility
                        </span>
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
