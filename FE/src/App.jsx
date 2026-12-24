import { useCallback, useEffect, useRef, useState } from 'react'
import CustomerLayout from './layouts/CustomerLayout/CustomerLayout'
import AboutPage from './pages/customer/AboutPage/AboutPage'
import CategoriesPage from './pages/customer/CategoriesPage/CategoriesPage'
import HomePage from './pages/customer/HomePage/HomePage'
import ProductsPage from './pages/customer/ProductsPage/ProductsPage'
import './App.css'

function getRouteFromHash() {
  const hash = window.location.hash
  if (hash.startsWith('#/categories')) {
    return { page: 'categories', category: 'all' }
  }
  if (hash.startsWith('#/products')) {
    const queryIndex = hash.indexOf('?')
    const params = new URLSearchParams(queryIndex !== -1 ? hash.slice(queryIndex + 1) : '')
    return {
      page: 'products',
      category: params.get('category') || 'all',
    }
  }
  if (hash.startsWith('#/about')) {
    return { page: 'about', category: 'all' }
  }
  if (hash.startsWith('#/cart')) {
    return { page: 'cart', category: 'all' }
  }
  if (hash.startsWith('#/account')) {
    return { page: 'account', category: 'all' }
  }
  return { page: 'home', category: 'all' }
}

function buildHash(page, category = 'all') {
  if (page === 'categories') return '#/categories'
  if (page === 'products') {
    return category && category !== 'all' ? `#/products?category=${category}` : '#/products'
  }
  if (page === 'about') return '#/about'
  if (page === 'cart') return '#/cart'
  if (page === 'account') return '#/account'
  return '#/home'
}

function PendingPageNotice({ title, description, onNavigate }) {
  return (
    <section className="pending-page">
      <div className="container pending-page__card">
        <span className="material-symbols-outlined pending-page__icon" aria-hidden="true">
          construction
        </span>
        <h1 className="pending-page__title">{title}</h1>
        <p className="pending-page__desc">{description}</p>
        <div className="pending-page__actions">
          <a
            href="#/home"
            className="pending-page__btn pending-page__btn--primary"
            onClick={(event) => {
              event.preventDefault()
              onNavigate('home')
            }}
          >
            Về trang chủ
          </a>
          <a
            href="#/products"
            className="pending-page__btn pending-page__btn--secondary"
            onClick={(event) => {
              event.preventDefault()
              onNavigate('products', null, 'all')
            }}
          >
            Xem sản phẩm
          </a>
        </div>
      </div>
    </section>
  )
}

function App() {
  const [route, setRoute] = useState(getRouteFromHash)
  const [cartCount, setCartCount] = useState(2)
  const [toastMessage, setToastMessage] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [isChatOpen, setIsChatOpen] = useState(false)
  const toastTimerRef = useRef(null)

  useEffect(() => {
    const syncRouteFromUrl = () => {
      // Bỏ qua anchor nội bộ (vd: #bestsellers, #footer) để không làm nhảy trang
      const hash = window.location.hash
      if (hash && !hash.startsWith('#/')) return
      setRoute(getRouteFromHash())
    }
    window.addEventListener('hashchange', syncRouteFromUrl)
    window.addEventListener('popstate', syncRouteFromUrl)
    return () => {
      window.removeEventListener('hashchange', syncRouteFromUrl)
      window.removeEventListener('popstate', syncRouteFromUrl)
    }
  }, [])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current)
      }
    }
  }, [])

  const handleNavigate = useCallback((page, sectionId, category = 'all') => {
    const nextHash = buildHash(page, category)
    setRoute({ page, category })

    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash)
    }

    if (sectionId) {
      requestAnimationFrame(() => {
        const target = document.getElementById(sectionId)
        if (target) {
          target.scrollIntoView({ behavior: 'smooth' })
        }
      })
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
    }
  }, [])

  const handleAddToCart = useCallback((product) => {
    setCartCount((count) => count + 1)
    setToastMessage(`Đã thêm "${product.shortName}" vào giỏ`)

    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current)
    }

    toastTimerRef.current = setTimeout(() => {
      setToastMessage('')
    }, 2500)
  }, [])

  const handleSearchSubmit = useCallback(() => {
    if (route.page === 'home') {
      const section = document.getElementById('bestsellers')
      if (section) {
        section.scrollIntoView({ behavior: 'smooth' })
      }
    } else if (route.page !== 'categories' && route.page !== 'products') {
      handleNavigate('products', null, 'all')
    }
  }, [route.page, handleNavigate])

  // Sau này khi cài react-router-dom, sẽ khai báo các route tại đây:
  // /                   -> CustomerLayout > HomePage
  // /categories         -> CustomerLayout > CategoriesPage
  // /products           -> CustomerLayout > ProductsPage
  // /products/:id       -> CustomerLayout > ProductDetailPage
  // /about              -> CustomerLayout > AboutPage
  // /cart               -> CustomerLayout > CartPage
  // /checkout           -> CustomerLayout > CheckoutPage
  // /login, /register   -> auth/LoginPage, auth/RegisterPage
  // /admin/...          -> AdminLayout > DashboardPage, ProductManagePage, ...
  return (
    <CustomerLayout
      activePage={route.page}
      cartCount={cartCount}
      toastMessage={toastMessage}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      onSearchSubmit={handleSearchSubmit}
      onNavigate={handleNavigate}
      isChatOpen={isChatOpen}
      onSetChatOpen={setIsChatOpen}
    >
      {route.page === 'categories' && (
        <CategoriesPage
          searchQuery={searchQuery}
          onClearSearch={() => setSearchQuery('')}
          onNavigate={handleNavigate}
          onOpenChat={() => setIsChatOpen(true)}
        />
      )}

      {route.page === 'products' && (
        <ProductsPage
          activeCategory={route.category}
          onCategoryChange={(category) => handleNavigate('products', null, category)}
          searchQuery={searchQuery}
          onClearSearch={() => setSearchQuery('')}
          onAddToCart={handleAddToCart}
        />
      )}

      {route.page === 'about' && <AboutPage onNavigate={handleNavigate} />}

      {route.page === 'cart' && (
        <PendingPageNotice
          title="Giỏ hàng"
          description={`Hiện bạn đang có ${cartCount} sản phẩm trong giỏ (giao diện chi tiết trang Giỏ hàng đang chờ thiết kế).`}
          onNavigate={handleNavigate}
        />
      )}

      {route.page === 'account' && (
        <PendingPageNotice
          title="Tài khoản"
          description="Giao diện trang Đăng nhập / Tài khoản đang chờ thiết kế."
          onNavigate={handleNavigate}
        />
      )}

      {route.page === 'home' && (
        <HomePage
          onAddToCart={handleAddToCart}
          searchQuery={searchQuery}
          onClearSearch={() => setSearchQuery('')}
          onNavigate={handleNavigate}
        />
      )}
    </CustomerLayout>
  )
}

export default App
