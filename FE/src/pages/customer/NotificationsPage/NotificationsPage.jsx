import { useEffect, useMemo, useState } from 'react'
import {
  getCustomerNotificationsApi,
  markAllCustomerNotificationsReadApi,
  markCustomerNotificationReadApi,
  updateCustomerNotificationPrefsApi,
} from '../../../api/customerApi'
import './NotificationsPage.css'

const FILTER_TABS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'unread', label: 'Chưa đọc' },
  { id: 'orders', label: 'Đơn hàng' },
  { id: 'payment', label: 'Thanh toán' },
  { id: 'reviews', label: 'Đánh giá' },
]

const CATEGORY_META = {
  orders: { label: 'Đơn hàng', icon: 'local_shipping', iconStyle: 'primary' },
  payment: { label: 'Thanh toán', icon: 'payments', iconStyle: 'container' },
  reviews: { label: 'Đánh giá', icon: 'star_rate', iconStyle: 'primary' },
}

function formatRelativeTime(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''
  const diffMin = Math.floor((Date.now() - date.getTime()) / 60000)
  if (diffMin < 1) return 'Vừa xong'
  if (diffMin < 60) return `${diffMin} phút trước`
  const diffHours = Math.floor(diffMin / 60)
  if (diffHours < 24) return `${diffHours} giờ trước`
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays < 7) return `${diffDays} ngày trước`
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function NotificationsPage({ onViewOrder, onViewProduct }) {
  const [notifications, setNotifications] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [activeFilter, setActiveFilter] = useState('all')
  const [prefs, setPrefs] = useState({
    orderStatus: true,
    paymentConfirm: true,
  })
  const [isSavingPrefs, setIsSavingPrefs] = useState(false)
  const [prefsSaved, setPrefsSaved] = useState(false)

  useEffect(() => {
    let active = true
    getCustomerNotificationsApi()
      .then((res) => {
        if (!active) return
        setNotifications(res.items || [])
        setPrefs({
          orderStatus: Boolean(res.preferences?.order_status ?? true),
          paymentConfirm: Boolean(res.preferences?.payment_confirm ?? true),
        })
        setErrorMessage('')
      })
      .catch(() => {
        if (!active) return
        setErrorMessage('Không thể tải danh sách thông báo.')
      })
      .finally(() => {
        if (!active) return
        setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.is_read).length,
    [notifications],
  )

  const visibleNotifications = useMemo(() => {
    return notifications.filter((item) => {
      if (activeFilter === 'all') return true
      if (activeFilter === 'unread') return !item.is_read
      return item.category === activeFilter
    })
  }, [notifications, activeFilter])

  const handleMarkRead = async (id) => {
    try {
      await markCustomerNotificationReadApi(id)
      setNotifications((prev) =>
        prev.map((item) => (item.id === id ? { ...item, is_read: true } : item)),
      )
    } catch {
      // Giữ trạng thái hiện tại nếu lỗi mạng
    }
  }

  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return
    try {
      await markAllCustomerNotificationsReadApi()
      setNotifications((prev) => prev.map((item) => ({ ...item, is_read: true })))
    } catch {
      // Giữ trạng thái hiện tại nếu lỗi mạng
    }
  }

  const handleOpenTarget = async (item) => {
    if (!item.is_read) {
      handleMarkRead(item.id)
    }
    if (item.target_order_code) {
      onViewOrder?.(item.target_order_code)
    } else if (item.target_product_id) {
      onViewProduct?.(item.target_product_id)
    }
  }

  const handleSavePrefs = async (event) => {
    event.preventDefault()
    if (isSavingPrefs) return
    setIsSavingPrefs(true)
    setPrefsSaved(false)
    try {
      const res = await updateCustomerNotificationPrefsApi(prefs)
      setPrefs({
        orderStatus: Boolean(res.preferences.order_status),
        paymentConfirm: Boolean(res.preferences.payment_confirm),
      })
      setPrefsSaved(true)
      setTimeout(() => setPrefsSaved(false), 2500)
    } catch {
      setErrorMessage('Không thể lưu tùy chọn thông báo.')
    } finally {
      setIsSavingPrefs(false)
    }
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
            disabled={unreadCount === 0}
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

            {isLoading ? (
              <div className="notif-empty">
                <p className="notif-empty__desc">Đang tải thông báo...</p>
              </div>
            ) : errorMessage ? (
              <div className="notif-empty">
                <p className="notif-empty__desc">{errorMessage}</p>
              </div>
            ) : visibleNotifications.length > 0 ? (
              <div className="notif-list">
                {visibleNotifications.map((item) => {
                  const unread = !item.is_read
                  const meta = CATEGORY_META[item.category] || CATEGORY_META.orders
                  const hasTarget = Boolean(item.target_order_code || item.target_product_id)
                  const linkLabel = item.target_order_code
                    ? 'Xem chi tiết đơn hàng'
                    : item.target_product_id
                      ? 'Xem sản phẩm'
                      : ''
                  const linkHref = item.target_order_code
                    ? `#/orders/${item.target_order_code}`
                    : item.target_product_id
                      ? `#/products/${item.target_product_id}`
                      : '#/'

                  return (
                    <article
                      key={item.id}
                      className={`notif-card ${unread ? 'notif-card--unread' : ''}`}
                    >
                      <span
                        className={`notif-card__icon notif-card__icon--${unread ? meta.iconStyle : 'muted'}`}
                      >
                        <span className="material-symbols-outlined" aria-hidden="true">
                          {meta.icon}
                        </span>
                      </span>

                      <div className="notif-card__content">
                        <div className="notif-card__top">
                          <div className="notif-card__meta">
                            <span
                              className={`notif-card__tag ${unread ? 'notif-card__tag--unread' : ''}`}
                            >
                              {meta.label}
                            </span>
                            <span className="notif-card__time tabular-nums">
                              {formatRelativeTime(item.created_at)}
                            </span>
                          </div>
                          {unread && (
                            <span className="notif-card__dot" aria-label="Chưa đọc" />
                          )}
                        </div>

                        <h2
                          className={`notif-card__title ${unread ? 'notif-card__title--unread' : ''}`}
                        >
                          {item.title}
                        </h2>

                        <p className="notif-card__body">{item.body}</p>

                        <div className="notif-card__actions">
                          {hasTarget && (
                            <a
                              href={linkHref}
                              className="notif-card__link"
                              onClick={(event) => {
                                event.preventDefault()
                                handleOpenTarget(item)
                              }}
                            >
                              <span>{linkLabel}</span>
                              <span className="material-symbols-outlined" aria-hidden="true">
                                arrow_forward
                              </span>
                            </a>
                          )}

                          {unread && (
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
                  )
                })}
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
                Chọn loại cập nhật bạn muốn nhận khi quản trị viên xử lý đơn hàng và thanh toán.
              </p>
            </div>

            <form className="notif-prefs__form" onSubmit={handleSavePrefs}>
              <label className="notif-pref-item">
                <div>
                  <p className="notif-pref-item__title">Trạng thái đơn hàng</p>
                  <p className="notif-pref-item__desc">
                    Xác nhận đơn, căng cước, vận chuyển và hủy đơn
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
                    Thông báo xác nhận COD, Stripe và hoàn tiền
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
                <button
                  type="submit"
                  className="notif-prefs__submit"
                  disabled={isSavingPrefs}
                >
                  {isSavingPrefs ? 'Đang lưu...' : 'Lưu tùy chọn'}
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
