import { useCallback, useEffect, useRef, useState } from 'react'
import AdminLayout from './layouts/AdminLayout/AdminLayout'
import CustomerLayout from './layouts/CustomerLayout/CustomerLayout'
import { ADMIN_NAV_ITEMS } from './data/adminNav'
import CategoryManagePage from './pages/admin/CategoryManagePage/CategoryManagePage'
import DashboardPage from './pages/admin/DashboardPage/DashboardPage'
import EmailManagePage from './pages/admin/EmailManagePage/EmailManagePage'
import OrderManagePage from './pages/admin/OrderManagePage/OrderManagePage'
import PaymentManagePage from './pages/admin/PaymentManagePage/PaymentManagePage'
import ProductManagePage from './pages/admin/ProductManagePage/ProductManagePage'
import ReviewManagePage from './pages/admin/ReviewManagePage/ReviewManagePage'
import SettingsPage from './pages/admin/SettingsPage/SettingsPage'
import UserManagePage from './pages/admin/UserManagePage/UserManagePage'
import WarrantyManagePage from './pages/admin/WarrantyManagePage/WarrantyManagePage'
import AboutPage from './pages/customer/AboutPage/AboutPage'
import CategoriesPage from './pages/customer/CategoriesPage/CategoriesPage'
import HomePage from './pages/customer/HomePage/HomePage'
import ProductsPage from './pages/customer/ProductsPage/ProductsPage'
import './App.css'

