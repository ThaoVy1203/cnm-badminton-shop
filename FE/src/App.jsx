import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  exchangeSocialCodeApi,
  getMeApi,
  getSocialErrorMessage,
  logoutApi,
} from './api/authApi'
import { clearAuthToken, getAuthToken, setAuthToken } from './api/axios'
import {
  getAddressesApi,
  getCartApi,
  getOrdersApi,
  mapCartItemFromApi,
} from './api/customerApi'
import { ADMIN_NAV_ITEMS } from './data/adminNav'
import AdminLayout from './layouts/AdminLayout/AdminLayout'
import CustomerLayout from './layouts/CustomerLayout/CustomerLayout'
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

const DEFAULT_ROUTE = {
  page: 'home',
  category: 'all',
  productId: null,
  profileTab: 'info',
  orderId: null,
  adminTab: 'dashboard',
  adminSubPath: '',
  socialCode: '',
  socialError: '',
  socialProvider: '',
}

const socialExchangePromises = new Map()

function exchangeSocialCodeOnce(code) {
  if (!socialExchangePromises.has(code)) {
    const promise = exchangeSocialCodeApi(code).finally(() => {
      setTimeout(() => socialExchangePromises.delete(code), 5000)
    })
    socialExchangePromises.set(code, promise)
  }
  return socialExchangePromises.get(code)
}

const PROTECTED_CUSTOMER_PAGES = new Set([
  'cart',
  'checkout',
  'orders',
  'order-detail',
  'profile',
  'notifications',
])

function normalizeUser(apiUser) {
  if (!apiUser) return null
  return {
    ...apiUser,
    fullName: apiUser.fullName || apiUser.name || apiUser.username,
  }
}

function getDefaultVariant(product) {
  if (!product.optionGroups || product.optionGroups.length === 0) {
    return 'Tiêu chuẩn'
  }
  return product.optionGroups.map((group) => `${group.label} ${group.options[0]}`).join(' · ')
}

