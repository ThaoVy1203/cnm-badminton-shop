import { useCallback, useEffect, useRef, useState } from 'react'
import {
  deleteAdminNotificationApi,
  getAdminNotificationsApi,
  markAdminNotificationReadApi,
  markAllAdminNotificationsReadApi,
} from '../../api/adminApi'
import logoFooter from '../../assets/images/logo_footer.png'
import Toast from '../../components/common/Toast/Toast'
import { ADMIN_NAV_ITEMS } from '../../data/adminNav'
import './AdminLayout.css'

const NOTIFICATION_ICON = {
  order_new: 'shopping_bag',
  order_cancelled: 'cancel',
  review_new: 'star_rate',
  low_stock: 'warning',
  system: 'campaign',
}

function formatNotificationTime(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''
  const diffMinutes = Math.floor((Date.now() - date.getTime()) / 60000)
  if (diffMinutes < 1) return 'Vừa xong'
  if (diffMinutes < 60) return `${diffMinutes} phút trước`
  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours} giờ trước`
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function AdminLayout({
  activeTab = 'dashboard',
  currentUser = null,
  onSelectTab,
  onNavigateNotification,
  onNavigateStorefront,
  onLogout,
  searchQuery = '',
  onSearchChange,
  headerAction = null,
  pageTitle = '',
  pageSubtitle = '',
  toastMessage = '',
  toastType = 'success',
  onDismissToast,
  children,
}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [isNotifyOpen, setIsNotifyOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [isLoadingNotify, setIsLoadingNotify] = useState(false)
  const notifyWrapRef = useRef(null)

  const currentNavItem =
    ADMIN_NAV_ITEMS.find((item) => item.id === activeTab) || ADMIN_NAV_ITEMS[0]

  const fetchNotifications = useCallback(async () => {
    setIsLoadingNotify(true)
    try {
      const res = await getAdminNotificationsApi({ limit: 20 })
      setNotifications(res.items || [])
      setUnreadCount(res.unreadCount || 0)
    } catch {
      // Giữ trạng thái hiện tại nếu mất mạng tạm thời
    } finally {
      setIsLoadingNotify(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    getAdminNotificationsApi({ limit: 20 })
      .then((res) => {
        if (!active) return
        setNotifications(res.items || [])
        setUnreadCount(res.unreadCount || 0)
      })
      .catch(() => {
        // Giữ trạng thái hiện tại nếu mất mạng tạm thời
      })

    return () => {
      active = false
    }
  }, [activeTab])

  useEffect(() => {
    if (!isNotifyOpen) return

    const handleClickOutside = (event) => {
      if (notifyWrapRef.current && !notifyWrapRef.current.contains(event.target)) {
        setIsNotifyOpen(false)
      }
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsNotifyOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isNotifyOpen])

  const handleToggleNotify = () => {
    const nextOpen = !isNotifyOpen
    setIsNotifyOpen(nextOpen)
    if (nextOpen) {
      fetchNotifications()
    }
  }

  const handleClickNotification = async (item) => {
    if (!item.is_read) {
      try {
        const res = await markAdminNotificationReadApi(item.id)
        setNotifications((prev) =>
          prev.map((row) => (row.id === item.id ? { ...row, is_read: true } : row)),
        )
        setUnreadCount(res.unreadCount)
      } catch {
        // Tiếp tục điều hướng ngay cả khi đánh dấu lỗi
      }
    }

    setIsNotifyOpen(false)
    if (onNavigateNotification) {
      onNavigateNotification(item.target_tab || 'dashboard', item.target_sub_path || '')
    } else if (item.target_tab) {
      onSelectTab?.(item.target_tab)
    }
  }

  const handleMarkAllRead = async () => {
    try {
      await markAllAdminNotificationsReadApi()
      setNotifications((prev) => prev.map((row) => ({ ...row, is_read: true })))
      setUnreadCount(0)
    } catch {
      // Bỏ qua lỗi mạng tạm thời
    }
  }

  const handleDeleteNotification = async (event, itemId) => {
    event.stopPropagation()
    try {
      const res = await deleteAdminNotificationApi(itemId)
      setNotifications((prev) => prev.filter((row) => row.id !== itemId))
      setUnreadCount(res.unreadCount)
    } catch {
      // Bỏ qua lỗi mạng tạm thời
    }
  }

  const handleSelectNav = (tabId) => {
    onSelectTab?.(tabId)
    setIsSidebarOpen(false)
  }

  return (
    <div className="admin-layout">
      <header className="admin-header">
        <div className="admin-header__left">
          <button
            type="button"
            className="admin-header__menu-btn"
            aria-label={isSidebarOpen ? 'Đóng menu quản trị' : 'Mở menu quản trị'}
            aria-expanded={isSidebarOpen}
            onClick={() => setIsSidebarOpen((prev) => !prev)}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              {isSidebarOpen ? 'close' : 'menu'}
            </span>
          </button>

          <a
            href="#/admin"
            className="admin-brand"
            onClick={(event) => {
              event.preventDefault()
              handleSelectNav('dashboard')
            }}
          >
            <img src={logoFooter} alt="Logo Goodminton" className="admin-brand__logo" />
            <div className="admin-brand__text">
              <span className="admin-brand__name">Goodminton</span>
              <span className="admin-brand__tagline">Badminton Store</span>
            </div>
          </a>

          <span className="admin-header__badge">Admin Portal</span>
        </div>

        <div className="admin-header__right">
          <div className="admin-notify-wrap" ref={notifyWrapRef}>
            <button
              type="button"
              aria-label={`Thông báo${unreadCount > 0 ? ` (${unreadCount} chưa đọc)` : ''}`}
              aria-expanded={isNotifyOpen}
              className="admin-notify-btn"
              onClick={handleToggleNotify}
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                notifications
              </span>
              {unreadCount > 0 && (
                <span className="admin-notify-btn__badge" aria-hidden="true">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {isNotifyOpen && (
              <div className="admin-notify-panel" role="dialog" aria-label="Thông báo quản trị">
                <div className="admin-notify-panel__head">
                  <div>
                    <p className="admin-notify-panel__title">Thông báo quản trị</p>
                    <p className="admin-notify-panel__sub">
                      {unreadCount > 0 ? `${unreadCount} thông báo chưa đọc` : 'Đã đọc tất cả'}
                    </p>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      className="admin-notify-panel__readall"
                      onClick={handleMarkAllRead}
                    >
                      Đánh dấu đã đọc
                    </button>
                  )}
                </div>

                <div className="admin-notify-panel__list">
                  {isLoadingNotify && notifications.length === 0 ? (
                    <p className="admin-notify-panel__empty">Đang tải thông báo...</p>
                  ) : notifications.length === 0 ? (
                    <p className="admin-notify-panel__empty">Chưa có thông báo nào.</p>
                  ) : (
                    notifications.map((item) => (
                      <div
                        key={item.id}
                        role="button"
                        tabIndex={0}
                        className={`admin-notify-item ${item.is_read ? '' : 'admin-notify-item--unread'}`}
                        onClick={() => handleClickNotification(item)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault()
                            handleClickNotification(item)
                          }
                        }}
                      >
                        <span className="admin-notify-item__icon" aria-hidden="true">
                          <span className="material-symbols-outlined">
                            {NOTIFICATION_ICON[item.type] || 'notifications'}
                          </span>
                        </span>
                        <div className="admin-notify-item__body">
                          <p className="admin-notify-item__title">{item.title}</p>
                          <p className="admin-notify-item__msg">{item.message}</p>
                          <span className="admin-notify-item__time">
                            {formatNotificationTime(item.created_at)}
                          </span>
                        </div>
                        <button
                          type="button"
                          className="admin-notify-item__del"
                          aria-label="Xóa thông báo"
                          onClick={(event) => handleDeleteNotification(event, item.id)}
                        >
                          <span className="material-symbols-outlined" aria-hidden="true">
                            close
                          </span>
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="admin-profile">
            <span className="admin-profile__avatar" aria-hidden="true">
              AD
            </span>
            <div className="admin-profile__info">
              <p className="admin-profile__role">
                {currentUser?.name || 'Quản trị viên'}
              </p>
              <p className="admin-profile__email">
                {currentUser?.email || 'admin@goodminton.vn'}
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="admin-body">
        {isSidebarOpen && (
          <div
            className="admin-sidebar-backdrop"
            aria-hidden="true"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}

        <aside
          aria-label="Menu quản trị"
          className={`admin-sidebar ${isSidebarOpen ? 'admin-sidebar--open' : ''}`}
        >
          <nav className="admin-nav">
            {ADMIN_NAV_ITEMS.map((item) => {
              const isActive = item.id === activeTab
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectNav(item.id)}
                  className={`admin-nav__btn ${isActive ? 'admin-nav__btn--active' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <span className="material-symbols-outlined admin-nav__icon" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </button>
              )
            })}
          </nav>

          <div className="admin-sidebar__footer">
            <a
              href="#/home"
              className="admin-storefront-link"
              onClick={(event) => {
                if (!onNavigateStorefront) return
                event.preventDefault()
                onNavigateStorefront()
              }}
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                storefront
              </span>
              <span>Xem trang bán hàng</span>
            </a>

            {onLogout && (
              <button
                type="button"
                className="admin-storefront-link"
                style={{ width: '100%', background: 'transparent', border: 0, cursor: 'pointer', fontFamily: 'inherit', marginTop: '4px' }}
                onClick={onLogout}
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  logout
                </span>
                <span>Đăng xuất</span>
              </button>
            )}
          </div>
        </aside>

        <div className="admin-workspace">
          <div className="admin-page-head">
            <div>
              <h1 className="admin-page-head__title">
                {pageTitle || currentNavItem.title}
              </h1>
              {(pageSubtitle !== undefined ? pageSubtitle : currentNavItem.subtitle) && (
                <p className="admin-page-head__subtitle">
                  {pageTitle ? pageSubtitle : currentNavItem.subtitle}
                </p>
              )}
            </div>

            {headerAction ? (
              headerAction
            ) : (
              <label className="admin-search" aria-label="Tìm nhanh">
                <span className="material-symbols-outlined admin-search__icon" aria-hidden="true">
                  search
                </span>
                <input
                  type="search"
                  placeholder="Tìm mã đơn, sản phẩm..."
                  value={searchQuery}
                  onChange={(event) => onSearchChange?.(event.target.value)}
                  className="admin-search__input"
                />
              </label>
            )}
          </div>

          <main className="admin-main">{children}</main>
        </div>
      </div>
      <Toast message={toastMessage} type={toastType} onClose={onDismissToast} />
    </div>
  )
}

export default AdminLayout
