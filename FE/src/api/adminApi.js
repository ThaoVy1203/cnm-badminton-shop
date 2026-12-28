import api from './axios'

export async function getAdminDashboardApi(params = {}) {
  const { data } = await api.get('/admin/dashboard', { params })
  return data.data
}

export async function getAdminProductsApi(params = {}) {
  const { data } = await api.get('/admin/products', { params })
  return {
    items: data.data || [],
    kpi: data.kpi || {},
    categories: data.categories || [],
  }
}

export async function getAdminProductDetailApi(id) {
  const { data } = await api.get(`/admin/products/${encodeURIComponent(id)}`)
  return data.data
}

export async function getAdminCategoriesApi() {
  const { data } = await api.get('/admin/categories')
  return data.data || []
}

export async function getAdminCategoryDetailApi(id) {
  const { data } = await api.get(`/admin/categories/${encodeURIComponent(id)}`)
  return data.data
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

export async function getAdminOrdersApi(params = {}) {
  const { data } = await api.get('/admin/orders', { params })
  return {
    items: data.data || [],
    counts: data.counts || {},
  }
}

export async function getAdminOrderDetailApi(idOrCode) {
  const { data } = await api.get(`/admin/orders/${encodeURIComponent(idOrCode)}`)
  return data.data
}

export async function getAdminUsersApi(params = {}) {
  const { data } = await api.get('/admin/users', { params })
  return {
    items: data.data || [],
    kpi: data.kpi || {},
  }
}

export async function getAdminUserDetailApi(id) {
  const { data } = await api.get(`/admin/users/${encodeURIComponent(id)}`)
  return data.data
}

export async function getAdminPaymentsApi(params = {}) {
  const { data } = await api.get('/admin/payments', { params })
  return {
    items: data.data || [],
    kpi: data.kpi || {},
  }
}

export async function getAdminPaymentDetailApi(id) {
  const { data } = await api.get(`/admin/payments/${encodeURIComponent(id)}`)
  return data.data
}
