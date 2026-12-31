import { useEffect, useState } from 'react'
import { getOrderDetailApi } from '../../../api/customerApi'
import { ORDER_STATUS_META } from '../../../data/orders'
import { formatPrice } from '../../../data/products'
import './OrderDetailPage.css'

function OrderDetailPage({
  orderId,
  order: fallbackOrder = null,
  onCancelOrder,
  onNavigate,
  onViewDetail,
  onOpenChat,
}) {
  const [fetchedOrder, setFetchedOrder] = useState(null)
  const [isLoading, setIsLoading] = useState(() => Boolean(orderId && !fallbackOrder))

  useEffect(() => {
    if (!orderId) return
    let isMounted = true

    getOrderDetailApi(orderId)
      .then((detail) => {
        if (!isMounted) return
        setFetchedOrder(detail)
      })
      .catch(() => {
        if (!isMounted) return
        setFetchedOrder(null)
      })
      .finally(() => {
        if (!isMounted) return
        setIsLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [orderId])

  const order = fallbackOrder?.status === 'cancelled' ? fallbackOrder : fetchedOrder || fallbackOrder

  if (isLoading && !order) {
    return (
      <section className="od-section">
        <div className="container">
          <div className="od-not-found">
            <p>Đang tải chi tiết đơn hàng...</p>
          </div>
        </div>
      </section>
    )
  }

  if (!order) {
    return (
      <section className="od-section">
        <div className="container">
          <div className="od-not-found">
            <h1 className="od-title">Không tìm thấy đơn hàng</h1>
            <a
              href="#/orders"
              className="od-action-btn od-action-btn--primary"
              onClick={(event) => {
                event.preventDefault()
                onNavigate?.('orders')
              }}
            >
              Quay lại quản lý đơn hàng
            </a>
          </div>
        </div>
      </section>
    )
  }

  const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending
  const totalQty = order.items.reduce((sum, item) => sum + (item.quantity || 1), 0)

  return (
    <section className="od-section">
      <div className="container od-wrapper">
        {/* Back Link & Header */}
        <div className="od-header">
          <a
            href="#/orders"
            className="od-back-link"
            onClick={(event) => {
              event.preventDefault()
              onNavigate?.('orders')
            }}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_back
            </span>
            <span>Quay lại quản lý đơn hàng</span>
          </a>

          <div className="od-header__row">
            <div className="od-header__identity">
              <h1 className="od-title">Chi tiết đơn hàng</h1>
              <span className="od-code tabular-nums">#{order.id}</span>
              <span className={`od-status od-status--${order.status}`}>
                <span className="material-symbols-outlined" aria-hidden="true">
                  {meta.icon}
                </span>
                <span>{meta.label}</span>
              </span>
            </div>

            <div className="od-header__actions">
              {order.canCancel && (
                <button
                  type="button"
                  className="od-action-btn od-action-btn--danger"
                  onClick={() => onCancelOrder?.(order.id)}
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    cancel
                  </span>
                  <span>Hủy đơn hàng</span>
                </button>
              )}

              <button
                type="button"
                className="od-action-btn od-action-btn--support"
                onClick={() => onOpenChat?.()}
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  support_agent
                </span>
                <span>Hỗ trợ đơn hàng</span>
              </button>
            </div>
          </div>

          <p className="od-meta-line tabular-nums">
            {order.placedAtText || `${order.date} · ${order.estimatedDelivery || ''}`}
          </p>
        </div>

        {order.cancelReason && <p className="od-note-card__text">Lý do hủy: {order.cancelReason}</p>}

        {/* Progress Stepper */}
        {Array.isArray(order.timeline) && order.timeline.length > 0 && (
          <section className="od-stepper-card" aria-label="Tiến trình đơn hàng">
            <div className="od-stepper-card__head">
              <h2 className="od-card-title">Tiến trình xử lý</h2>
              <span className="od-stepper-card__carrier">
                Đơn vị vận chuyển: {order.carrier || 'Giao Hàng Nhanh (GHN)'}
              </span>
            </div>

            <div className="od-steps">
              {order.timeline.map((step, idx) => (
                <div
                  key={`${order.id}-step-${idx}`}
                  className={`od-step ${step.done ? 'od-step--done' : ''}`}
                >
                  <span className="od-step__icon">
                    <span className="material-symbols-outlined" aria-hidden="true">
                      {step.icon}
                    </span>
                  </span>
                  <div className="od-step__text">
                    <p className="od-step__title">{step.label}</p>
                    <p className="od-step__sub tabular-nums">{step.sub || ''}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Main Detail Grid */}
        <div className="od-grid">
          {/* Left Column */}
          <div className="od-left">
            <section className="od-card">
              <div className="od-card__head">
                <h2 className="od-card-title">Sản phẩm trong đơn ({totalQty})</h2>
                <a
                  href="#/products"
                  className="od-card__link"
                  onClick={(event) => {
                    event.preventDefault()
                    onNavigate?.('products', null, 'all')
                  }}
                >
                  Mua thêm sản phẩm
                </a>
              </div>

              <div className="od-items">
                {order.items.map((item, idx) => (
                  <div key={`${order.id}-item-${idx}`} className="od-item">
                    <div className="od-item__left">
                      <img src={item.image} alt={item.name} className="od-item__img" />
                      <div className="od-item__info">
                        <a
                          href={`#/products/${item.productId}`}
                          className="od-item__name"
                          onClick={(event) => {
                            event.preventDefault()
                            onViewDetail?.(item.productId)
                          }}
                        >
                          {item.name}
                        </a>
                        <p className="od-item__variant">{item.variant}</p>
                        <p className="od-item__qty tabular-nums">
                          {formatPrice(item.unitPrice || item.price)} × {item.quantity || 1}
                        </p>
                      </div>
                    </div>

                    <span className="od-item__total tabular-nums">
                      {formatPrice(item.price)}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {order.note && (
              <section className="od-note-card">
                <span className="material-symbols-outlined od-note-card__icon" aria-hidden="true">
                  sticky_note_2
                </span>
                <div className="od-note-card__content">
                  <h2 className="od-note-card__title">Ghi chú từ khách hàng</h2>
                  <p className="od-note-card__text">{order.note}</p>
                </div>
              </section>
            )}
          </div>

          {/* Right Column */}
          <aside className="od-right">
            <section className="od-card">
              <h2 className="od-card-title od-card-title--divided">Thông tin nhận hàng</h2>
              <div className="od-shipping">
                <p className="od-shipping__name">{order.recipient || '—'}</p>
                <p className="od-shipping__text tabular-nums">{order.phone || '—'}</p>
                <p className="od-shipping__text">
                  {order.address || '—'}
                </p>
              </div>
            </section>

            <section className="od-card">
              <h2 className="od-card-title od-card-title--divided">
                Thanh toán &amp; Tổng cộng
              </h2>

              <div className="od-breakdown">
                <div className="od-breakdown__row">
                  <span>Phương thức</span>
                  <strong>{order.paymentMethodShort || order.paymentLabel}</strong>
                </div>
                <div className="od-breakdown__row">
                  <span>Trạng thái</span>
                  <span className="od-pay-badge">
                    {order.status === 'cancelled'
                      ? 'Đã hủy'
                      : order.paymentStatus || 'Chưa thanh toán'}
                  </span>
                </div>
                <div className="od-breakdown__row">
                  <span>Tạm tính ({totalQty} sản phẩm)</span>
                  <span className="od-breakdown__val tabular-nums">
                    {formatPrice(order.subtotal ?? order.total)}
                  </span>
                </div>
                <div className="od-breakdown__row">
                  <span>Phí vận chuyển</span>
                  <strong className="od-breakdown__ship">
                    {order.shippingLabel || 'Miễn phí'}
                  </strong>
                </div>
                {order.discountAmount > 0 && (
                  <div className="od-breakdown__row">
                    <span>Giảm giá</span>
                    <strong className="od-breakdown__ship tabular-nums">
                      -{formatPrice(order.discountAmount)}
                    </strong>
                  </div>
                )}
              </div>

              <div className="od-total-row">
                <span>Tổng cộng</span>
                <strong className="tabular-nums">{formatPrice(order.total)}</strong>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </section>
  )
}

export default OrderDetailPage