function getRouteFromHash() {
  const hash = window.location.hash
  if (hash.startsWith('#/admin')) {
    const subPath = hash.replace(/^#\/admin\/?/, '').split('?')[0]
    const segments = subPath.split('/').filter(Boolean)
    const rawTab = segments[0] || 'dashboard'
    const validTab = ADMIN_NAV_ITEMS.some((item) => item.id === rawTab) ? rawTab : 'dashboard'
    return {
      page: 'admin',
      category: 'all',
      adminTab: validTab,
      adminSubPath: segments.slice(1).join('/'),
    }
  }
  if (hash.startsWith('#/categories')) {
    return { page: 'categories', category: 'all', adminTab: 'dashboard' }
  }
  if (hash.startsWith('#/products')) {
    const queryIndex = hash.indexOf('?')
    const params = new URLSearchParams(queryIndex !== -1 ? hash.slice(queryIndex + 1) : '')
    return {
      page: 'products',
      category: params.get('category') || 'all',
      adminTab: 'dashboard',
    }
  }
  if (hash.startsWith('#/about')) {
    return { page: 'about', category: 'all', adminTab: 'dashboard' }
  }
  if (hash.startsWith('#/cart')) {
    return { page: 'cart', category: 'all', adminTab: 'dashboard' }
  }
  if (hash.startsWith('#/account')) {
    return { page: 'account', category: 'all', adminTab: 'dashboard' }
  }
  return { page: 'home', category: 'all', adminTab: 'dashboard' }
}

function buildHash(page, category = 'all', adminTab = 'dashboard', adminSubPath = '') {
  if (page === 'admin') {
    if (adminTab && adminTab !== 'dashboard') {
      return adminSubPath ? `#/admin/${adminTab}/${adminSubPath}` : `#/admin/${adminTab}`
    }
    return '#/admin'
  }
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
  if (route.page === 'admin') {
    const activeNavItem =
      ADMIN_NAV_ITEMS.find((item) => item.id === route.adminTab) || ADMIN_NAV_ITEMS[0]

    const productSubViewMode =
      route.adminTab === 'products' && route.adminSubPath
        ? route.adminSubPath === 'new'
          ? 'create'
          : route.adminSubPath.endsWith('/edit')
            ? 'edit'
            : 'detail'
        : null

    const categorySubViewMode =
      route.adminTab === 'categories' && route.adminSubPath
        ? route.adminSubPath === 'new'
          ? 'create'
          : route.adminSubPath.endsWith('/edit')
            ? 'edit'
            : 'detail'
        : null

    const warrantySubViewMode =
      route.adminTab === 'warranty' && route.adminSubPath
        ? route.adminSubPath.endsWith('/edit')
          ? 'edit'
          : 'detail'
        : null

    const paymentSubViewMode =
      route.adminTab === 'payments' && route.adminSubPath ? 'detail' : null

    const userSubViewMode =
      route.adminTab === 'users' && route.adminSubPath
        ? route.adminSubPath === 'new'
          ? 'create'
          : route.adminSubPath.endsWith('/edit')
            ? 'edit'
            : 'detail'
        : null

    const orderSubViewMode =
      route.adminTab === 'orders' && route.adminSubPath
        ? route.adminSubPath.endsWith('/edit')
          ? 'edit'
          : 'detail'
        : null

    const orderSubCode =
      route.adminTab === 'orders' && route.adminSubPath
        ? route.adminSubPath.split('/').filter(Boolean)[0] || ''
        : ''

    const adminHeaderAction =
      route.adminTab === 'dashboard' ? (
        <div className="admin-head-tools">
          <label className="admin-search" aria-label="Tìm nhanh">
            <span className="material-symbols-outlined admin-search__icon" aria-hidden="true">
              search
            </span>
            <input
              type="search"
              placeholder="Tìm mã đơn, sản phẩm..."
              value={adminSearchQuery}
              onChange={(event) => setAdminSearchQuery(event.target.value)}
              className="admin-search__input"
            />
          </label>
          <button
            type="button"
            className="admin-export-btn"
            onClick={() => window.print()}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              picture_as_pdf
            </span>
            <span>Xuất PDF</span>
          </button>
        </div>
      ) : route.adminTab === 'products' ? (
        productSubViewMode ? (
          <button
            type="button"
            className="cat-back-btn"
            onClick={() => closeProductSubViewRef.current?.()}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_back
            </span>
            <span>Quay lại</span>
          </button>
        ) : (
          <button
            type="button"
            className="admin-add-btn"
            onClick={() => openProductModalRef.current?.()}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              add
            </span>
            <span>Thêm sản phẩm</span>
          </button>
        )
      ) : route.adminTab === 'categories' ? (
        categorySubViewMode ? (
          <button
            type="button"
            className="cat-back-btn"
            onClick={() => closeCategorySubViewRef.current?.()}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_back
            </span>
            <span>Quay lại</span>
          </button>
        ) : (
          <button
            type="button"
            className="admin-add-btn"
            onClick={() => openCategoryModalRef.current?.()}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              add
            </span>
            <span>Thêm danh mục</span>
          </button>
        )
      ) : route.adminTab === 'warranty' ? (
        warrantySubViewMode ? (
          <button
            type="button"
            className="cat-back-btn"
            onClick={() => closeWarrantySubViewRef.current?.()}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_back
            </span>
            <span>Quay lại</span>
          </button>
        ) : null
      ) : route.adminTab === 'users' ? (
        userSubViewMode ? (
          <button
            type="button"
            className="cat-back-btn"
            onClick={() => closeUserSubViewRef.current?.()}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_back
            </span>
            <span>Quay lại</span>
          </button>
        ) : (
          <button
            type="button"
            className="admin-add-btn"
            onClick={() => openUserModalRef.current?.()}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              person_add
            </span>
            <span>Thêm khách hàng</span>
          </button>
        )
      ) : route.adminTab === 'payments' ? (
        paymentSubViewMode ? (
          <button
            type="button"
            className="cat-back-btn"
            onClick={() => closePaymentSubViewRef.current?.()}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_back
            </span>
            <span>Quay lại</span>
          </button>
        ) : (
          <span className="admin-status-badge">Stripe Live · Đã kết nối</span>
        )
      ) : route.adminTab === 'reviews' ? (
        <div className="admin-rating-summary">
          <span className="admin-rating-summary__star" aria-hidden="true">
            ★
          </span>
          <span className="admin-rating-summary__score">4.9 / 5.0</span>
          <span className="admin-rating-summary__count">(312 đánh giá)</span>
        </div>
      ) : route.adminTab === 'email' && emailSent ? (
        <span className="admin-status-badge">Đã gửi chiến dịch</span>
      ) : route.adminTab === 'settings' && settingsSaved ? (
        <span className="admin-status-badge">Đã lưu cài đặt</span>
      ) : route.adminTab === 'orders' ? (
        orderSubViewMode ? (
          <button
            type="button"
            className="cat-back-btn"
            onClick={() => closeOrderSubViewRef.current?.()}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_back
            </span>
            <span>Quay lại</span>
          </button>
        ) : null
      ) : null

    const subPageHeaderTitle =
      route.adminTab === 'products' && productSubViewMode === 'detail'
        ? 'CHI TIẾT SẢN PHẨM'
        : route.adminTab === 'products' && productSubViewMode === 'edit'
          ? 'CHỈNH SỬA SẢN PHẨM'
          : route.adminTab === 'products' && productSubViewMode === 'create'
            ? 'THÊM SẢN PHẨM'
            : route.adminTab === 'categories' && categorySubViewMode === 'detail'
        ? 'CHI TIẾT DANH MỤC'
        : route.adminTab === 'categories' && categorySubViewMode === 'edit'
          ? 'CHỈNH SỬA DANH MỤC'
          : route.adminTab === 'categories' && categorySubViewMode === 'create'
            ? 'THÊM DANH MỤC'
            : route.adminTab === 'warranty' && warrantySubViewMode === 'detail'
              ? 'CHI TIẾT BẢO HÀNH'
              : route.adminTab === 'warranty' && warrantySubViewMode === 'edit'
                ? 'CHỈNH SỬA BẢO HÀNH'
                : route.adminTab === 'orders' && orderSubViewMode === 'detail'
              ? 'CHI TIẾT ĐƠN HÀNG'
              : route.adminTab === 'orders' && orderSubViewMode === 'edit'
                ? 'CHỈNH SỬA ĐƠN HÀNG'
                : route.adminTab === 'users' && userSubViewMode === 'detail'
                  ? 'CHI TIẾT KHÁCH HÀNG'
                  : route.adminTab === 'users' && userSubViewMode === 'edit'
                    ? 'CHỈNH SỬA KHÁCH HÀNG'
                    : route.adminTab === 'users' && userSubViewMode === 'create'
                      ? 'THÊM KHÁCH HÀNG'
                      : route.adminTab === 'payments' && paymentSubViewMode === 'detail'
                        ? 'CHI TIẾT THANH TOÁN'
                        : ''

    const subPageHeaderSubtitle =
      route.adminTab === 'orders' && orderSubViewMode
        ? `#${orderSubCode}`
        : subPageHeaderTitle
          ? ''
          : undefined

    return (
      <AdminLayout
        activeTab={route.adminTab}
        onSelectTab={(tabId) => {
          handleNavigate('admin', null, 'all', tabId)
        }}
        onNavigateStorefront={() => handleNavigate('home')}
        searchQuery={adminSearchQuery}
        onSearchChange={setAdminSearchQuery}
        headerAction={adminHeaderAction}
        pageTitle={subPageHeaderTitle}
        pageSubtitle={subPageHeaderSubtitle}
      >
        {route.adminTab === 'dashboard' && (
          <DashboardPage
            searchQuery={adminSearchQuery}
            onViewAllOrders={() => handleNavigate('admin', null, 'all', 'orders')}
          />
        )}

        {route.adminTab === 'products' && (
          <ProductManagePage
            adminSubPath={route.adminSubPath || ''}
            onNavigateSubPath={(subPath) =>
              handleNavigate('admin', null, 'all', 'products', subPath)
            }
            registerOpenModal={registerOpenProductModal}
            registerBackFromSubView={registerCloseProductSubView}
            onViewStorefrontProduct={() => handleNavigate('products')}
          />
        )}

        {route.adminTab === 'categories' && (
          <CategoryManagePage
            adminSubPath={route.adminSubPath || ''}
            onNavigateSubPath={(subPath) =>
              handleNavigate('admin', null, 'all', 'categories', subPath)
            }
            registerOpenModal={registerOpenCategoryModal}
            registerBackFromSubView={registerCloseCategorySubView}
            onViewCategoryProducts={() => {
              handleNavigate('admin', null, 'all', 'products')
            }}
          />
        )}

        {route.adminTab === 'warranty' && (
          <WarrantyManagePage
            adminSubPath={route.adminSubPath || ''}
            onNavigateSubPath={(subPath) =>
              handleNavigate('admin', null, 'all', 'warranty', subPath)
            }
            registerBackFromSubView={registerCloseWarrantySubView}
          />
        )}

        {route.adminTab === 'orders' && (
          <OrderManagePage
            adminSubPath={route.adminSubPath || ''}
            onNavigateSubPath={(subPath) =>
              handleNavigate('admin', null, 'all', 'orders', subPath)
            }
            registerBackFromSubView={registerCloseOrderSubView}
            onViewCustomerProfile={() => {
              handleNavigate('admin', null, 'all', 'users')
            }}
          />
        )}

        {route.adminTab === 'users' && (
          <UserManagePage
            adminSubPath={route.adminSubPath || ''}
            onNavigateSubPath={(subPath) =>
              handleNavigate('admin', null, 'all', 'users', subPath)
            }
            registerOpenModal={registerOpenUserModal}
            registerBackFromSubView={registerCloseUserSubView}
            onViewUserOrders={() => {
              handleNavigate('admin', null, 'all', 'orders')
            }}
          />
        )}

        {route.adminTab === 'payments' && (
          <PaymentManagePage
            adminSubPath={route.adminSubPath || ''}
            onNavigateSubPath={(subPath) =>
              handleNavigate('admin', null, 'all', 'payments', subPath)
            }
            registerBackFromSubView={registerClosePaymentSubView}
            onViewLinkedOrder={(orderCode) =>
              handleNavigate('admin', null, 'all', 'orders', orderCode)
            }
          />
        )}

        {route.adminTab === 'reviews' && <ReviewManagePage />}

        {route.adminTab === 'email' && (
          <EmailManagePage onCampaignSent={handleEmailCampaignSent} />
        )}

        {route.adminTab === 'settings' && (
          <SettingsPage onSettingsSaved={handleSettingsSaved} />
        )}

        {route.adminTab !== 'dashboard' &&
          route.adminTab !== 'products' &&
          route.adminTab !== 'categories' &&
          route.adminTab !== 'warranty' &&
          route.adminTab !== 'orders' &&
          route.adminTab !== 'users' &&
          route.adminTab !== 'payments' &&
          route.adminTab !== 'reviews' &&
          route.adminTab !== 'email' &&
          route.adminTab !== 'settings' && (
          <section className="dashboard-card" aria-label={activeNavItem.title}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'flex-start' }}>
              <h2 className="dashboard-card__title">{activeNavItem.title}</h2>
              <p className="dashboard-card__subtitle">
                Giao diện chi tiết mục <strong>{activeNavItem.label}</strong> đang được hoàn thiện.
              </p>
              <button
                type="button"
                className="pending-page__btn pending-page__btn--primary"
                onClick={() => handleNavigate('admin', null, 'all', 'dashboard')}
              >
                Quay lại Dashboard
              </button>
            </div>
          </section>
        )}
      </AdminLayout>
    )
  }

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
  const [adminSearchQuery, setAdminSearchQuery] = useState('')
  const [emailSent, setEmailSent] = useState(false)
  const [settingsSaved, setSettingsSaved] = useState(false)
  const [isChatOpen, setIsChatOpen] = useState(false)
  const toastTimerRef = useRef(null)
  const emailSentTimerRef = useRef(null)
  const settingsSavedTimerRef = useRef(null)
  const openProductModalRef = useRef(null)
  const closeProductSubViewRef = useRef(null)
  const openCategoryModalRef = useRef(null)
  const closeCategorySubViewRef = useRef(null)
  const closeOrderSubViewRef = useRef(null)
  const closeWarrantySubViewRef = useRef(null)
  const closePaymentSubViewRef = useRef(null)
  const openUserModalRef = useRef(null)
  const closeUserSubViewRef = useRef(null)

  const registerOpenProductModal = useCallback((fn) => {
    openProductModalRef.current = fn
  }, [])

  const registerCloseProductSubView = useCallback((fn) => {
    closeProductSubViewRef.current = fn
  }, [])

  const registerOpenCategoryModal = useCallback((fn) => {
    openCategoryModalRef.current = fn
  }, [])

  const registerCloseCategorySubView = useCallback((fn) => {
    closeCategorySubViewRef.current = fn
  }, [])

  const registerCloseOrderSubView = useCallback((fn) => {
    closeOrderSubViewRef.current = fn
  }, [])

  const registerCloseWarrantySubView = useCallback((fn) => {
    closeWarrantySubViewRef.current = fn
  }, [])

  const registerClosePaymentSubView = useCallback((fn) => {
    closePaymentSubViewRef.current = fn
  }, [])

  const registerOpenUserModal = useCallback((fn) => {
    openUserModalRef.current = fn
  }, [])

  const registerCloseUserSubView = useCallback((fn) => {
    closeUserSubViewRef.current = fn
  }, [])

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
      if (emailSentTimerRef.current) {
        clearTimeout(emailSentTimerRef.current)
      }
      if (settingsSavedTimerRef.current) {
        clearTimeout(settingsSavedTimerRef.current)
      }
    }
  }, [])

  const handleEmailCampaignSent = useCallback(() => {
    setEmailSent(true)
    if (emailSentTimerRef.current) {
      clearTimeout(emailSentTimerRef.current)
    }
    emailSentTimerRef.current = setTimeout(() => {
      setEmailSent(false)
    }, 3000)
  }, [])

  const handleSettingsSaved = useCallback(() => {
    setSettingsSaved(true)
    if (settingsSavedTimerRef.current) {
      clearTimeout(settingsSavedTimerRef.current)
    }
    settingsSavedTimerRef.current = setTimeout(() => {
      setSettingsSaved(false)
    }, 2500)
  }, [])

  const handleNavigate = useCallback(
    (page, sectionId, category = 'all', adminTab = 'dashboard', adminSubPath = '') => {
      const nextHash = buildHash(page, category, adminTab, adminSubPath)
      setRoute({ page, category, adminTab, adminSubPath })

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
  if (route.page === 'admin') {
    const activeNavItem =
      ADMIN_NAV_ITEMS.find((item) => item.id === route.adminTab) || ADMIN_NAV_ITEMS[0]

    const productSubViewMode =
      route.adminTab === 'products' && route.adminSubPath
        ? route.adminSubPath === 'new'
          ? 'create'
          : route.adminSubPath.endsWith('/edit')
            ? 'edit'
            : 'detail'
        : null

    const categorySubViewMode =
      route.adminTab === 'categories' && route.adminSubPath
        ? route.adminSubPath === 'new'
          ? 'create'
          : route.adminSubPath.endsWith('/edit')
            ? 'edit'
            : 'detail'
        : null

    const warrantySubViewMode =
      route.adminTab === 'warranty' && route.adminSubPath
        ? route.adminSubPath.endsWith('/edit')
          ? 'edit'
          : 'detail'
        : null

    const paymentSubViewMode =
      route.adminTab === 'payments' && route.adminSubPath ? 'detail' : null

    const userSubViewMode =
      route.adminTab === 'users' && route.adminSubPath
        ? route.adminSubPath === 'new'
          ? 'create'
          : route.adminSubPath.endsWith('/edit')
            ? 'edit'
            : 'detail'
        : null

    const orderSubViewMode =
      route.adminTab === 'orders' && route.adminSubPath
        ? route.adminSubPath.endsWith('/edit')
          ? 'edit'
          : 'detail'
        : null

    const orderSubCode =
      route.adminTab === 'orders' && route.adminSubPath
        ? route.adminSubPath.split('/').filter(Boolean)[0] || ''
        : ''

    const adminHeaderAction =
      route.adminTab === 'dashboard' ? (
        <div className="admin-head-tools">
          <label className="admin-search" aria-label="Tìm nhanh">
            <span className="material-symbols-outlined admin-search__icon" aria-hidden="true">
              search
            </span>
            <input
              type="search"
              placeholder="Tìm mã đơn, sản phẩm..."
              value={adminSearchQuery}
              onChange={(event) => setAdminSearchQuery(event.target.value)}
              className="admin-search__input"
            />
          </label>
          <button
            type="button"
            className="admin-export-btn"
            onClick={() => window.print()}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              picture_as_pdf
            </span>
            <span>Xuất PDF</span>
          </button>
        </div>
      ) : route.adminTab === 'products' ? (
        productSubViewMode ? (
          <button
            type="button"
            className="cat-back-btn"
            onClick={() => closeProductSubViewRef.current?.()}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_back
            </span>
            <span>Quay lại</span>
          </button>
        ) : (
          <button
            type="button"
            className="admin-add-btn"
            onClick={() => openProductModalRef.current?.()}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              add
            </span>
            <span>Thêm sản phẩm</span>
          </button>
        )
      ) : route.adminTab === 'categories' ? (
        categorySubViewMode ? (
          <button
            type="button"
            className="cat-back-btn"
            onClick={() => closeCategorySubViewRef.current?.()}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_back
            </span>
            <span>Quay lại</span>
          </button>
        ) : (
          <button
            type="button"
            className="admin-add-btn"
            onClick={() => openCategoryModalRef.current?.()}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              add
            </span>
            <span>Thêm danh mục</span>
          </button>
        )
      ) : route.adminTab === 'warranty' ? (
        warrantySubViewMode ? (
          <button
            type="button"
            className="cat-back-btn"
            onClick={() => closeWarrantySubViewRef.current?.()}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_back
            </span>
            <span>Quay lại</span>
          </button>
        ) : null
      ) : route.adminTab === 'users' ? (
        userSubViewMode ? (
          <button
            type="button"
            className="cat-back-btn"
            onClick={() => closeUserSubViewRef.current?.()}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_back
            </span>
            <span>Quay lại</span>
          </button>
        ) : (
          <button
            type="button"
            className="admin-add-btn"
            onClick={() => openUserModalRef.current?.()}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              person_add
            </span>
            <span>Thêm khách hàng</span>
          </button>
        )
      ) : route.adminTab === 'payments' ? (
        paymentSubViewMode ? (
          <button
            type="button"
            className="cat-back-btn"
            onClick={() => closePaymentSubViewRef.current?.()}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_back
            </span>
            <span>Quay lại</span>
          </button>
        ) : (
          <span className="admin-status-badge">Stripe Live · Đã kết nối</span>
        )
      ) : route.adminTab === 'reviews' ? (
        <div className="admin-rating-summary">
          <span className="admin-rating-summary__star" aria-hidden="true">
            ★
          </span>
          <span className="admin-rating-summary__score">4.9 / 5.0</span>
          <span className="admin-rating-summary__count">(312 đánh giá)</span>
        </div>
      ) : route.adminTab === 'email' && emailSent ? (
        <span className="admin-status-badge">Đã gửi chiến dịch</span>
      ) : route.adminTab === 'settings' && settingsSaved ? (
        <span className="admin-status-badge">Đã lưu cài đặt</span>
      ) : route.adminTab === 'orders' ? (
        orderSubViewMode ? (
          <button
            type="button"
            className="cat-back-btn"
            onClick={() => closeOrderSubViewRef.current?.()}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_back
            </span>
            <span>Quay lại</span>
          </button>
        ) : null
      ) : null

    const subPageHeaderTitle =
      route.adminTab === 'products' && productSubViewMode === 'detail'
        ? 'CHI TIẾT SẢN PHẨM'
        : route.adminTab === 'products' && productSubViewMode === 'edit'
          ? 'CHỈNH SỬA SẢN PHẨM'
          : route.adminTab === 'products' && productSubViewMode === 'create'
            ? 'THÊM SẢN PHẨM'
            : route.adminTab === 'categories' && categorySubViewMode === 'detail'
        ? 'CHI TIẾT DANH MỤC'
        : route.adminTab === 'categories' && categorySubViewMode === 'edit'
          ? 'CHỈNH SỬA DANH MỤC'
          : route.adminTab === 'categories' && categorySubViewMode === 'create'
            ? 'THÊM DANH MỤC'
            : route.adminTab === 'warranty' && warrantySubViewMode === 'detail'
              ? 'CHI TIẾT BẢO HÀNH'
              : route.adminTab === 'warranty' && warrantySubViewMode === 'edit'
                ? 'CHỈNH SỬA BẢO HÀNH'
                : route.adminTab === 'orders' && orderSubViewMode === 'detail'
              ? 'CHI TIẾT ĐƠN HÀNG'
              : route.adminTab === 'orders' && orderSubViewMode === 'edit'
                ? 'CHỈNH SỬA ĐƠN HÀNG'
                : route.adminTab === 'users' && userSubViewMode === 'detail'
                  ? 'CHI TIẾT KHÁCH HÀNG'
                  : route.adminTab === 'users' && userSubViewMode === 'edit'
                    ? 'CHỈNH SỬA KHÁCH HÀNG'
                    : route.adminTab === 'users' && userSubViewMode === 'create'
                      ? 'THÊM KHÁCH HÀNG'
                      : route.adminTab === 'payments' && paymentSubViewMode === 'detail'
                        ? 'CHI TIẾT THANH TOÁN'
                        : ''

    const subPageHeaderSubtitle =
      route.adminTab === 'orders' && orderSubViewMode
        ? `#${orderSubCode}`
        : subPageHeaderTitle
          ? ''
          : undefined

    return (
      <AdminLayout
        activeTab={route.adminTab}
        onSelectTab={(tabId) => {
          handleNavigate('admin', null, 'all', tabId)
        }}
        onNavigateStorefront={() => handleNavigate('home')}
        searchQuery={adminSearchQuery}
        onSearchChange={setAdminSearchQuery}
        headerAction={adminHeaderAction}
        pageTitle={subPageHeaderTitle}
        pageSubtitle={subPageHeaderSubtitle}
      >
        {route.adminTab === 'dashboard' && (
          <DashboardPage
            searchQuery={adminSearchQuery}
            onViewAllOrders={() => handleNavigate('admin', null, 'all', 'orders')}
          />
        )}

        {route.adminTab === 'products' && (
          <ProductManagePage
            adminSubPath={route.adminSubPath || ''}
            onNavigateSubPath={(subPath) =>
              handleNavigate('admin', null, 'all', 'products', subPath)
            }
            registerOpenModal={registerOpenProductModal}
            registerBackFromSubView={registerCloseProductSubView}
            onViewStorefrontProduct={() => handleNavigate('products')}
          />
        )}

        {route.adminTab === 'categories' && (
          <CategoryManagePage
            adminSubPath={route.adminSubPath || ''}
            onNavigateSubPath={(subPath) =>
              handleNavigate('admin', null, 'all', 'categories', subPath)
            }
            registerOpenModal={registerOpenCategoryModal}
            registerBackFromSubView={registerCloseCategorySubView}
            onViewCategoryProducts={() => {
              handleNavigate('admin', null, 'all', 'products')
            }}
          />
        )}

        {route.adminTab === 'warranty' && (
          <WarrantyManagePage
            adminSubPath={route.adminSubPath || ''}
            onNavigateSubPath={(subPath) =>
              handleNavigate('admin', null, 'all', 'warranty', subPath)
            }
            registerBackFromSubView={registerCloseWarrantySubView}
          />
        )}

        {route.adminTab === 'orders' && (
          <OrderManagePage
            adminSubPath={route.adminSubPath || ''}
            onNavigateSubPath={(subPath) =>
              handleNavigate('admin', null, 'all', 'orders', subPath)
            }
            registerBackFromSubView={registerCloseOrderSubView}
            onViewCustomerProfile={() => {
              handleNavigate('admin', null, 'all', 'users')
            }}
          />
        )}

        {route.adminTab === 'users' && (
          <UserManagePage
            adminSubPath={route.adminSubPath || ''}
            onNavigateSubPath={(subPath) =>
              handleNavigate('admin', null, 'all', 'users', subPath)
            }
            registerOpenModal={registerOpenUserModal}
            registerBackFromSubView={registerCloseUserSubView}
            onViewUserOrders={() => {
              handleNavigate('admin', null, 'all', 'orders')
            }}
          />
        )}

        {route.adminTab === 'payments' && (
          <PaymentManagePage
            adminSubPath={route.adminSubPath || ''}
            onNavigateSubPath={(subPath) =>
              handleNavigate('admin', null, 'all', 'payments', subPath)
            }
            registerBackFromSubView={registerClosePaymentSubView}
            onViewLinkedOrder={(orderCode) =>
              handleNavigate('admin', null, 'all', 'orders', orderCode)
            }
          />
        )}

        {route.adminTab === 'reviews' && <ReviewManagePage />}

        {route.adminTab === 'email' && (
          <EmailManagePage onCampaignSent={handleEmailCampaignSent} />
        )}

        {route.adminTab === 'settings' && (
          <SettingsPage onSettingsSaved={handleSettingsSaved} />
        )}

        {route.adminTab !== 'dashboard' &&
          route.adminTab !== 'products' &&
          route.adminTab !== 'categories' &&
          route.adminTab !== 'warranty' &&
          route.adminTab !== 'orders' &&
          route.adminTab !== 'users' &&
          route.adminTab !== 'payments' &&
          route.adminTab !== 'reviews' &&
          route.adminTab !== 'email' &&
          route.adminTab !== 'settings' && (
          <section className="dashboard-card" aria-label={activeNavItem.title}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'flex-start' }}>
              <h2 className="dashboard-card__title">{activeNavItem.title}</h2>
              <p className="dashboard-card__subtitle">
                Giao diện chi tiết mục <strong>{activeNavItem.label}</strong> đang được hoàn thiện.
              </p>
              <button
                type="button"
                className="pending-page__btn pending-page__btn--primary"
                onClick={() => handleNavigate('admin', null, 'all', 'dashboard')}
              >
                Quay lại Dashboard
              </button>
            </div>
          </section>
        )}
      </AdminLayout>
    )
  }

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
