import api from './axios'

export async function getAdminDashboardApi(params = {}) {
  const { data } = await api.get('/admin/dashboard', { params })
  return data.data
}

export async function getAdminBrandsApi() {
  const { data } = await api.get('/admin/brands')
  return data.data || []
}

export async function getAdminColorsApi() {
  const { data } = await api.get('/admin/colors')
  return data.data || []
}

export async function getAdminSizesApi() {
  const { data } = await api.get('/admin/sizes')
  return data.data || []
}

export async function getAdminProductsApi(params = {}) {
  const { data } = await api.get('/admin/products', { params })
  return {
    items: data.data || [],
    meta: data.meta || {},
    kpi: data.kpi || {},
    categories: data.categories || [],
  }
}

export async function getAdminProductDetailApi(id) {
  const { data } = await api.get(`/admin/products/${encodeURIComponent(id)}`)
  return data.data
}

export async function createAdminProductApi(payload) {
  const { data } = await api.post('/admin/products', payload)
  return data
}

export async function updateAdminProductApi(id, payload) {
  if (payload instanceof FormData) {
    payload.append('_method', 'PUT')
    const { data } = await api.post(`/admin/products/${encodeURIComponent(id)}`, payload)
    return data
  }
  const { data } = await api.put(`/admin/products/${encodeURIComponent(id)}`, payload)
  return data
}

export async function deleteAdminProductApi(id) {
  const { data } = await api.delete(`/admin/products/${encodeURIComponent(id)}`)
  return data
}

export async function uploadProductImages(productId, files) {
  const body = new FormData()
  files.forEach((file) => body.append('images[]', file))
  const { data } = await api.post(`/admin/products/${productId}/images`, body)
  return data
}

export async function setPrimaryProductImage(productId, imageId) {
  const { data } = await api.patch(`/admin/products/${productId}/images/${imageId}/primary`)
  return data
}

export async function deleteProductImage(productId, imageId) {
  const { data } = await api.delete(`/admin/products/${productId}/images/${imageId}`)
  return data
}

export async function createAdminVariantApi(productId, payload) {
  const { data } = await api.post(`/admin/products/${encodeURIComponent(productId)}/variants`, payload)
  return data
}

export async function updateAdminVariantApi(variantId, payload) {
  const { data } = await api.put(`/admin/variants/${encodeURIComponent(variantId)}`, payload)
  return data
}

export async function deleteAdminVariantApi(variantId) {
  const { data } = await api.delete(`/admin/variants/${encodeURIComponent(variantId)}`)
  return data
}

export async function getAdminCategoriesApi() {
  const { data } = await api.get('/admin/categories')
  return data.data || []
}

export async function getAdminCategoryDetailApi(id) {
  const { data } = await api.get(`/admin/categories/${encodeURIComponent(id)}`)
  return data.data
}

export async function createAdminCategoryApi(payload) {
  const { data } = await api.post('/admin/categories', payload)
  return data
}

export async function updateAdminCategoryApi(id, payload) {
  if (payload instanceof FormData) {
    payload.append('_method', 'PUT')
    const { data } = await api.post(`/admin/categories/${encodeURIComponent(id)}`, payload)
    return data
  }
  const { data } = await api.put(`/admin/categories/${encodeURIComponent(id)}`, payload)
  return data
}

export async function toggleAdminCategoryVisibilityApi(id, isVisible) {
  const { data } = await api.patch(`/admin/categories/${encodeURIComponent(id)}/visibility`, {
    is_visible: isVisible,
  })
  return data
}

export async function deleteAdminCategoryApi(id) {
  const { data } = await api.delete(`/admin/categories/${encodeURIComponent(id)}`)
  return data
}

export async function createAdminSubcategoryApi(categoryId, payload) {
  const { data } = await api.post(
    `/admin/categories/${encodeURIComponent(categoryId)}/subcategories`,
    payload,
  )
  return data
}

export async function updateAdminSubcategoryApi(id, payload) {
  const { data } = await api.put(`/admin/subcategories/${encodeURIComponent(id)}`, payload)
  return data
}

export async function deleteAdminSubcategoryApi(id) {
  const { data } = await api.delete(`/admin/subcategories/${encodeURIComponent(id)}`)
  return data
}

export async function getAdminWarrantiesApi(params = {}) {
  const { data } = await api.get('/admin/warranties', { params })
  return {
    items: data.data || [],
    kpi: data.kpi || {},
    categories: data.categories || [],
  }
}

export async function getAdminWarrantyDetailApi(productId) {
  const { data } = await api.get(`/admin/warranties/${encodeURIComponent(productId)}`)
  return data.data
}

export async function updateAdminWarrantyApi(productId, { warrantyMonths, warrantyNote }) {
  const { data } = await api.put(`/admin/warranties/${encodeURIComponent(productId)}`, {
    warranty_months: warrantyMonths,
    warranty_note: warrantyNote,
  })
  return data
}

export async function getAdminOrdersApi(params = {}) {
  const { data } = await api.get('/admin/orders', { params })
  return {
    items: data.data || [],
    meta: data.meta || {},
    counts: data.counts || {},
  }
}

export async function getAdminOrderDetailApi(idOrCode) {
  const { data } = await api.get(`/admin/orders/${encodeURIComponent(idOrCode)}`)
  return data.data
}

export async function updateAdminOrderStatusApi(idOrCode, { status, cancelReason }) {
  const { data } = await api.patch(`/admin/orders/${encodeURIComponent(idOrCode)}/status`, {
    status,
    cancel_reason: cancelReason || undefined,
  })
  return data
}

