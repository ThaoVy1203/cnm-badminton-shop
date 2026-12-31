import { useMemo, useState } from 'react'
import { ORDER_STATUS_META, ORDER_TABS } from '../../../data/orders'
import { formatPrice } from '../../../data/products'
import './OrdersPage.css'

function OrdersPage({
  orders,
  isLoading = false,
  onCancelOrder,
  onReorder,
  onNavigate,
  onViewOrder,
}) {
  const [activeStatus, setActiveStatus] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')

  const statusCounts = useMemo(() => {
    const counts = {
      all: orders.length,
      pending: 0,
      confirmed: 0,
      shipping: 0,
      completed: 0,
      cancelled: 0,
    }
    orders.forEach((order) => {
      if (counts[order.status] !== undefined) {
        counts[order.status] += 1
      }
    })
    return counts
  }, [orders])

  const visibleOrders = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase()
    return orders.filter((order) => {
      const matchesStatus = activeStatus === 'all' || order.status === activeStatus
      const matchesSearch =
        !keyword ||
        order.id.toLowerCase().includes(keyword) ||
        order.items.some((item) => item.name.toLowerCase().includes(keyword))
      return matchesStatus && matchesSearch
    })
  }, [orders, activeStatus, searchQuery])

  return (
    <section className="orders-section">
      <div className="container">
        {/* Page Header & Search */}
        <div className="orders-head">
          <div className="orders-head__title-group">
            <h1 className="orders-head__title">Quản lý đơn hàng</h1>
            <span className="orders-head__count tabular-nums">
              ({orders.length} đơn hàng)
            </span>
          </div>

          <div className="orders-search">
            <span className="material-symbols-outlined orders-search__icon" aria-hidden="true">
              search
            </span>
            <input
              type="search"
              aria-label="Tìm theo mã đơn hoặc tên sản phẩm"
              placeholder="Tìm mã đơn hoặc sản phẩm..."
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              className="orders-search__input"
            />
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="orders-tabs" role="tablist" aria-label="Lọc theo trạng thái đơn hàng">
          {ORDER_TABS.map((tab) => {
            const isActive = activeStatus === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`orders-tab ${isActive ? 'orders-tab--active' : ''}`}
                onClick={() => setActiveStatus(tab.id)}
              >
                <span>{tab.label}</span>
                <span className="tabular-nums">({statusCounts[tab.id]})</span>
              </button>
            )
          })}
        </div>

        {/* Orders List */}
        {isLoading ? (
          <div className="orders-empty">
            <p className="orders-empty__title">Đang tải danh sách đơn hàng...</p>
          </div>
        ) : visibleOrders.length > 0 ? (
          <div className="orders-list">
            {visibleOrders.map((order) => {
              const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending

              return (
                <article key={order.id} className="order-card">
                  {/* Top Bar */}
                  <div className="order-card__head">
                    <div className="order-card__meta">
                      <a
                        href={`#/orders/${order.id}`}
                        className="order-card__code"
                        onClick={(event) => {
                          event.preventDefault()
                          onViewOrder?.(order.id)
                        }}
                      >
                        #{order.id}
                      </a>
                      <span className="order-card__date tabular-nums">{order.date}</span>
                      <span className="order-card__payment">{order.paymentLabel}</span>
                    </div>

                    <span className={`order-status order-status--${order.status}`}>
                      <span className="material-symbols-outlined" aria-hidden="true">
                        {meta.icon}
                      </span>
                      <span>{meta.label}</span>
                    </span>
                  </div>

                  {/* Items */}
                  <div className="order-card__items">
                    {order.items.map((item, idx) => (
                      <div key={`${order.id}-${idx}`} className="order-item">
                        <div className="order-item__left">
                          <img
                            src={item.image}
                            alt={item.name}
                            className="order-item__img"
                          />
                          <div className="order-item__info">
                            <p className="order-item__name">{item.name}</p>
                            <p className="order-item__variant">{item.variant} · SL {item.quantity}</p>
                          </div>
                        </div>
                        <span className="order-item__price tabular-nums">
                          {formatPrice(item.price)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Footer */}
                  <div className="order-card__footer">
                    <p className="order-card__note">{order.footerNote}</p>

                    <div className="order-card__summary">
                      <div className="order-card__total">
                        <span>Tổng cộng:</span>
                        <strong
                          className={`tabular-nums ${order.status === 'cancelled' ? 'order-card__total--muted' : ''}`}
                        >
                          {formatPrice(order.total)}
                        </strong>
                      </div>

                      <div className="order-card__actions">
                        {order.canCancel && (
                          <button
                            type="button"
                            className="order-btn order-btn--danger"
                            onClick={() => onCancelOrder?.(order.id)}
                          >
                            Hủy đơn
                          </button>
                        )}

                        {order.status === 'pending' ||
                        order.status === 'confirmed' ||
                        order.status === 'shipping' ? (
                          <button
                            type="button"
                            className="order-btn order-btn--primary"
                            onClick={() => onViewOrder?.(order.id)}
                          >
                            {order.detailButtonLabel || 'Xem chi tiết'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="order-btn order-btn--secondary"
                            onClick={() => onReorder?.(order)}
                          >
                            Mua lại
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        ) : (
          <div className="orders-empty">
            <span className="material-symbols-outlined orders-empty__icon" aria-hidden="true">
              receipt_long
            </span>
            <p className="orders-empty__title">Không tìm thấy đơn hàng phù hợp</p>
            <a
              href="#/products"
              className="orders-empty__btn"
              onClick={(event) => {
                event.preventDefault()
                onNavigate?.('products', null, 'all')
              }}
            >
              Khám phá sản phẩm
            </a>
          </div>
        )}
      </div>
    </section>
  )
}

export default OrdersPage
