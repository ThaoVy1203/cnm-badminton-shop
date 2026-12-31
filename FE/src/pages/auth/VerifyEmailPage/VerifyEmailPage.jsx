import { useEffect, useState } from 'react'
import { verifyEmailApi } from '../../../api/authApi'
import logoHeader from '../../../assets/images/logo_header.png'
import { Alert } from '../../../components/common/Toast/Toast'
import '../Auth.css'

function VerifyEmailPage({ token = '', onNavigate, onNotify }) {
  const [status, setStatus] = useState(token ? 'loading' : 'error')
  const [message, setMessage] = useState(
    token ? 'Đang xác nhận địa chỉ email của bạn...' : 'Liên kết xác thực bị thiếu mã token.',
  )

  useEffect(() => {
    if (!token) return

    let active = true
    verifyEmailApi(token)
      .then((data) => {
        if (!active) return
        const msg = data.message || 'Xác nhận email thành công!'
        setStatus('success')
        setMessage(msg)
        onNotify?.(msg, 'success')
      })
      .catch((error) => {
        if (!active) return
        const msg =
          error.response?.data?.message ||
          'Liên kết xác thực không hợp lệ hoặc đã hết hạn.'
        setStatus('error')
        setMessage(msg)
        onNotify?.(msg, 'error')
      })

    return () => {
      active = false
    }
  }, [token, onNotify])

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
        <section className="auth-card" aria-label="Xác nhận email">
          <div className="auth-card__head">
            <h1 className="auth-card__title">
              {status === 'loading'
                ? 'Đang xác nhận...'
                : status === 'success'
                  ? 'Xác nhận thành công'
                  : 'Xác nhận không thành công'}
            </h1>
            <p className="auth-card__subtitle">
              {status === 'loading'
                ? 'Vui lòng chờ trong giây lát.'
                : 'Kết quả xác thực địa chỉ email tài khoản Goodminton.'}
            </p>
          </div>

          <Alert type={status === 'loading' ? 'info' : status}>{message}</Alert>

          <button
            type="button"
            className="auth-submit-btn"
            disabled={status === 'loading'}
            onClick={() => onNavigate?.('login')}
          >
            Đi tới trang Đăng nhập
          </button>

          {status === 'error' && (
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
                Đăng ký lại
              </a>
            </p>
          )}
        </section>
      </main>
    </div>
  )
}

export default VerifyEmailPage
