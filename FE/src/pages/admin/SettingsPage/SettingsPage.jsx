import { useState } from 'react'
import './SettingsPage.css'

export default function SettingsPage({ onSettingsSaved }) {
  const [storeName, setStoreName] = useState('Goodminton — Badminton Store')
  const [hotline, setHotline] = useState('1900 6868')
  const [email, setEmail] = useState('support@goodminton.vn')
  const [freeShipThreshold, setFreeShipThreshold] = useState('1.000.000')
  const [address, setAddress] = useState(
    '128 Lý Thường Kiệt, Quận 10, TP. Hồ Chí Minh'
  )

  const handleSubmit = (event) => {
    event.preventDefault()
    onSettingsSaved?.()
  }

  return (
    <form onSubmit={handleSubmit} className="settings-card">
      <div className="settings-grid">
        <div className="settings-field">
          <label htmlFor="set-store-name" className="settings-label">
            Tên cửa hàng
          </label>
          <input
            id="set-store-name"
            type="text"
            value={storeName}
            onChange={(event) => setStoreName(event.target.value)}
            className="settings-input"
          />
        </div>

        <div className="settings-field">
          <label htmlFor="set-hotline" className="settings-label">
            Hotline hỗ trợ
          </label>
          <input
            id="set-hotline"
            type="text"
            value={hotline}
            onChange={(event) => setHotline(event.target.value)}
            className="settings-input"
          />
        </div>

        <div className="settings-field">
          <label htmlFor="set-email" className="settings-label">
            Email liên hệ
          </label>
          <input
            id="set-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="settings-input"
          />
        </div>

        <div className="settings-field">
          <label htmlFor="set-freeship" className="settings-label">
            Ngưỡng miễn phí vận chuyển (₫)
          </label>
          <input
            id="set-freeship"
            type="text"
            value={freeShipThreshold}
            onChange={(event) => setFreeShipThreshold(event.target.value)}
            className="settings-input is-mono"
          />
        </div>

        <div className="settings-field is-full">
          <label htmlFor="set-address" className="settings-label">
            Địa chỉ showroom
          </label>
          <input
            id="set-address"
            type="text"
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            className="settings-input"
          />
        </div>
      </div>

      <div className="settings-footer">
        <span className="settings-status-text">
          Cổng Stripe &amp; Đăng nhập Google/Facebook: Đang hoạt động
        </span>
        <button type="submit" className="settings-submit-btn">
          Lưu cấu hình
        </button>
      </div>
    </form>
  )
}