export async function updateAdminOrderShippingApi(idOrCode, payload) {
  const { data } = await api.patch(`/admin/orders/${encodeURIComponent(idOrCode)}/shipping`, payload)
  return data
}

export async function updateAdminOrderApi(idOrCode, payload) {
  const { data } = await api.put(`/admin/orders/${encodeURIComponent(idOrCode)}`, payload)
  return data
}

export async function getAdminUsersApi(params = {}) {
  const { data } = await api.get('/admin/users', { params })
  return {
    items: data.data || [],
    meta: data.meta || {},
    kpi: data.kpi || {},
  }
}

export async function getAdminUserDetailApi(id) {
  const { data } = await api.get(`/admin/users/${encodeURIComponent(id)}`)
  return data.data
}

export async function createAdminUserApi(payload) {
  const { data } = await api.post('/admin/users', payload)
  return data
}

export async function updateAdminUserApi(id, payload) {
  const { data } = await api.put(`/admin/users/${encodeURIComponent(id)}`, payload)
  return data
}

export async function updateAdminUserStatusApi(id, status) {
  const { data } = await api.patch(`/admin/users/${encodeURIComponent(id)}/status`, {
    status,
  })
  return data
}

export async function getAdminPaymentsApi(params = {}) {
  const { data } = await api.get('/admin/payments', { params })
  return {
    items: data.data || [],
    meta: data.meta || {},
    kpi: data.kpi || {},
  }
}

export async function getAdminPaymentDetailApi(id) {
  const { data } = await api.get(`/admin/payments/${encodeURIComponent(id)}`)
  return data.data
}

export async function updateAdminPaymentApi(id, { status, paidAt }) {
  const { data } = await api.patch(`/admin/payments/${encodeURIComponent(id)}`, {
    status,
    paid_at: paidAt || undefined,
  })
  return data
}

export async function getAdminReviewsApi(params = {}) {
  const { data } = await api.get('/admin/reviews', { params })
  return {
    items: data.data || [],
    meta: data.meta || {},
    summary: data.summary || {
      total_count: 0,
      approved_count: 0,
      pending_count: 0,
      hidden_count: 0,
      avg_rating: 0,
    },
    categories: data.categories || [],
    products: data.products || [],
  }
}

export async function updateAdminReviewStatusApi(id, status) {
  const { data } = await api.patch(`/admin/reviews/${encodeURIComponent(id)}/status`, {
    status,
  })
  return data
}

export async function replyAdminReviewApi(id, reply) {
  const { data } = await api.post(`/admin/reviews/${encodeURIComponent(id)}/reply`, {
    reply,
  })
  return data
}

export async function deleteAdminReviewApi(id) {
  const { data } = await api.delete(`/admin/reviews/${encodeURIComponent(id)}`)
  return data
}

export async function getAdminEmailsApi() {
  const { data } = await api.get('/admin/emails')
  return data.data || { templates: [], campaigns: [], target_groups: [] }
}

export async function toggleAdminEmailTemplateApi(id, isEnabled) {
  const { data } = await api.patch(`/admin/emails/templates/${encodeURIComponent(id)}`, {
    is_enabled: isEnabled,
  })
  return data
}

export async function sendAdminEmailCampaignApi(payload) {
  const { data } = await api.post('/admin/emails/campaigns', payload)
  return data
}

export async function getAdminSettingsApi() {
  const { data } = await api.get('/admin/settings')
  return data.data || {}
}

export async function updateAdminSettingsApi(payload) {
  const { data } = await api.put('/admin/settings', payload)
  return data
}

export async function getAdminCouponsApi(params = {}) {
  const { data } = await api.get('/admin/coupons', { params })
  return {
    items: data.data || [],
    meta: data.meta || {},
    kpi: data.kpi || {},
  }
}

export async function getAdminCouponDetailApi(id) {
  const { data } = await api.get(`/admin/coupons/${encodeURIComponent(id)}`)
  return data.data
}

export async function createAdminCouponApi(payload) {
  const { data } = await api.post('/admin/coupons', payload)
  return data
}

export async function updateAdminCouponApi(id, payload) {
  const { data } = await api.put(`/admin/coupons/${encodeURIComponent(id)}`, payload)
  return data
}

export async function updateAdminCouponStatusApi(id, isActive) {
  const { data } = await api.patch(`/admin/coupons/${encodeURIComponent(id)}/status`, {
    is_active: isActive,
  })
  return data
}

export async function deleteAdminCouponApi(id) {
  const { data } = await api.delete(`/admin/coupons/${encodeURIComponent(id)}`)
  return data
}

export async function getAdminNotificationsApi(params = {}) {
  const { data } = await api.get('/admin/notifications', { params })
  return {
    items: data.data || [],
    unreadCount: Number(data.unread_count ?? 0),
  }
}

export async function markAdminNotificationReadApi(id) {
  const { data } = await api.patch(`/admin/notifications/${encodeURIComponent(id)}/read`)
  return {
    item: data.data,
    unreadCount: Number(data.unread_count ?? 0),
  }
}

export async function markAllAdminNotificationsReadApi() {
  const { data } = await api.patch('/admin/notifications/read-all')
  return {
    unreadCount: Number(data.unread_count ?? 0),
  }
}

export async function deleteAdminNotificationApi(id) {
  const { data } = await api.delete(`/admin/notifications/${encodeURIComponent(id)}`)
  return {
    unreadCount: Number(data.unread_count ?? 0),
  }
}
