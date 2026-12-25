import { useMemo, useState } from 'react'
import './NotificationsPage.css'

const INITIAL_NOTIFICATIONS = [
  {
    id: 1,
    category: 'orders',
    categoryLabel: 'Đơn hàng',
    icon: 'local_shipping',
    time: '15 phút trước',
    title: 'Đơn hàng #GM-20261224 đang trên đường giao đến bạn',
    body: 'Vợt Yonex Astrox 77 Pro đã hoàn tất căng cước 11kg và bàn giao cho đơn vị vận chuyển. Dự kiến giao trong hôm nay.',
    linkLabel: 'Theo dõi đơn hàng',
    targetOrderId: 'GM-20261224',
    unread: true,
    iconStyle: 'primary',
  },
  {
    id: 2,
    category: 'payment',
    categoryLabel: 'Thanh toán',
    icon: 'payments',
    time: '35 phút trước',
    title: 'Thanh toán thành công đơn hàng #GM-20261218',
    body: 'Giao dịch trị giá 4.150.000₫ qua Stripe đã được xác nhận. Đơn hàng của bạn đang được chuẩn bị.',
    linkLabel: 'Xem chi tiết đơn hàng',
    targetOrderId: 'GM-20261218',
    unread: true,
    iconStyle: 'container',
  },
  {
    id: 3,
    category: 'orders',
    categoryLabel: 'Đơn hàng',
    icon: 'check_circle',
    time: '3 ngày trước',
    title: 'Đơn hàng #GM-20261129 đã giao thành công',
    body: 'Cảm ơn Nguyễn Minh Tuấn đã mua sắm tại Goodminton. Đừng quên đánh giá sản phẩm để nhận ưu đãi cho đơn hàng tiếp theo.',
    linkLabel: 'Xem lại đơn hàng',
    targetOrderId: 'GM-20261129',
    unread: false,
    iconStyle: 'muted',
  },
  {
    id: 4,
    category: 'payment',
    categoryLabel: 'Thanh toán',
    icon: 'receipt_long',
    time: '5 ngày trước',
    title: 'Thanh toán thành công đơn hàng #GM-20261129',
    body: 'Đơn hàng trị giá 2.530.000₫ đã được thanh toán hoàn tất khi nhận hàng (COD).',
    linkLabel: 'Xem lại đơn hàng',
    targetOrderId: 'GM-20261129',
    unread: false,
    iconStyle: 'muted',
  },
]

const FILTER_TABS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'unread', label: 'Chưa đọc' },
  { id: 'orders', label: 'Đơn hàng' },
  { id: 'payment', label: 'Thanh toán' },
]

