import { useState } from 'react'
import logoFooter from '../../assets/images/logo_footer.png'
import { ADMIN_NAV_ITEMS } from '../../data/adminNav'
import './AdminLayout.css'

function AdminLayout({
  activeTab = 'dashboard',
  currentUser = null,
  onSelectTab,
  onNavigateStorefront,
  onLogout,
  searchQuery = '',
  onSearchChange,
  headerAction = null,
  pageTitle = '',
  pageSubtitle = '',
  children,
}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  const currentNavItem =
    ADMIN_NAV_ITEMS.find((item) => item.id === activeTab) || ADMIN_NAV_ITEMS[0]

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
          <button
            type="button"
            aria-label="Thông báo"
            className="admin-notify-btn"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              notifications
            </span>
            <span className="admin-notify-btn__dot" aria-hidden="true" />
          </button>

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
    </div>
  )
}

export default AdminLayout