function getRouteFromHash() {
  const hash = window.location.hash
  if (hash.startsWith('#/admin')) {
    const subPath = hash.replace(/^#\/admin\/?/, '').split('?')[0]
    const segments = subPath.split('/').filter(Boolean)
    const rawTab = segments[0] || 'dashboard'
    const validTab = ADMIN_NAV_ITEMS.some((item) => item.id === rawTab) ? rawTab : 'dashboard'
    return {
      ...DEFAULT_ROUTE,
      page: 'admin',
      adminTab: validTab,
      adminSubPath: segments.slice(1).join('/'),
    }
  }
  if (hash.startsWith('#/categories')) {
    return { ...DEFAULT_ROUTE, page: 'categories' }
  }
  const productDetailMatch = hash.match(/^#\/products\/(\d+)/)
  if (productDetailMatch) {
    return {
      ...DEFAULT_ROUTE,
      page: 'product-detail',
      productId: Number(productDetailMatch[1]),
    }
  }
  if (hash.startsWith('#/products')) {
    const queryIndex = hash.indexOf('?')
    const params = new URLSearchParams(queryIndex !== -1 ? hash.slice(queryIndex + 1) : '')
    return {
      ...DEFAULT_ROUTE,
      page: 'products',
      category: params.get('category') || 'all',
    }
  }
  if (hash.startsWith('#/about')) {
    return { ...DEFAULT_ROUTE, page: 'about' }
  }
  if (hash.startsWith('#/cart')) {
    return { ...DEFAULT_ROUTE, page: 'cart' }
  }
  if (hash.startsWith('#/checkout')) {
    return { ...DEFAULT_ROUTE, page: 'checkout' }
  }
  const orderDetailMatch = hash.match(/^#\/orders\/([^/?#]+)/)
  if (orderDetailMatch) {
    return {
      ...DEFAULT_ROUTE,
      page: 'order-detail',
      orderId: orderDetailMatch[1],
    }
  }
  if (hash.startsWith('#/orders')) {
    return { ...DEFAULT_ROUTE, page: 'orders' }
  }
  if (hash.startsWith('#/profile/addresses')) {
    return { ...DEFAULT_ROUTE, page: 'profile', profileTab: 'addresses' }
  }
  if (hash.startsWith('#/profile/password')) {
    return { ...DEFAULT_ROUTE, page: 'profile', profileTab: 'password' }
  }
  if (hash.startsWith('#/profile')) {
    return { ...DEFAULT_ROUTE, page: 'profile', profileTab: 'info' }
  }
  if (hash.startsWith('#/notifications')) {
    return { ...DEFAULT_ROUTE, page: 'notifications' }
  }
  if (hash.startsWith('#/auth/callback')) {
    const queryIndex = hash.indexOf('?')
    const params = new URLSearchParams(queryIndex !== -1 ? hash.slice(queryIndex + 1) : '')
    const code = params.get('code') || ''
    if (!code) {
      return {
        ...DEFAULT_ROUTE,
        page: 'login',
        socialError: 'invalid_state',
      }
    }
    return {
      ...DEFAULT_ROUTE,
      page: 'auth-callback',
      socialCode: code,
    }
  }
  if (hash.startsWith('#/login') || hash.startsWith('#/account')) {
    const queryIndex = hash.indexOf('?')
    const params = new URLSearchParams(queryIndex !== -1 ? hash.slice(queryIndex + 1) : '')
    return {
      ...DEFAULT_ROUTE,
      page: 'login',
      socialError: params.get('social_error') || '',
      socialProvider: params.get('provider') || '',
    }
  }
  if (hash.startsWith('#/register')) {
    const queryIndex = hash.indexOf('?')
    const params = new URLSearchParams(queryIndex !== -1 ? hash.slice(queryIndex + 1) : '')
    return {
      ...DEFAULT_ROUTE,
      page: 'register',
      socialError: params.get('social_error') || '',
      socialProvider: params.get('provider') || '',
    }
  }
  return { ...DEFAULT_ROUTE }
}

function buildHash({
  page,
  category = 'all',
  productId = null,
  profileTab = 'info',
  orderId = null,
  adminTab = 'dashboard',
  adminSubPath = '',
}) {
  if (page === 'admin') {
    if (adminTab && adminTab !== 'dashboard') {
      return adminSubPath ? `#/admin/${adminTab}/${adminSubPath}` : `#/admin/${adminTab}`
    }
    return '#/admin'
  }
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
  const [isCheckingAuth, setIsCheckingAuth] = useState(() => Boolean(getAuthToken()))
  const [authNotice, setAuthNotice] = useState('')
  const [authNoticeType, setAuthNoticeType] = useState('info')
  const [cartItems, setCartItems] = useState([])
  const [orders, setOrders] = useState([])
  const [addresses, setAddresses] = useState([])
  const [isLoadingCustomerData, setIsLoadingCustomerData] = useState(false)
  const [promoCode, setPromoCode] = useState('')
  const [promoDiscountRate, setPromoDiscountRate] = useState(0)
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
      if (emailSentTimerRef.current) {
        clearTimeout(emailSentTimerRef.current)
      }
      if (settingsSavedTimerRef.current) {
        clearTimeout(settingsSavedTimerRef.current)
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

  useEffect(() => {
    const token = getAuthToken()
    if (!token) return

    let isMounted = true
    getMeApi()
      .then((data) => {
        if (!isMounted) return
        setCurrentUser(normalizeUser(data.user))
      })
      .catch(() => {
        if (!isMounted) return
        clearAuthToken()
        setCurrentUser(null)
      })
      .finally(() => {
        if (!isMounted) return
        setIsCheckingAuth(false)
      })

    return () => {
      isMounted = false
    }
  }, [])

  useEffect(() => {
    const handleUnauthorized = () => {
      setCurrentUser(null)
      setCartItems([])
      setOrders([])
      setAddresses([])
      setAuthNotice('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.')
      setAuthNoticeType('info')
      setRoute({ ...DEFAULT_ROUTE, page: 'login' })
      if (window.location.hash !== '#/login') {
        window.history.replaceState(null, '', '#/login')
      }
    }
    window.addEventListener('auth:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized)
  }, [])

  useEffect(() => {
    if (!currentUser?.id) return

    let isMounted = true
    Promise.all([
      getCartApi().catch(() => null),
      getOrdersApi().catch(() => ({ items: [] })),
      getAddressesApi().catch(() => []),
    ])
      .then(([cartData, ordersData, addressList]) => {
        if (!isMounted) return
        setCartItems((cartData?.items || []).map(mapCartItemFromApi))
        setOrders(ordersData?.items || [])
        setAddresses(addressList || [])
      })
      .finally(() => {
        if (!isMounted) return
        setIsLoadingCustomerData(false)
      })

    return () => {
      isMounted = false
    }
  }, [currentUser?.id])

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

  const pushRoute = useCallback((nextRoute, sectionId = null) => {
    const nextHash = buildHash(nextRoute)
    setRoute(nextRoute)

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

  const handleNavigate = useCallback(
    (page, sectionId, category = 'all', productId = null, profileTab = 'info', orderId = null) => {
      if (PROTECTED_CUSTOMER_PAGES.has(page) && !currentUser) {
        setAuthNotice('Vui lòng đăng nhập để sử dụng chức năng này.')
        setAuthNoticeType('info')
        pushRoute({ ...DEFAULT_ROUTE, page: 'login' })
        return
      }

      if ((page === 'login' || page === 'register') && !currentUser) {
        setAuthNotice('')
        setAuthNoticeType('info')
      }

      pushRoute(
        {
          ...DEFAULT_ROUTE,
          page,
          category,
          productId,
          profileTab,
          orderId,
        },
        sectionId,
      )
    },
    [currentUser, pushRoute],
  )

  const handleNavigateAdmin = useCallback(
    (adminTab = 'dashboard', adminSubPath = '') => {
      if (!currentUser) {
        setAuthNotice('Vui lòng đăng nhập bằng tài khoản quản trị viên.')
        setAuthNoticeType('info')
        pushRoute({ ...DEFAULT_ROUTE, page: 'login' })
        return
      }
      if (currentUser.role !== 'admin') {
        showToast('Bạn không có quyền truy cập trang quản trị.')
        pushRoute({ ...DEFAULT_ROUTE, page: 'home' })
        return
      }

      pushRoute({
        ...DEFAULT_ROUTE,
        page: 'admin',
        adminTab,
        adminSubPath,
      })
    },
    [currentUser, pushRoute, showToast],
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
    (apiUser, token, remember = true) => {
      const normalized = normalizeUser(apiUser)
      if (token) {
        setAuthToken(token, remember)
      }
      setIsLoadingCustomerData(true)
      setCurrentUser(normalized)
      setAuthNotice('')
      setAuthNoticeType('info')
      if (normalized?.role === 'admin') {
        pushRoute({ ...DEFAULT_ROUTE, page: 'admin', adminTab: 'dashboard' })
      } else {
        pushRoute({ ...DEFAULT_ROUTE, page: 'home' })
      }
      showToast(`Chào mừng ${normalized?.username || normalized?.name} quay lại!`)
    },
    [pushRoute, showToast],
  )

  const handleLogout = useCallback(() => {
    const token = getAuthToken()
    clearAuthToken()
    setCurrentUser(null)
    setCartItems([])
    setOrders([])
    setAddresses([])
    setPromoCode('')
    setPromoDiscountRate(0)
    pushRoute({ ...DEFAULT_ROUTE, page: 'home' })
    showToast('Đã đăng xuất.')

    if (token) {
      logoutApi(token).catch(() => {
        // Bỏ qua lỗi mạng khi đã xóa phiên đăng nhập ở client
      })
    }
  }, [pushRoute, showToast])

  const handleAddAddress = useCallback(({ recipient, phone, detail }) => {
    setAddresses((prev) => [
      ...prev,
      {
        id: Date.now(),
        recipient,
        phone,
        detail,
        isDefault: prev.length === 0,
      },
    ])
  }, [])

  const handleSetDefaultAddress = useCallback((addressId) => {
    setAddresses((prev) =>
      prev.map((addr) => ({ ...addr, isDefault: addr.id === addressId })),
    )
  }, [])

  const handleViewDetail = useCallback(
    (productId) => {
      handleNavigate('product-detail', null, 'all', productId)
    },
    [handleNavigate],
  )

  const handleAddToCart = useCallback(
    (product, quantity = 1, variantText) => {
      if (!currentUser) {
        setAuthNotice('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng.')
        setAuthNoticeType('info')
        pushRoute({ ...DEFAULT_ROUTE, page: 'login' })
        return
      }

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
    [currentUser, pushRoute, showToast],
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
        handleAddToCart(
          {
            id: orderItem.productId || orderItem.id,
            brand: '',
            name: orderItem.name,
            shortName: orderItem.name,
            price: orderItem.unitPrice || orderItem.price,
            image: orderItem.image,
          },
          orderItem.quantity || 1,
          orderItem.variant,
        )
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

  useEffect(() => {
    if (!route.socialError || (route.page !== 'login' && route.page !== 'register')) {
      return
    }

    const cleanHash = route.page === 'register' ? '#/register' : '#/login'
    if (window.location.hash !== cleanHash) {
      window.history.replaceState(null, '', cleanHash)
    }
  }, [route.page, route.socialError])

  useEffect(() => {
    if (route.page !== 'auth-callback' || !route.socialCode) return

    let isMounted = true
    exchangeSocialCodeOnce(route.socialCode)
      .then((data) => {
        if (!isMounted) return
        handleLoginSuccess(data.user, data.token, true)
      })
      .catch((error) => {
        if (!isMounted) return
        const serverMessage = error.response?.data?.message
        setAuthNotice(
          serverMessage || 'Không thể hoàn tất đăng nhập mạng xã hội. Vui lòng thử lại.',
        )
        setAuthNoticeType('error')
        pushRoute({ ...DEFAULT_ROUTE, page: 'login' })
      })

    return () => {
      isMounted = false
    }
  }, [route.page, route.socialCode, handleLoginSuccess, pushRoute])

  const socialRouteNotice =
    route.socialError && (route.page === 'login' || route.page === 'register')
      ? {
          text: getSocialErrorMessage(route.socialError, route.socialProvider),
          type: route.socialError === 'cancelled' ? 'info' : 'error',
        }
      : null

  const effectiveAuthNotice = authNotice || socialRouteNotice?.text || ''
  const effectiveAuthNoticeType = authNotice
    ? authNoticeType
    : socialRouteNotice?.type || 'info'

  const headerActivePage = route.page === 'product-detail' ? 'products' : route.page

  // Trang xử lý callback OAuth Google / Facebook
  if (route.page === 'auth-callback') {
    return (
      <div className="auth-page">
        <main className="auth-main">
          <section className="auth-card" aria-label="Đang xác thực đăng nhập">
            <div className="auth-card__head">
              <h1 className="auth-card__title">Đang xác thực...</h1>
              <p className="auth-card__subtitle">
                Vui lòng chờ trong giây lát để hoàn tất đăng nhập vào Goodminton.
              </p>
            </div>
          </section>
        </main>
      </div>
    )
  }

  // Trang Đăng nhập / Đăng ký dùng layout tối giản riêng (không gồm Footer/Chatbot)
  if (route.page === 'login') {
    return (
      <LoginPage
        onNavigate={handleNavigate}
        onLoginSuccess={handleLoginSuccess}
        notice={effectiveAuthNotice}
        noticeType={effectiveAuthNoticeType}
      />
    )
  }

  if (route.page === 'register') {
    return (
      <RegisterPage
        onNavigate={handleNavigate}
        notice={effectiveAuthNotice}
        noticeType={effectiveAuthNoticeType}
      />
    )
  }

  const needsAuth =
    route.page === 'admin' || PROTECTED_CUSTOMER_PAGES.has(route.page)

  if (isCheckingAuth && needsAuth) {
    return null
  }

  // Route guard khi truy cập trực tiếp bằng URL
  if (needsAuth && !currentUser) {
    const fallbackNotice =
      authNotice ||
      (route.page === 'admin'
        ? 'Vui lòng đăng nhập bằng tài khoản quản trị viên.'
        : 'Vui lòng đăng nhập để sử dụng chức năng này.')
    return (
      <LoginPage
        onNavigate={handleNavigate}
        onLoginSuccess={handleLoginSuccess}
        notice={fallbackNotice}
      />
    )
  }

  // Khu vực Quản trị (Admin)
  if (route.page === 'admin' && currentUser?.role !== 'admin') {
    return (
      <CustomerLayout
        activePage="home"
        cartCount={currentUser ? cartSummary.totalQty : 0}
        toastMessage={toastMessage || 'Bạn không có quyền truy cập trang quản trị.'}
        searchQuery={searchQuery}
        currentUser={currentUser}
        onSearchChange={setSearchQuery}
        onSearchSubmit={handleSearchSubmit}
        onNavigate={handleNavigate}
        onLogout={handleLogout}
        isChatOpen={isChatOpen}
        onSetChatOpen={setIsChatOpen}
      >
        <section className="container" style={{ padding: '64px 16px', textAlign: 'center' }}>
          <h1 style={{ marginBottom: '12px' }}>Không có quyền truy cập</h1>
          <p style={{ marginBottom: '20px' }}>
            Trang quản trị chỉ dành cho tài khoản Quản trị viên.
          </p>
          <button
            type="button"
            className="pending-page__btn pending-page__btn--primary"
            onClick={() => handleNavigate('home')}
          >
            Về trang chủ
          </button>
        </section>
      </CustomerLayout>
    )
  }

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
        currentUser={currentUser}
        onSelectTab={(tabId) => handleNavigateAdmin(tabId)}
        onNavigateStorefront={() => handleNavigate('home')}
        onLogout={handleLogout}
        searchQuery={adminSearchQuery}
        onSearchChange={setAdminSearchQuery}
        headerAction={adminHeaderAction}
        pageTitle={subPageHeaderTitle}
        pageSubtitle={subPageHeaderSubtitle}
      >
        {route.adminTab === 'dashboard' && (
          <DashboardPage
            searchQuery={adminSearchQuery}
            onViewAllOrders={() => handleNavigateAdmin('orders')}
          />
        )}

        {route.adminTab === 'products' && (
          <ProductManagePage
            adminSubPath={route.adminSubPath || ''}
            onNavigateSubPath={(subPath) => handleNavigateAdmin('products', subPath)}
            registerOpenModal={registerOpenProductModal}
            registerBackFromSubView={registerCloseProductSubView}
            onViewStorefrontProduct={() => handleNavigate('products')}
          />
        )}

        {route.adminTab === 'categories' && (
          <CategoryManagePage
            adminSubPath={route.adminSubPath || ''}
            onNavigateSubPath={(subPath) => handleNavigateAdmin('categories', subPath)}
            registerOpenModal={registerOpenCategoryModal}
            registerBackFromSubView={registerCloseCategorySubView}
            onViewCategoryProducts={() => handleNavigateAdmin('products')}
          />
        )}

        {route.adminTab === 'warranty' && (
          <WarrantyManagePage
            adminSubPath={route.adminSubPath || ''}
            onNavigateSubPath={(subPath) => handleNavigateAdmin('warranty', subPath)}
            registerBackFromSubView={registerCloseWarrantySubView}
          />
        )}

        {route.adminTab === 'orders' && (
          <OrderManagePage
            adminSubPath={route.adminSubPath || ''}
            onNavigateSubPath={(subPath) => handleNavigateAdmin('orders', subPath)}
            registerBackFromSubView={registerCloseOrderSubView}
            onViewCustomerProfile={() => handleNavigateAdmin('users')}
          />
        )}

        {route.adminTab === 'users' && (
          <UserManagePage
            adminSubPath={route.adminSubPath || ''}
            onNavigateSubPath={(subPath) => handleNavigateAdmin('users', subPath)}
            registerOpenModal={registerOpenUserModal}
            registerBackFromSubView={registerCloseUserSubView}
            onViewUserOrders={() => handleNavigateAdmin('orders')}
          />
        )}

        {route.adminTab === 'payments' && (
          <PaymentManagePage
            adminSubPath={route.adminSubPath || ''}
            onNavigateSubPath={(subPath) => handleNavigateAdmin('payments', subPath)}
            registerBackFromSubView={registerClosePaymentSubView}
            onViewLinkedOrder={(orderCode) => handleNavigateAdmin('orders', orderCode)}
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
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  alignItems: 'flex-start',
                }}
              >
                <h2 className="dashboard-card__title">{activeNavItem.title}</h2>
                <p className="dashboard-card__subtitle">
                  Giao diện chi tiết mục <strong>{activeNavItem.label}</strong> đang được hoàn
                  thiện.
                </p>
                <button
                  type="button"
                  className="pending-page__btn pending-page__btn--primary"
                  onClick={() => handleNavigateAdmin('dashboard')}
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
      activePage={headerActivePage}
      cartCount={currentUser ? cartSummary.totalQty : 0}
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
          currentUser={currentUser}
          addresses={addresses}
          onPlaceOrder={handlePlaceOrder}
          onNavigate={handleNavigate}
        />
      )}

      {route.page === 'orders' && (
        <OrdersPage
          orders={orders}
          isLoading={isLoadingCustomerData}
          onCancelOrder={handleCancelOrder}
          onReorder={handleReorder}
          onNavigate={handleNavigate}
          onViewOrder={handleViewOrder}
        />
      )}

      {route.page === 'order-detail' && (
        <OrderDetailPage
          key={route.orderId}
          orderId={route.orderId}
          order={orders.find((item) => item.id === route.orderId) || null}
          onCancelOrder={handleCancelOrder}
          onNavigate={handleNavigate}
          onViewDetail={handleViewDetail}
          onOpenChat={() => setIsChatOpen(true)}
        />
      )}

      {route.page === 'profile' && (
        <ProfilePage
          key={currentUser?.id || 'guest'}
          activeTab={route.profileTab || 'info'}
          onTabChange={(tab) => handleNavigate('profile', null, 'all', null, tab)}
          currentUser={currentUser}
          addresses={addresses}
          onAddAddress={handleAddAddress}
          onSetDefaultAddress={handleSetDefaultAddress}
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