function NotificationsPage({ onViewOrder }) {
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS)
  const [activeFilter, setActiveFilter] = useState('all')
  const [prefs, setPrefs] = useState({
    orderStatus: true,
    paymentConfirm: true,
  })
  const [prefsSaved, setPrefsSaved] = useState(false)

  const unreadCount = useMemo(
    () => notifications.filter((item) => item.unread).length,
    [notifications],
  )

  const visibleNotifications = useMemo(() => {
    return notifications.filter((item) => {
      if (activeFilter === 'all') return true
      if (activeFilter === 'unread') return item.unread
      return item.category === activeFilter
    })
  }, [notifications, activeFilter])

  const handleMarkRead = (id) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, unread: false } : item)),
    )
  }

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, unread: false })))
  }

  const handleSavePrefs = (event) => {
    event.preventDefault()
    setPrefsSaved(true)
    setTimeout(() => setPrefsSaved(false), 2500)
  }

  return (
    <section className="notif-section">
      <div className="container">
        {/* Page Title & Actions */}
        <div className="notif-head">
          <div className="notif-head__left">
            <h1 className="notif-head__title">Thông báo</h1>
            <span
              className={`notif-unread-pill tabular-nums ${unreadCount > 0 ? '' : 'notif-unread-pill--done'}`}
            >
              {unreadCount > 0 ? `${unreadCount} chưa đọc` : 'Đã đọc tất cả'}
            </span>
          </div>

          <button
            type="button"
            className="notif-mark-all-btn"
            onClick={handleMarkAllRead}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              done_all
            </span>
            <span>Đánh dấu tất cả đã đọc</span>
          </button>
        </div>

        <div className="notif-layout">
          {/* Left Column */}
          <div className="notif-main">
            <div className="notif-tabs" role="tablist" aria-label="Lọc thông báo">
              {FILTER_TABS.map((tab) => {
                const isActive = activeFilter === tab.id
                const label =
                  tab.id === 'all' ? `${tab.label} (${notifications.length})` : tab.label
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`notif-tab ${isActive ? 'notif-tab--active' : ''}`}
                    onClick={() => setActiveFilter(tab.id)}
                  >
                    {label}
                  </button>
                )
              })}
            </div>

            {visibleNotifications.length > 0 ? (
              <div className="notif-list">
                {visibleNotifications.map((item) => (
                  <article
                    key={item.id}
                    className={`notif-card ${item.unread ? 'notif-card--unread' : ''}`}
                  >
                    <span
                      className={`notif-card__icon notif-card__icon--${item.unread ? item.iconStyle : 'muted'}`}
                    >
                      <span className="material-symbols-outlined" aria-hidden="true">
                        {item.icon}
                      </span>
                    </span>

                    <div className="notif-card__content">
                      <div className="notif-card__top">
                        <div className="notif-card__meta">
                          <span
                            className={`notif-card__tag ${item.unread ? 'notif-card__tag--unread' : ''}`}
                          >
                            {item.categoryLabel}
                          </span>
                          <span className="notif-card__time tabular-nums">{item.time}</span>
                        </div>
                        {item.unread && (
                          <span className="notif-card__dot" aria-label="Chưa đọc" />
                        )}
                      </div>

                      <h2
                        className={`notif-card__title ${item.unread ? 'notif-card__title--unread' : ''}`}
                      >
                        {item.title}
                      </h2>

                      <p className="notif-card__body">{item.body}</p>

                      <div className="notif-card__actions">
                        <a
                          href={`#/orders/${item.targetOrderId}`}
                          className="notif-card__link"
                          onClick={(event) => {
                            event.preventDefault()
                            onViewOrder?.(item.targetOrderId)
                          }}
                        >
                          <span>{item.linkLabel}</span>
                          <span className="material-symbols-outlined" aria-hidden="true">
                            arrow_forward
                          </span>
                        </a>

                        {item.unread && (
                          <button
                            type="button"
                            className="notif-card__read-btn"
                            onClick={() => handleMarkRead(item.id)}
                          >
                            Đánh dấu đã đọc
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="notif-empty">
                <span className="material-symbols-outlined notif-empty__icon" aria-hidden="true">
                  notifications_off
                </span>
                <h2 className="notif-empty__title">Không có thông báo nào</h2>
                <p className="notif-empty__desc">Bạn đã xem hết thông báo trong mục này.</p>
              </div>
            )}
          </div>

          {/* Right Column: Notification Preferences */}
          <aside className="notif-prefs">
            <div className="notif-prefs__head">
              <h2 className="notif-prefs__title">Tùy chọn nhận thông báo</h2>
              <p className="notif-prefs__desc">
                Chọn loại cập nhật bạn muốn nhận qua tài khoản và email.
              </p>
            </div>

            <form className="notif-prefs__form" onSubmit={handleSavePrefs}>
              <label className="notif-pref-item">
                <div>
                  <p className="notif-pref-item__title">Trạng thái đơn hàng</p>
                  <p className="notif-pref-item__desc">
                    Xác nhận đơn, căng cước và giao hàng
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.orderStatus}
                  onChange={(event) =>
                    setPrefs((prev) => ({ ...prev, orderStatus: event.target.checked }))
                  }
                />
              </label>

              <label className="notif-pref-item">
                <div>
                  <p className="notif-pref-item__title">Xác nhận thanh toán</p>
                  <p className="notif-pref-item__desc">
                    Thông báo thanh toán Stripe và COD thành công
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.paymentConfirm}
                  onChange={(event) =>
                    setPrefs((prev) => ({ ...prev, paymentConfirm: event.target.checked }))
                  }
                />
              </label>

              <div className="notif-prefs__footer">
                <button type="submit" className="notif-prefs__submit">
                  Lưu tùy chọn
                </button>
                {prefsSaved && (
                  <p className="notif-prefs__saved" role="status">
                    Đã lưu cài đặt thông báo của bạn.
                  </p>
                )}
              </div>
            </form>
          </aside>
        </div>
      </div>
    </section>
  )
}

export default NotificationsPage
