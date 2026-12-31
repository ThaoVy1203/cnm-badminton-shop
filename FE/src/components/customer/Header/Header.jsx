import logoHeader from '../../../assets/images/logo_header.png'
import './Header.css'

function Header({
  activePage = 'home',
  cartCount = 0,
  searchQuery = '',
  currentUser = null,
  storeSettings = null,
  onSearchChange,
  onSearchSubmit,
  onNavigate,
  onNavigateAdmin,
  onLogout,
}) {
  const storeAddress = storeSettings?.address || '48 Cao Thắng, P.Hải Châu, TP.Đà Nẵng'
  const storeEmail = storeSettings?.email || 'goodmintonshop@gmail.com'
  const storeHotline = storeSettings?.hotline || '19000311'
  const handleSubmit = (event) => {
    event.preventDefault()
    if (onSearchSubmit) {
      onSearchSubmit(searchQuery)
    }
  }

  const handleNavClick = (event, page, sectionId) => {
    event.currentTarget?.blur()
    if (!onNavigate) return
    event.preventDefault()
    onNavigate(page, sectionId)
  }

  return (
    <>
      <div className="utility-bar">
        <div className="container utility-bar__inner">
          <span className="utility-bar__item">
            <span className="material-symbols-outlined" aria-hidden="true">
              location_on
            </span>
            <span>{storeAddress}</span>
          </span>
          <span className="utility-bar__item">
            <span className="material-symbols-outlined" aria-hidden="true">
              mail
            </span>
            <span>Email: {storeEmail}</span>
          </span>
          <span className="utility-bar__item">
            <span className="material-symbols-outlined" aria-hidden="true">
              call
            </span>
            <span>Hotline: {storeHotline}</span>
          </span>
        </div>
      </div>

      <header className="site-header">
        <div className="container site-header__inner">
          <a
            href="#/home"
            className="brand-link"
            onClick={(event) => handleNavClick(event, 'home')}
          >
            <img src={logoHeader} alt="Logo Goodminton" className="brand-link__logo" />
            <div className="brand-link__text">
              <span className="brand-link__name">Goodminton</span>
              <span className="brand-link__tagline">Badminton Store</span>
            </div>
          </a>

          <nav className="main-nav" aria-label="Điều hướng chính">
            <a
              href="#/home"
              className={`main-nav__link ${activePage === 'home' ? 'main-nav__link--active' : ''}`}
              onClick={(event) => handleNavClick(event, 'home')}
            >
              Trang chủ
            </a>
            <a
              href="#/categories"
              className={`main-nav__link ${activePage === 'categories' ? 'main-nav__link--active' : ''}`}
              onClick={(event) => handleNavClick(event, 'categories')}
            >
              Danh mục
            </a>
            <a
              href="#/products"
              className={`main-nav__link ${activePage === 'products' ? 'main-nav__link--active' : ''}`}
              onClick={(event) => handleNavClick(event, 'products')}
            >
              Sản phẩm
            </a>
            <a
              href="#/about"
              className={`main-nav__link ${activePage === 'about' ? 'main-nav__link--active' : ''}`}
              onClick={(event) => handleNavClick(event, 'about')}
            >
              Giới thiệu
            </a>
          </nav>

          <div className="header-actions">
            <form className="search-bar" role="search" onSubmit={handleSubmit}>
              <input
                type="search"
                aria-label="Tìm kiếm sản phẩm"
                maxLength={255}
                placeholder="Tìm vợt, giày, phụ kiện..."
                value={searchQuery}
                onChange={(event) => onSearchChange?.(event.target.value)}
                className="search-bar__input"
              />
              <button type="submit" aria-label="Tìm kiếm" className="search-bar__btn">
                <span className="material-symbols-outlined" aria-hidden="true">
                  search
                </span>
              </button>
            </form>

            <a
              href="#/cart"
              aria-label="Giỏ hàng"
              className={`cart-btn ${activePage === 'cart' ? 'cart-btn--active' : ''}`}
              onClick={(event) => handleNavClick(event, 'cart')}
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                shopping_bag
              </span>
              <span className="cart-btn__badge tabular-nums" role="status">
                {cartCount}
              </span>
            </a>

            <div className="account-menu">
              <a
                href={currentUser ? '#/profile' : '#/login'}
                className="account-btn"
                onClick={(event) => handleNavClick(event, currentUser ? 'profile' : 'login')}
                aria-haspopup="menu"
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  person
                </span>
                <span className="account-btn__label">
                  {currentUser ? currentUser.username : 'Tài khoản'}
                </span>
              </a>

              <div
                className={`account-dropdown-wrap ${currentUser ? 'account-dropdown-wrap--wide' : ''}`}
                role="menu"
                aria-label="Menu tài khoản"
              >
                {currentUser ? (
                  <div className="account-dropdown">
                    <div className="account-dropdown__user">
                      <p
                        className="account-dropdown__email"
                        title={currentUser.email || currentUser.username}
                      >
                        {currentUser.email || currentUser.username}
                      </p>
                    </div>

                    <a
                      href="#/profile"
                      role="menuitem"
                      className="account-dropdown__item"
                      onClick={(event) => handleNavClick(event, 'profile')}
                    >
                      <span className="material-symbols-outlined" aria-hidden="true">
                        badge
                      </span>
                      <span>Thông tin cá nhân</span>
                    </a>
                    <a
                      href="#/orders"
                      role="menuitem"
                      className="account-dropdown__item"
                      onClick={(event) => handleNavClick(event, 'orders')}
                    >
                      <span className="material-symbols-outlined" aria-hidden="true">
                        receipt_long
                      </span>
                      <span>Quản lý đơn hàng</span>
                    </a>
                    <a
                      href="#/notifications"
                      role="menuitem"
                      className="account-dropdown__item"
                      onClick={(event) => handleNavClick(event, 'notifications')}
                    >
                      <span className="material-symbols-outlined" aria-hidden="true">
                        notifications
                      </span>
                      <span>Thông báo</span>
                    </a>

                    {currentUser.role === 'admin' && (
                      <a
                        href="#/admin"
                        role="menuitem"
                        className="account-dropdown__item"
                        onClick={(event) => {
                          event.currentTarget?.blur()
                          if (!onNavigateAdmin) return
                          event.preventDefault()
                          onNavigateAdmin('dashboard')
                        }}
                      >
                        <span className="material-symbols-outlined" aria-hidden="true">
                          admin_panel_settings
                        </span>
                        <span>Trang quản trị</span>
                      </a>
                    )}

                    <div className="account-dropdown__divider" />

                    <button
                      type="button"
                      role="menuitem"
                      className="account-dropdown__item account-dropdown__item--danger"
                      onClick={(event) => {
                        event.currentTarget.blur()
                        onLogout?.()
                      }}
                    >
                      <span className="material-symbols-outlined" aria-hidden="true">
                        logout
                      </span>
                      <span>Đăng xuất</span>
                    </button>
                  </div>
                ) : (
                  <div className="account-dropdown">
                    <a
                      href="#/login"
                      role="menuitem"
                      className="account-dropdown__item"
                      onClick={(event) => handleNavClick(event, 'login')}
                    >
                      <span className="material-symbols-outlined" aria-hidden="true">
                        login
                      </span>
                      <span>Đăng nhập</span>
                    </a>
                    <a
                      href="#/register"
                      role="menuitem"
                      className="account-dropdown__item"
                      onClick={(event) => handleNavClick(event, 'register')}
                    >
                      <span className="material-symbols-outlined" aria-hidden="true">
                        person_add
                      </span>
                      <span>Đăng ký</span>
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>
    </>
  )
}

export default Header
