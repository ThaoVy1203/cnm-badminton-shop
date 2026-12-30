import axios from 'axios'

const TOKEN_KEY = 'goodminton_token'
export const CHAT_KEY = 'goodminton_chat_v1'
const apiBaseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '')

export function resolveAssetUrl(url) {
  if (!url) return ''
  if (typeof url === 'string' && url.startsWith('/storage/')) {
    return `${apiBaseUrl}${url}`
  }
  return url
}

export function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY)
}

export function setAuthToken(token, remember = true) {
  clearAuthToken()
  if (!token) return
  if (remember) {
    localStorage.setItem(TOKEN_KEY, token)
  } else {
    sessionStorage.setItem(TOKEN_KEY, token)
  }
}

export function clearAuthToken() {
  sessionStorage.removeItem(CHAT_KEY)
  localStorage.removeItem(TOKEN_KEY)
  sessionStorage.removeItem(TOKEN_KEY)
}

const api = axios.create({
  baseURL: `${apiBaseUrl}/api`,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = getAuthToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type']
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = error.config?.url || ''
    if (
      error.response?.status === 401 &&
      !requestUrl.includes('/login') &&
      !requestUrl.includes('/register') &&
      !requestUrl.includes('/auth/social/exchange') &&
      getAuthToken()
    ) {
      clearAuthToken()
      window.dispatchEvent(new Event('auth:unauthorized'))
    }
    return Promise.reject(error)
  },
)

export default api
