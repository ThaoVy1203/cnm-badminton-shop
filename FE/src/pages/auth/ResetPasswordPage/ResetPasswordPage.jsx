import { useState } from 'react'
import { resetPasswordApi } from '../../../api/authApi'
import logoHeader from '../../../assets/images/logo_header.png'
import { Alert } from '../../../components/common/Toast/Toast'
import '../Auth.css'

function extractApiError(error, fallback) {
  const validationErrors = error.response?.data?.errors
  const firstValidationError = validationErrors
    ? Object.values(validationErrors).flat()[0]
    : null
  return firstValidationError || error.response?.data?.message || fallback
}

function ResetPasswordPage({ initialEmail = '', initialOtp = '', onNavigate, onNotify }) {
  const [email, setEmail] = useState(initialEmail)
  const [otp, setOtp] = useState(initialOtp)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [done, setDone] = useState(false)
  const [feedback, setFeedback] = useState(
    !initialOtp
      ? { type: 'warning', text: 'Vui lòng nhập email và mã OTP 6 chữ số từ hộp thư.' }
      : null,
  )

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting) return

    if (!/^\d{6}$/.test(otp.trim())) {
      setFeedback({ type: 'error', text: 'Mã OTP gồm đúng 6 chữ số.' })
      return
    }
    if (password.length < 8) {
      setFeedback({ type: 'error', text: 'Mật khẩu mới cần tối thiểu 8 ký tự.' })
      return
    }
    if (password !== confirmPassword) {
      setFeedback({ type: 'error', text: 'Mật khẩu xác nhận không khớp.' })
      return
    }

    setFeedback(null)
    setIsSubmitting(true)

    try {
      const data = await resetPasswordApi({
        email: email.trim(),
        otp: otp.trim(),
        password,
        passwordConfirmation: confirmPassword,
      })
      const msg = data.message || 'Đặt lại mật khẩu thành công. Bạn có thể đăng nhập ngay.'
      setDone(true)
      setFeedback({ type: 'success', text: msg })
      onNotify?.(msg, 'success')
    } catch (error) {
      const msg = extractApiError(error, 'Mã OTP không hợp lệ hoặc đã hết hạn.')
      setFeedback({ type: 'error', text: msg })
      onNotify?.(msg, 'error')
    } finally {
      setIsSubmitting(false)
    }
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
        </div>
      </header>

      <main className="auth-main">
        <section className="auth-card" aria-label="Đặt lại mật khẩu">
          <div className="auth-card__head">
            <h1 className="auth-card__title">Đặt lại mật khẩu</h1>
            <p className="auth-card__subtitle">
              Nhập mật khẩu mới cho tài khoản Goodminton của bạn.
            </p>
          </div>

          {feedback && <Alert type={feedback.type}>{feedback.text}</Alert>}

          {done ? (
            <button
              type="button"
              className="auth-submit-btn"
              onClick={() => onNavigate?.('login')}
            >
              Đăng nhập ngay
            </button>
          ) : (
            <form className="auth-form" onSubmit={handleSubmit}>
              <div className="auth-field">
                <label htmlFor="rp-email" className="auth-field__label">
                  Email tài khoản
                </label>
                <input
                  id="rp-email"
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="auth-field__input"
                />
              </div>

              <div className="auth-field">
                <label htmlFor="rp-otp" className="auth-field__label">
                  Mã OTP (6 chữ số)
                </label>
                <input
                  id="rp-otp"
                  type="text"
                  required
                  maxLength={6}
                  placeholder="123456"
                  value={otp}
                  onChange={(event) => setOtp(event.target.value)}
                  className="auth-field__input"
                />
              </div>

              <div className="auth-field">
                <label htmlFor="rp-password" className="auth-field__label">
                  Mật khẩu mới
                </label>
                <div className="auth-password-wrap">
                  <input
                    id="rp-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Tối thiểu 8 ký tự"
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

              <div className="auth-field">
                <label htmlFor="rp-confirm" className="auth-field__label">
                  Xác nhận mật khẩu mới
                </label>
                <input
                  id="rp-confirm"
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="Nhập lại mật khẩu mới"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  className="auth-field__input"
                />
              </div>

              <button type="submit" className="auth-submit-btn" disabled={isSubmitting}>
                {isSubmitting ? 'Đang cập nhật...' : 'Xác nhận đặt lại mật khẩu'}
              </button>

              <p className="auth-switch">
                Mã hết hạn?
                <a
                  href="#/forgot-password"
                  className="auth-switch__link"
                  onClick={(event) => {
                    event.preventDefault()
                    onNavigate?.('forgot-password')
                  }}
                >
                  Gửi lại mã OTP
                </a>
              </p>
            </form>
          )}
        </section>
      </main>
    </div>
  )
}

export default ResetPasswordPage
