import { useState } from 'react'
import {
  forgotPasswordApi,
  getSocialAuthRedirectUrl,
  loginApi,
  resetPasswordApi,
} from '../../../api/authApi'
import logoHeader from '../../../assets/images/logo_header.png'
import '../Auth.css'

function extractApiError(error, fallbackMessage) {
  const validationErrors = error.response?.data?.errors
  const firstValidationError = validationErrors
    ? Object.values(validationErrors).flat()[0]
    : null
  return firstValidationError || error.response?.data?.message || fallbackMessage
}

function LoginPage({
  initialView = 'login',
  onNavigate,
  onLoginSuccess,
  notice = '',
  noticeType = 'info',
}) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [redirectingProvider, setRedirectingProvider] = useState('')
  const [feedback, setFeedback] = useState(null)

  // Forgot / Reset password state
  const [authView, setAuthView] = useState(initialView) // 'login' | 'forgot' | 'reset'
  const [prevInitialView, setPrevInitialView] = useState(initialView)

  if (initialView !== prevInitialView) {
    setPrevInitialView(initialView)
    setAuthView(initialView)
  }
  const [resetEmail, setResetEmail] = useState('')
  const [resetOtp, setResetOtp] = useState('')
  const [resetPassword, setResetPassword] = useState('')
  const [resetPasswordConfirm, setResetPasswordConfirm] = useState('')

  const displayFeedback = feedback || (notice ? { type: noticeType, text: notice } : null)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting) return

    setFeedback(null)
    setIsSubmitting(true)

    try {
      const data = await loginApi({
        login: username.trim(),
        password,
      })
      onLoginSuccess?.(data.user, data.token, remember)
    } catch (error) {
      setFeedback({
        type: 'error',
        text: extractApiError(error, 'Không thể kết nối máy chủ. Vui lòng thử lại.'),
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleForgotSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting) return

    setFeedback(null)
    setIsSubmitting(true)

    try {
      const data = await forgotPasswordApi(resetEmail.trim())
      const devHint = data.dev_otp ? ` (Mã OTP dev: ${data.dev_otp})` : ''
      setFeedback({
        type: 'info',
        text: `${data.message}${devHint}`,
      })
      setAuthView('reset')
    } catch (error) {
      setFeedback({
        type: 'error',
        text: extractApiError(error, 'Không thể gửi mã OTP. Vui lòng kiểm tra lại email.'),
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleResetSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting) return

    if (resetPassword.length < 8) {
      setFeedback({ type: 'error', text: 'Mật khẩu mới cần tối thiểu 8 ký tự.' })
      return
    }
    if (resetPassword !== resetPasswordConfirm) {
      setFeedback({ type: 'error', text: 'Mật khẩu xác nhận không khớp.' })
      return
    }

    setFeedback(null)
    setIsSubmitting(true)

    try {
      const data = await resetPasswordApi({
        email: resetEmail.trim(),
        otp: resetOtp.trim(),
        password: resetPassword,
        passwordConfirmation: resetPasswordConfirm,
      })
      setFeedback({
        type: 'info',
        text: data.message || 'Đặt lại mật khẩu thành công. Vui lòng đăng nhập.',
      })
      setUsername(resetEmail.trim())
      setPassword('')
      setResetOtp('')
      setResetPassword('')
      setResetPasswordConfirm('')
      setAuthView('login')
    } catch (error) {
      setFeedback({
        type: 'error',
        text: extractApiError(error, 'Không thể đặt lại mật khẩu. Vui lòng thử lại.'),
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSocialLogin = (provider) => {
    if (isSubmitting || redirectingProvider) return
    setFeedback(null)
    setRedirectingProvider(provider)
    window.location.assign(getSocialAuthRedirectUrl(provider, 'login'))
  }

  return (
    <div className="auth-page">
      <header className="auth-header">
        <div className="container auth-header__inner">
          <a
            href="#/home"
            className="auth-brand"
            onClick={(event) => {
              event.preventDefault()
              onNavigate?.('home')
            }}
          >
            <img src={logoHeader} alt="Logo Goodminton" className="auth-brand__logo" />
            <div className="auth-brand__text">
              <span className="auth-brand__name">Goodminton</span>
              <span className="auth-brand__tagline">Badminton Store</span>
            </div>
          </a>

          <a
            href="#/home"
            className="auth-back-link"
            onClick={(event) => {
              event.preventDefault()
              onNavigate?.('home')
            }}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_back
            </span>
            <span>Về trang chủ</span>
          </a>
        </div>
      </header>

      <main className="auth-main">
        <section className="auth-card" aria-label="Đăng nhập tài khoản">
          <div className="auth-card__head">
            <h1 className="auth-card__title">
              {authView === 'login'
                ? 'Đăng nhập'
                : authView === 'forgot'
                  ? 'Quên mật khẩu'
                  : 'Đặt lại mật khẩu'}
            </h1>
            <p className="auth-card__subtitle">
              {authView === 'login'
                ? 'Chào mừng bạn quay lại Goodminton Badminton Store.'
                : authView === 'forgot'
                  ? 'Nhập email tài khoản để nhận mã OTP 6 chữ số.'
                  : 'Nhập mã OTP vừa nhận và mật khẩu mới cho tài khoản của bạn.'}
            </p>
          </div>

          {displayFeedback && (
            <div
              className={`auth-feedback ${displayFeedback.type === 'error' ? 'auth-feedback--error' : ''}`}
              role="status"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                {displayFeedback.type === 'error' ? 'error' : 'info'}
              </span>
              <span>{displayFeedback.text}</span>
            </div>
          )}

          {authView === 'forgot' ? (
            <form className="auth-form" onSubmit={handleForgotSubmit}>
              <div className="auth-field">
                <label htmlFor="forgot-email" className="auth-field__label">
                  Email tài khoản
                </label>
                <input
                  id="forgot-email"
                  type="email"
                  required
                  placeholder="minhtuan@gmail.com"
                  value={resetEmail}
                  onChange={(event) => setResetEmail(event.target.value)}
                  className="auth-field__input"
                />
              </div>

              <button
                type="submit"
                className="auth-submit-btn"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Đang gửi OTP...' : 'Gửi mã OTP'}
              </button>

              <p className="auth-switch">
                Nhớ mật khẩu?
                <a
                  href="#/login"
                  className="auth-switch__link"
                  onClick={(event) => {
                    event.preventDefault()
                    setFeedback(null)
                    setAuthView('login')
                    onNavigate?.('login')
                  }}
                >
                  Quay lại đăng nhập
                </a>
              </p>
            </form>
          ) : authView === 'reset' ? (
            <form className="auth-form" onSubmit={handleResetSubmit}>
              <div className="auth-field">
                <label htmlFor="reset-email" className="auth-field__label">
                  Email
                </label>
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(event) => setResetEmail(event.target.value)}
                  className="auth-field__input"
                />
              </div>

              <div className="auth-field">
                <label htmlFor="reset-otp" className="auth-field__label">
                  Mã OTP (6 chữ số)
                </label>
                <input
                  id="reset-otp"
                  type="text"
                  required
                  maxLength={6}
                  placeholder="123456"
                  value={resetOtp}
                  onChange={(event) => setResetOtp(event.target.value)}
                  className="auth-field__input"
                />
              </div>

              <div className="auth-field">
                <label htmlFor="reset-password" className="auth-field__label">
                  Mật khẩu mới
                </label>
                <input
                  id="reset-password"
                  type="password"
                  required
                  placeholder="Tối thiểu 8 ký tự"
                  value={resetPassword}
                  onChange={(event) => setResetPassword(event.target.value)}
                  className="auth-field__input"
                />
              </div>

              <div className="auth-field">
                <label htmlFor="reset-password-confirm" className="auth-field__label">
                  Xác nhận mật khẩu mới
                </label>
                <input
                  id="reset-password-confirm"
                  type="password"
                  required
                  placeholder="Nhập lại mật khẩu mới"
                  value={resetPasswordConfirm}
                  onChange={(event) => setResetPasswordConfirm(event.target.value)}
                  className="auth-field__input"
                />
              </div>

              <button
                type="submit"
                className="auth-submit-btn"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Đang xử lý...' : 'Xác nhận đặt lại mật khẩu'}
              </button>

              <p className="auth-switch">
                <a
                  href="#/login"
                  className="auth-switch__link"
                  onClick={(event) => {
                    event.preventDefault()
                    setFeedback(null)
                    setAuthView('login')
                    onNavigate?.('login')
                  }}
                >
                  Quay lại đăng nhập
                </a>
              </p>
            </form>
          ) : (
            <>
              <form className="auth-form" onSubmit={handleSubmit}>
                <div className="auth-field">
                  <label htmlFor="login-username" className="auth-field__label">
                    Tên đăng nhập hoặc Email
                  </label>
                  <input
                    id="login-username"
                    type="text"
                    required
                    placeholder="minhtuan hoặc minhtuan@gmail.com"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    className="auth-field__input"
                  />
                </div>

                <div className="auth-field">
                  <label htmlFor="login-password" className="auth-field__label">
                    Mật khẩu
                  </label>
                  <div className="auth-password-wrap">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="Nhập mật khẩu"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className="auth-field__input"
                    />
                    <button
                      type="button"
                      aria-label="Hiện hoặc ẩn mật khẩu"
                      className="auth-eye-btn"
                      onClick={() => setShowPassword((prev) => !prev)}
                    >
                      <span className="material-symbols-outlined" aria-hidden="true">
                        {showPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="auth-row">
                  <label className="auth-check-label">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(event) => setRemember(event.target.checked)}
                    />
                    <span>Ghi nhớ đăng nhập</span>
                  </label>
                  <a
                    href="#/forgot-password"
                    className="auth-forgot"
                    onClick={(event) => {
                      event.preventDefault()
                      setFeedback(null)
                      setAuthView('forgot')
                      onNavigate?.('forgot-password')
                    }}
                  >
                    Quên mật khẩu?
                  </a>
                </div>

                <button
                  type="submit"
                  className="auth-submit-btn"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
                </button>
              </form>

              <div className="auth-divider">
                <div className="auth-divider__line" />
                <span className="auth-divider__text">Hoặc đăng nhập với</span>
                <div className="auth-divider__line" />
              </div>

              <div className="auth-socials">
                <button
                  type="button"
                  className="auth-social-btn"
                  disabled={isSubmitting || Boolean(redirectingProvider)}
                  onClick={() => handleSocialLogin('google')}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                  <span>{redirectingProvider === 'google' ? 'Đang chuyển...' : 'Google'}</span>
                </button>

                <button
                  type="button"
                  className="auth-social-btn"
                  disabled={isSubmitting || Boolean(redirectingProvider)}
                  onClick={() => handleSocialLogin('facebook')}
                >
                  <svg viewBox="0 0 24 24" fill="#1877F2" aria-hidden="true">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                  </svg>
                  <span>{redirectingProvider === 'facebook' ? 'Đang chuyển...' : 'Facebook'}</span>
                </button>
              </div>

              <p className="auth-switch">
                Chưa có tài khoản?
                <a
                  href="#/register"
                  className="auth-switch__link"
                  onClick={(event) => {
                    event.preventDefault()
                    onNavigate?.('register')
                  }}
                >
                  Đăng ký ngay
                </a>
              </p>
            </>
          )}
        </section>
      </main>
    </div>
  )
}

export default LoginPage
