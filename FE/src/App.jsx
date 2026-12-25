import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { orders as initialOrders } from './data/orders'
import { products } from './data/products'
import CustomerLayout from './layouts/CustomerLayout/CustomerLayout'
import LoginPage from './pages/auth/LoginPage/LoginPage'
import RegisterPage from './pages/auth/RegisterPage/RegisterPage'
import AboutPage from './pages/customer/AboutPage/AboutPage'
import CartPage from './pages/customer/CartPage/CartPage'
import CategoriesPage from './pages/customer/CategoriesPage/CategoriesPage'
import CheckoutPage from './pages/customer/CheckoutPage/CheckoutPage'
import HomePage from './pages/customer/HomePage/HomePage'
import NotificationsPage from './pages/customer/NotificationsPage/NotificationsPage'
import OrderDetailPage from './pages/customer/OrderDetailPage/OrderDetailPage'
import OrdersPage from './pages/customer/OrdersPage/OrdersPage'
import ProductDetailPage from './pages/customer/ProductDetailPage/ProductDetailPage'
import ProductsPage from './pages/customer/ProductsPage/ProductsPage'
import ProfilePage from './pages/customer/ProfilePage/ProfilePage'
import './App.css'

const INITIAL_CART_ITEMS = [
  {
    key: '1::Màu sắc Xanh Ngọc / Đen · Trọng lượng 4U',
    productId: products[0].id,
    brand: products[0].brand,
    name: products[0].name,
    shortName: products[0].shortName,
    price: products[0].price,
    image: products[0].image,
    variant: 'Trọng lượng 4U · Màu Xanh Ngọc / Đen',
    quantity: 1,
  },
  {
    key: '3::Màu sắc Đen / Bạc hà · Kích cỡ 42',
    productId: products[2].id,
    brand: products[2].brand,
    name: products[2].name,
    shortName: products[2].shortName,
    price: products[2].price,
    image: products[2].image,
    variant: 'Size 42 · Màu Đen / Bạc hà',
    quantity: 1,
  },
]

function getDefaultVariant(product) {
  if (!product.optionGroups || product.optionGroups.length === 0) {
    return 'Tiêu chuẩn'
  }
  return product.optionGroups.map((group) => `${group.label} ${group.options[0]}`).join(' · ')
}

