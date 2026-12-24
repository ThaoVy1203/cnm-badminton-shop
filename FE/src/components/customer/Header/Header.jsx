import logoHeader from '../../../assets/images/logo_header.png'
import './Header.css'

function Header({
  activePage = 'home',
  cartCount = 0,
  searchQuery = '',
  onSearchChange,
  onSearchSubmit,
  onNavigate,
}) {
  const handleSubmit = (event) => {
    event.preventDefault()
    if (onSearchSubmit) {
      onSearchSubmit(searchQuery)
    }
  }

  const handleNavClick = (event, page, sectionId) => {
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
            <span>Khu vực: Tp.Đà Nẵng - Việt Nam</span>
          </span>
          <span className="utility-bar__item">
            <span className="material-symbols-outlined" aria-hidden="true">
              mail
            </span>
            <span>Email: goodmintonshop@gmail.com</span>
          </span>
          <span className="utility-bar__item">
            <span className="material-symbols-outlined" aria-hidden="true">
              call
            </span>
            <span>Hotline: 19000311</span>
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
              className="cart-btn"
              onClick={(event) => handleNavClick(event, 'cart')}
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                shopping_bag
              </span>
              <span className="cart-btn__badge tabular-nums" role="status">
                {cartCount}
              </span>
            </a>

            <a
              href="#/account"
              className="account-btn"
              onClick={(event) => handleNavClick(event, 'account')}
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                person
              </span>
              <span className="account-btn__label">Tài khoản</span>
            </a>
          </div>
        </div>
      </header>
    </>
  )
}

export default Header
