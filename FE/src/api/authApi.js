import api from './axios'

const SOCIAL_PROVIDER_LABELS = {
  google: 'Google',
  facebook: 'Facebook',
}

export async function registerApi({
  name,
  username,
  email,
  gender = 'male',
  password,
  passwordConfirmation,
}) {
  const { data } = await api.post('/register', {
    name,
    username,
    email,
    gender,
    password,
    password_confirmation: passwordConfirmation,
  })
  return data
}

export async function verifyEmailApi(token) {
  const { data } = await api.post('/verify-email', { token })
  return data
}

export async function loginApi({ login, password }) {
  const { data } = await api.post('/login', { login, password })
  return data
}

export async function forgotPasswordApi(email) {
  const { data } = await api.post('/forgot-password', { email })
  return data
}

export async function resetPasswordApi({ email, otp, password, passwordConfirmation }) {
  const { data } = await api.post('/reset-password', {
    email,
    otp,
    password,
    password_confirmation: passwordConfirmation,
  })
  return data
}

export async function getMeApi() {
  const { data } = await api.get('/me')
  return data
}

export async function updateMeApi({ name, phone, email, dob, gender }) {
  const { data } = await api.put('/me', {
    name,
    phone,
    email,
    dob,
    gender,
  })
  return data
}

export async function updatePasswordApi({ currentPassword, password, passwordConfirmation }) {
  const { data } = await api.put('/me/password', {
    current_password: currentPassword || undefined,
    password,
    password_confirmation: passwordConfirmation,
  })
  return data
}

export async function logoutApi(token) {
  const headers = token ? { Authorization: `Bearer ${token}` } : undefined
  const { data } = await api.post('/logout', {}, { headers })
  return data
}

export function getSocialAuthRedirectUrl(provider, intent = 'login') {
  const baseUrl = (api.defaults.baseURL || 'http://localhost:8000/api').replace(/\/$/, '')
  const safeIntent = intent === 'register' ? 'register' : 'login'
  return `${baseUrl}/auth/${encodeURIComponent(provider)}/redirect?intent=${encodeURIComponent(safeIntent)}`
}

export async function exchangeSocialCodeApi(code) {
  const { data } = await api.post('/auth/social/exchange', { code })
  return data
}

export function getSocialErrorMessage(errorCode, provider = '') {
  const providerLabel = SOCIAL_PROVIDER_LABELS[provider] || 'mạng xã hội'

  switch (errorCode) {
    case 'cancelled':
      return `Bạn đã hủy đăng nhập bằng ${providerLabel}.`
    case 'provider_not_configured':
      return `Đăng nhập bằng ${providerLabel} chưa được cấu hình Client ID / Secret trên máy chủ.`
    case 'unsupported_provider':
      return 'Phương thức đăng nhập mạng xã hội này chưa được hỗ trợ.'
    case 'invalid_state':
      return `Phiên xác thực ${providerLabel} đã hết hạn hoặc không hợp lệ. Vui lòng thử lại.`
    case 'oauth_failed':
      return `Không thể xác thực với ${providerLabel}. Vui lòng thử lại sau.`
    case 'email_missing':
      return `Tài khoản ${providerLabel} của bạn chưa cung cấp địa chỉ email. Vui lòng cấp quyền email hoặc dùng phương thức đăng nhập khác.`
    case 'email_exists_password':
      return 'Email này đã được đăng ký bằng mật khẩu. Vui lòng đăng nhập bằng tên đăng nhập/email và mật khẩu.'
    case 'email_exists_google':
      return 'Email này đã được đăng ký bằng Google. Vui lòng tiếp tục đăng nhập bằng Google.'
    case 'email_exists_facebook':
      return 'Email này đã được đăng ký bằng Facebook. Vui lòng tiếp tục đăng nhập bằng Facebook.'
    case 'email_exists_other':
      return 'Email này đã được đăng ký bằng một phương thức đăng nhập khác. Vui lòng sử dụng đúng phương thức đã đăng ký.'
    case 'account_locked':
      return 'Tài khoản của bạn đã bị tạm khóa.'
    default:
      return `Đăng nhập bằng ${providerLabel} không thành công. Vui lòng thử lại.`
  }
}
