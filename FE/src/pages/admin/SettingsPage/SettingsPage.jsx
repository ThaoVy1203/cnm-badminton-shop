import { useEffect, useState } from 'react'
import { getAdminSettingsApi, updateAdminSettingsApi } from '../../../api/adminApi'
import './SettingsPage.css'

export default function SettingsPage({ onSettingsSaved }) {
  const [storeName, setStoreName] = useState('')
  const [hotline, setHotline] = useState('')
  const [email, setEmail] = useState('')
  const [freeShipThreshold, setFreeShipThreshold] = useState('1000000')
  const [address, setAddress] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [feedback, setFeedback] = useState('')

  useEffect(() => {
    let isMounted = true
    getAdminSettingsApi()
      .then((data) => {
        if (!isMounted) return
        setStoreName(data.store_name || '')
        setHotline(data.hotline || '')
        setEmail(data.email || '')
        setFreeShipThreshold(String(data.free_ship_threshold ?? 1000000))
        setAddress(data.address || '')
      })
      .catch(() => {
        if (!isMounted) return
        setFeedback('Không thể tải cấu hình hệ thống.')
      })
      .finally(() => {
        if (!isMounted) return
        setIsLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [])

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSaving) return

    setIsSaving(true)
    setFeedback('')
    try {
      const res = await updateAdminSettingsApi({
        store_name: storeName.trim(),
        hotline: hotline.trim(),
        email: email.trim(),
        free_ship_threshold: freeShipThreshold,
        address: address.trim(),
      })
      if (res.data) {
        setStoreName(res.data.store_name || '')
        setHotline(res.data.hotline || '')
        setEmail(res.data.email || '')
        setFreeShipThreshold(String(res.data.free_ship_threshold ?? 0))
        setAddress(res.data.address || '')
      }
      setFeedback(res.message || 'Đã lưu cấu hình hệ thống.')
      onSettingsSaved?.()
    } catch (error) {
      const validationErrors = error.response?.data?.errors
      const firstError = validationErrors ? Object.values(validationErrors).flat()[0] : null
      setFeedback(firstError || error.response?.data?.message || 'Không thể lưu cấu hình.')
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="settings-card">
        <p className="settings-status-text">Đang tải cấu hình hệ thống...</p>
      </div>
    )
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
            required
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
            required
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
            required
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
            type="number"
            min={0}
            required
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
            required
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            className="settings-input"
          />
        </div>
      </div>

      <div className="settings-footer">
        <span className="settings-status-text" role="status">
          {feedback || 'Cổng Stripe & Đăng nhập Google/Facebook: Đang hoạt động'}
        </span>
        <button type="submit" disabled={isSaving} className="settings-submit-btn">
          {isSaving ? 'Đang lưu...' : 'Lưu cấu hình'}
        </button>
      </div>
    </form>
  )
}
