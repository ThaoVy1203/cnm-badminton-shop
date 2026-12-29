import { useState } from 'react'
import { getSocialAuthRedirectUrl, registerApi } from '../../../api/authApi'
import logoHeader from '../../../assets/images/logo_header.png'
import '../Auth.css'

function RegisterPage({ onNavigate, onLoginSuccess, notice = '', noticeType = 'info' }) {
  const [formData, setFormData] = useState({
    fullName: '',
    username: '',
    email: '',
    gender: 'male',
    password: '',
    confirmPassword: '',
    agreeTerms: false,
  })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [redirectingProvider, setRedirectingProvider] = useState('')
  const [feedback, setFeedback] = useState(null)

  const displayFeedback = feedback || (notice ? { type: noticeType, text: notice } : null)

  const handleFieldChange = (field) => (event) => {
    const value =
      event.target.type === 'checkbox' ? event.target.checked : event.target.value
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting) return

    if (formData.password.length < 8) {
      setFeedback({
        type: 'error',
        text: 'Mật khẩu cần tối thiểu 8 ký tự.',
      })
      return
    }
    if (formData.password !== formData.confirmPassword) {
      setFeedback({
        type: 'error',
        text: 'Mật khẩu xác nhận không khớp.',
      })
      return
    }

    setFeedback(null)
    setIsSubmitting(true)

    try {
      const data = await registerApi({
        name: formData.fullName.trim(),
        username: formData.username.trim(),
        email: formData.email.trim(),
        gender: formData.gender,
        password: formData.password,
        passwordConfirmation: formData.confirmPassword,
      })

      if (onLoginSuccess) {
        onLoginSuccess(data.user, data.token, true)
      } else {
        setFeedback({
          type: 'success',
          text: data.message || 'Đăng ký thành công! Chào mừng bạn đến với Goodminton.',
        })
      }
    } catch (error) {
      const validationErrors = error.response?.data?.errors
      const firstValidationError = validationErrors
        ? Object.values(validationErrors).flat()[0]
        : null
      setFeedback({
        type: 'error',
        text:
          firstValidationError ||
          error.response?.data?.message ||
          'Không thể đăng ký tài khoản. Vui lòng thử lại.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSocialRegister = (provider) => {
    if (redirectingProvider) return
    setFeedback(null)
    setRedirectingProvider(provider)
    window.location.assign(getSocialAuthRedirectUrl(provider, 'register'))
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
        <section className="auth-card" aria-label="Đăng ký tài khoản">
          <div className="auth-card__head">
            <h1 className="auth-card__title">Đăng ký tài khoản</h1>
          </div>

          {displayFeedback && (
            <div
              className={`auth-feedback ${displayFeedback.type === 'error' ? 'auth-feedback--error' : ''}`}
              role="status"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                {displayFeedback.type === 'error'
                  ? 'error'
                  : displayFeedback.type === 'info'
                    ? 'info'
                    : 'check_circle'}
              </span>
              <span>{displayFeedback.text}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="auth-grid-2">
              <div className="auth-field">
                <label htmlFor="reg-fullname" className="auth-field__label">
                  Họ và tên
                </label>
                <input
                  id="reg-fullname"
                  type="text"
                  required
                  placeholder="Nguyễn Minh Tuấn"
                  value={formData.fullName}
                  onChange={handleFieldChange('fullName')}
                  className="auth-field__input"
                />
              </div>

              <div className="auth-field">
                <label htmlFor="reg-username" className="auth-field__label">
                  Tên đăng nhập
                </label>
                <input
                  id="reg-username"
                  type="text"
                  required
                  placeholder="minhtuan"
                  value={formData.username}
                  onChange={handleFieldChange('username')}
                  className="auth-field__input"
                />
              </div>
            </div>

            <div className="auth-field">
              <label htmlFor="reg-email" className="auth-field__label">
                Email
              </label>
              <input
                id="reg-email"
                type="email"
                required
                placeholder="minhtuan@gmail.com"
                value={formData.email}
                onChange={handleFieldChange('email')}
                className="auth-field__input"
              />
            </div>

            <div className="auth-field">
              <span className="auth-field__label">Giới tính</span>
              <div className="auth-radios">
                <label className="auth-radio-label">
                  <input
                    type="radio"
                    name="reg-gender"
                    value="male"
                    checked={formData.gender === 'male'}
                    onChange={handleFieldChange('gender')}
                  />
                  <span>Nam</span>
                </label>
                <label className="auth-radio-label">
                  <input
                    type="radio"
                    name="reg-gender"
                    value="female"
                    checked={formData.gender === 'female'}
                    onChange={handleFieldChange('gender')}
                  />
                  <span>Nữ</span>
                </label>
                <label className="auth-radio-label">
                  <input
                    type="radio"
                    name="reg-gender"
                    value="other"
                    checked={formData.gender === 'other'}
                    onChange={handleFieldChange('gender')}
                  />
                  <span>Khác</span>
                </label>
              </div>
            </div>

            <div className="auth-field">
              <label htmlFor="reg-password" className="auth-field__label">
                Mật khẩu
              </label>
              <div className="auth-password-wrap">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="Tối thiểu 8 ký tự"
                  value={formData.password}
                  onChange={handleFieldChange('password')}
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
              <label htmlFor="reg-confirm-password" className="auth-field__label">
                Xác nhận mật khẩu
              </label>
              <div className="auth-password-wrap">
                <input
                  id="reg-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  placeholder="Nhập lại mật khẩu"
                  value={formData.confirmPassword}
                  onChange={handleFieldChange('confirmPassword')}
                  className="auth-field__input"
                />
                <button
                  type="button"
                  aria-label="Hiện hoặc ẩn mật khẩu xác nhận"
                  className="auth-eye-btn"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    {showConfirmPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            <label className="auth-check-label auth-check-label--top">
              <input
                type="checkbox"
                required
                checked={formData.agreeTerms}
                onChange={handleFieldChange('agreeTerms')}
              />
              <span>
                Tôi đồng ý với Điều khoản dịch vụ và Chính sách bảo mật của Goodminton.
              </span>
            </label>

            <button type="submit" className="auth-submit-btn" disabled={isSubmitting}>
              {isSubmitting ? 'Đang tạo tài khoản...' : 'Đăng ký'}
            </button>
          </form>

          <div className="auth-divider">
            <div className="auth-divider__line" />
            <span className="auth-divider__text">Hoặc đăng ký nhanh với</span>
            <div className="auth-divider__line" />
          </div>

          <div className="auth-socials">
            <button
              type="button"
              className="auth-social-btn"
              disabled={Boolean(redirectingProvider)}
              onClick={() => handleSocialRegister('google')}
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
              disabled={Boolean(redirectingProvider)}
              onClick={() => handleSocialRegister('facebook')}
            >
              <svg viewBox="0 0 24 24" fill="#1877F2" aria-hidden="true">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
              </svg>
              <span>{redirectingProvider === 'facebook' ? 'Đang chuyển...' : 'Facebook'}</span>
            </button>
          </div>

          <p className="auth-switch">
            Đã có tài khoản?
            <a
              href="#/login"
              className="auth-switch__link"
              onClick={(event) => {
                event.preventDefault()
                onNavigate?.('login')
              }}
            >
              Đăng nhập
            </a>
          </p>
        </section>
      </main>
    </div>
  )
}

export default RegisterPage
