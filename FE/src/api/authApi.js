import api from './axios'

export async function loginApi({ login, password }) {
  const { data } = await api.post('/login', { login, password })
  return data
}

export async function getMeApi() {
  const { data } = await api.get('/me')
  return data
}

export async function logoutApi(token) {
  const headers = token ? { Authorization: `Bearer ${token}` } : undefined
  const { data } = await api.post('/logout', {}, { headers })
  return data
}