function getRouteFromHash() {
  const hash = window.location.hash
  if (hash.startsWith('#/categories')) {
    return { page: 'categories', category: 'all', productId: null }
  }
  const productDetailMatch = hash.match(/^#\/products\/(\d+)/)
  if (productDetailMatch) {
    return {
      page: 'product-detail',
      category: 'all',
      productId: Number(productDetailMatch[1]),
    }
  }
  if (hash.startsWith('#/products')) {
    const queryIndex = hash.indexOf('?')
    const params = new URLSearchParams(queryIndex !== -1 ? hash.slice(queryIndex + 1) : '')
    return {
      page: 'products',
      category: params.get('category') || 'all',
      productId: null,
    }
  }
  if (hash.startsWith('#/about')) {
    return { page: 'about', category: 'all', productId: null }
  }
  if (hash.startsWith('#/cart')) {
    return { page: 'cart', category: 'all', productId: null }
  }
  if (hash.startsWith('#/checkout')) {
    return { page: 'checkout', category: 'all', productId: null }
  }
  const orderDetailMatch = hash.match(/^#\/orders\/([^/?#]+)/)
  if (orderDetailMatch) {
    return {
      page: 'order-detail',
      category: 'all',
      productId: null,
      profileTab: 'info',
      orderId: orderDetailMatch[1],
    }
  }
  if (hash.startsWith('#/orders')) {
    return { page: 'orders', category: 'all', productId: null, profileTab: 'info', orderId: null }
  }
  if (hash.startsWith('#/profile/addresses')) {
    return { page: 'profile', category: 'all', productId: null, profileTab: 'addresses' }
  }
  if (hash.startsWith('#/profile/password')) {
    return { page: 'profile', category: 'all', productId: null, profileTab: 'password' }
  }
  if (hash.startsWith('#/profile')) {
    return { page: 'profile', category: 'all', productId: null, profileTab: 'info' }
  }
  if (hash.startsWith('#/notifications')) {
    return { page: 'notifications', category: 'all', productId: null }
  }
  if (hash.startsWith('#/login') || hash.startsWith('#/account')) {
    return { page: 'login', category: 'all', productId: null }
  }
  if (hash.startsWith('#/register')) {
    return { page: 'register', category: 'all', productId: null }
  }
  return { page: 'home', category: 'all', productId: null }
}

function buildHash(
  page,
  category = 'all',
  productId = null,
  profileTab = 'info',
  orderId = null,
) {
  if (page === 'categories') return '#/categories'
  if (page === 'product-detail' && productId) return `#/products/${productId}`
  if (page === 'products') {
    return category && category !== 'all' ? `#/products?category=${category}` : '#/products'
  }
  if (page === 'about') return '#/about'
  if (page === 'cart') return '#/cart'
  if (page === 'checkout') return '#/checkout'
  if (page === 'order-detail' && orderId) return `#/orders/${orderId}`
  if (page === 'orders') return '#/orders'
  if (page === 'profile') {
    if (profileTab === 'addresses') return '#/profile/addresses'
    if (profileTab === 'password') return '#/profile/password'
    return '#/profile'
  }
  if (page === 'notifications') return '#/notifications'
  if (page === 'login' || page === 'account') return '#/login'
  if (page === 'register') return '#/register'
  return '#/home'
}

function App() {
  const [route, setRoute] = useState(getRouteFromHash)
  const [currentUser, setCurrentUser] = useState(null)
  const [cartItems, setCartItems] = useState(INITIAL_CART_ITEMS)
  const [orders, setOrders] = useState(initialOrders)
  const [promoCode, setPromoCode] = useState('')
  const [promoDiscountRate, setPromoDiscountRate] = useState(0)
  const [toastMessage, setToastMessage] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [isChatOpen, setIsChatOpen] = useState(false)
  const toastTimerRef = useRef(null)

  const cartSummary = useMemo(() => {
    const totalQty = cartItems.reduce((sum, item) => sum + item.quantity, 0)
    const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
    const shipping = subtotal >= 1000000 || subtotal === 0 ? 0 : 30000
    const discount = Math.round(subtotal * promoDiscountRate)
    const total = Math.max(0, subtotal + shipping - discount)
    return { totalQty, subtotal, shipping, discount, total }
  }, [cartItems, promoDiscountRate])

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

  const showToast = useCallback((message) => {
    setToastMessage(message)
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current)
    }
    toastTimerRef.current = setTimeout(() => {
      setToastMessage('')
    }, 2500)
  }, [])

  const handleNavigate = useCallback(
    (page, sectionId, category = 'all', productId = null, profileTab = 'info', orderId = null) => {
      const nextHash = buildHash(page, category, productId, profileTab, orderId)
      setRoute({ page, category, productId, profileTab, orderId })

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
    },
    [],
  )

  const handleViewOrder = useCallback(
    (orderId) => {
      handleNavigate('order-detail', null, 'all', null, 'info', orderId)
    },
    [handleNavigate],
  )

  const handleUpdateProfile = useCallback(
    (updated) => {
      setCurrentUser((prev) =>
        prev
          ? {
              ...prev,
              email: updated.email,
              fullName: updated.fullName,
              phone: updated.phone,
              dob: updated.dob,
              gender: updated.gender,
            }
          : prev,
      )
      showToast('Đã cập nhật thông tin cá nhân.')
    },
    [showToast],
  )

  const handleLoginSuccess = useCallback(
    (user) => {
      setCurrentUser(user)
      handleNavigate('home')
      showToast(`Chào mừng ${user.username} quay lại!`)
    },
    [handleNavigate, showToast],
  )

  const handleLogout = useCallback(() => {
    setCurrentUser(null)
    handleNavigate('home')
    showToast('Đã đăng xuất.')
  }, [handleNavigate, showToast])

  const handleViewDetail = useCallback(
    (productId) => {
      handleNavigate('product-detail', null, 'all', productId)
    },
    [handleNavigate],
  )

  const handleAddToCart = useCallback(
    (product, quantity = 1, variantText) => {
      const variant = variantText || getDefaultVariant(product)
      const key = `${product.id}::${variant}`

      setCartItems((prev) => {
        const existing = prev.find((item) => item.key === key)
        if (existing) {
          return prev.map((item) =>
            item.key === key ? { ...item, quantity: item.quantity + quantity } : item,
          )
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            brand: product.brand,
            name: product.name,
            shortName: product.shortName,
            price: product.price,
            image: product.image,
            variant,
            quantity,
          },
        ]
      })

      const label = quantity > 1 ? `${quantity} × "${product.shortName}"` : `"${product.shortName}"`
      showToast(`Đã thêm ${label} vào giỏ`)
    },
    [showToast],
  )

  const handleUpdateCartQty = useCallback((itemKey, delta) => {
    setCartItems((prev) =>
      prev.map((item) =>
        item.key === itemKey
          ? { ...item, quantity: Math.max(1, item.quantity + delta) }
          : item,
      ),
    )
  }, [])

  const handleRemoveCartItem = useCallback((itemKey) => {
    setCartItems((prev) => prev.filter((item) => item.key !== itemKey))
  }, [])

  const handleApplyPromo = useCallback((rawCode) => {
    const code = (rawCode || '').trim().toUpperCase()
    if (code === 'GOOD10') {
      setPromoCode(code)
      setPromoDiscountRate(0.1)
      return { ok: true, message: 'Đã áp dụng mã GOOD10 (giảm 10%).' }
    }
    setPromoCode('')
    setPromoDiscountRate(0)
    return { ok: false, message: 'Mã ưu đãi không hợp lệ. Thử mã GOOD10.' }
  }, [])

  const handlePlaceOrder = useCallback(
    (orderCode) => {
      const newOrder = {
        id: orderCode,
        date: '25/12/2026 · Vừa xong',
        placedAtText: 'Đặt lúc Vừa xong · Ngày 25/12/2026 · Dự kiến giao: 27/12/2026',
        paymentLabel: 'Đơn hàng mới đặt',
        paymentMethodShort: 'Thanh toán đơn mới',
        paymentStatus: 'Chờ xác nhận',
        carrier: 'Giao Hàng Nhanh (GHN)',
        recipient: currentUser?.fullName || currentUser?.username || 'Khách hàng',
        phone: currentUser?.phone || '0905 123 456',
        address: '120 Nguyễn Văn Linh, P.Nam Dương, Q.Hải Châu, TP.Đà Nẵng',
        note: 'Đơn hàng mới đặt qua website Goodminton.',
        status: 'pending',
        footerNote: `Giao đến: ${currentUser?.username || 'Khách hàng'} · Đà Nẵng`,
        total: cartSummary.total,
        subtotal: cartSummary.subtotal,
        shippingLabel:
          cartSummary.shipping === 0
            ? 'Miễn phí'
            : `${cartSummary.shipping.toLocaleString('vi-VN')}₫`,
        estimatedDelivery: 'Dự kiến giao: 27/12/2026',
        detailButtonLabel: 'Xem chi tiết',
        timeline: [
          { icon: 'check_circle', label: 'Đã đặt hàng', sub: '25/12 · Vừa xong', done: true },
          { icon: 'inventory_2', label: 'Xác nhận & đóng gói', sub: 'Đang chờ xử lý', done: false },
          { icon: 'local_shipping', label: 'Đang vận chuyển', sub: 'Chưa bàn giao', done: false },
          { icon: 'task_alt', label: 'Giao thành công', sub: 'Dự kiến 27/12', done: false },
        ],
        items: cartItems.map((item) => ({
          productId: item.productId,
          name: item.name,
          variant: item.variant,
          unitPrice: item.price,
          price: item.price * item.quantity,
          quantity: item.quantity,
          image: item.image,
        })),
      }
      setOrders((prev) => [newOrder, ...prev])
      setCartItems([])
      setPromoCode('')
      setPromoDiscountRate(0)
      showToast(`Đặt hàng thành công (#${orderCode})`)
    },
    [cartItems, cartSummary, currentUser, showToast],
  )

  const handleCancelOrder = useCallback(
    (orderId) => {
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId
            ? { ...order, status: 'cancelled', footerNote: 'Lý do hủy: Khách hàng hủy đơn' }
            : order,
        ),
      )
      showToast(`Đã hủy đơn hàng #${orderId}`)
    },
    [showToast],
  )

  const handleReorder = useCallback(
    (order) => {
      order.items.forEach((orderItem) => {
        const matched = products.find((p) => p.id === orderItem.productId)
        if (matched) {
          handleAddToCart(matched, orderItem.quantity || 1)
        }
      })
      handleNavigate('cart')
    },
    [handleAddToCart, handleNavigate],
  )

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

  const headerActivePage = route.page === 'product-detail' ? 'products' : route.page

  // Trang Đăng nhập / Đăng ký dùng layout tối giản riêng (không gồm Footer/Chatbot)
  if (route.page === 'login') {
    return (
      <LoginPage
        onNavigate={handleNavigate}
        onLoginSuccess={handleLoginSuccess}
      />
    )
  }

  if (route.page === 'register') {
    return <RegisterPage onNavigate={handleNavigate} />
  }

  // Sau này khi cài react-router-dom, sẽ khai báo các route tại đây:
  // /                   -> CustomerLayout > HomePage
  // /categories         -> CustomerLayout > CategoriesPage
  // /products           -> CustomerLayout > ProductsPage
  // /products/:id       -> CustomerLayout > ProductDetailPage
  // /about              -> CustomerLayout > AboutPage
  // /cart               -> CustomerLayout > CartPage
  // /checkout           -> CustomerLayout > CheckoutPage
  // /orders             -> CustomerLayout > OrdersPage
  // /profile            -> CustomerLayout > ProfilePage
  // /notifications      -> CustomerLayout > NotificationsPage
  // /login, /register   -> auth/LoginPage, auth/RegisterPage
  // /admin/...          -> AdminLayout > DashboardPage, ProductManagePage, ...
  return (
    <CustomerLayout
      activePage={headerActivePage}
      cartCount={cartSummary.totalQty}
      toastMessage={toastMessage}
      searchQuery={searchQuery}
      currentUser={currentUser}
      onSearchChange={setSearchQuery}
      onSearchSubmit={handleSearchSubmit}
      onNavigate={handleNavigate}
      onLogout={handleLogout}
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
          onViewDetail={handleViewDetail}
        />
      )}

      {route.page === 'product-detail' && (
        <ProductDetailPage
          key={route.productId}
          productId={route.productId}
          onAddToCart={handleAddToCart}
          onNavigate={handleNavigate}
          onViewDetail={handleViewDetail}
        />
      )}

      {route.page === 'about' && <AboutPage onNavigate={handleNavigate} />}

      {route.page === 'cart' && (
        <CartPage
          cartItems={cartItems}
          subtotal={cartSummary.subtotal}
          shipping={cartSummary.shipping}
          discount={cartSummary.discount}
          total={cartSummary.total}
          totalQty={cartSummary.totalQty}
          promoCode={promoCode}
          onApplyPromo={handleApplyPromo}
          onUpdateQty={handleUpdateCartQty}
          onRemoveItem={handleRemoveCartItem}
          onNavigate={handleNavigate}
          onViewDetail={handleViewDetail}
        />
      )}

      {route.page === 'checkout' && (
        <CheckoutPage
          cartItems={cartItems}
          subtotal={cartSummary.subtotal}
          shipping={cartSummary.shipping}
          discount={cartSummary.discount}
          total={cartSummary.total}
          totalQty={cartSummary.totalQty}
          onPlaceOrder={handlePlaceOrder}
          onNavigate={handleNavigate}
        />
      )}

      {route.page === 'orders' && (
        <OrdersPage
          orders={orders}
          onCancelOrder={handleCancelOrder}
          onReorder={handleReorder}
          onNavigate={handleNavigate}
          onViewOrder={handleViewOrder}
        />
      )}

      {route.page === 'order-detail' && (
        <OrderDetailPage
          order={orders.find((item) => item.id === route.orderId) || null}
          onCancelOrder={handleCancelOrder}
          onNavigate={handleNavigate}
          onViewDetail={handleViewDetail}
          onOpenChat={() => setIsChatOpen(true)}
        />
      )}

      {route.page === 'profile' && (
        <ProfilePage
          activeTab={route.profileTab || 'info'}
          onTabChange={(tab) => handleNavigate('profile', null, 'all', null, tab)}
          currentUser={currentUser}
          onUpdateProfile={handleUpdateProfile}
          onLogout={handleLogout}
          onNavigate={handleNavigate}
        />
      )}

      {route.page === 'notifications' && (
        <NotificationsPage onViewOrder={handleViewOrder} />
      )}

      {route.page === 'home' && (
        <HomePage
          onAddToCart={handleAddToCart}
          onViewDetail={handleViewDetail}
          searchQuery={searchQuery}
          onClearSearch={() => setSearchQuery('')}
          onNavigate={handleNavigate}
        />
      )}
    </CustomerLayout>
  )
}

export default App
