import { useState } from 'react'
import './ProfilePage.css'

const PROFILE_TABS = [
  { id: 'info', label: 'Thông tin cá nhân', heading: 'Hồ sơ cá nhân', icon: 'person' },
  { id: 'addresses', label: 'Sổ địa chỉ', heading: 'Sổ địa chỉ', icon: 'location_on' },
  { id: 'password', label: 'Đổi mật khẩu', heading: 'Đổi mật khẩu', icon: 'lock' },
]

function getInitials(name) {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'GM'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase()
}

function ProfilePage({
  activeTab = 'info',
  onTabChange,
  currentUser,
  addresses = [],
  onAddAddress,
  onUpdateAddress,
  onDeleteAddress,
  onSetDefaultAddress,
  onUpdateProfile,
  onUpdatePassword,
  onLogout,
  onNavigate,
}) {
  // Personal info state
  const [profileForm, setProfileForm] = useState({
    fullName: currentUser?.fullName || currentUser?.name || '',
    phone: currentUser?.phone || '',
    email: currentUser?.email || '',
    dob: currentUser?.dob || '',
    gender: currentUser?.gender || 'male',
  })
  const [sidebarInfo, setSidebarInfo] = useState({
    fullName: profileForm.fullName || currentUser?.username || 'Khách hàng',
    email: profileForm.email,
  })
  const [profileFeedback, setProfileFeedback] = useState(null)
  const [isSavingProfile, setIsSavingProfile] = useState(false)

  const isSettingInitialPassword =
    Boolean(currentUser?.provider) && currentUser?.has_password !== true

  // Addresses form state
  const [showAddAddress, setShowAddAddress] = useState(false)
  const [editingAddressId, setEditingAddressId] = useState(null)
  const [addressFeedback, setAddressFeedback] = useState(null)
  const [newAddress, setNewAddress] = useState({
    recipient: '',
    phone: '',
    detail: '',
  })

  // Password state
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [passwordFeedback, setPasswordFeedback] = useState(null)
  const [isSavingPassword, setIsSavingPassword] = useState(false)

  const currentTabMeta =
    PROFILE_TABS.find((tab) => tab.id === activeTab) || PROFILE_TABS[0]

  const handleSaveProfile = async (event) => {
    event.preventDefault()
    if (isSavingProfile) return

    const fullName = profileForm.fullName.trim()
    const email = profileForm.email.trim()
    setProfileFeedback(null)
    setIsSavingProfile(true)

    try {
      const result = await onUpdateProfile?.({ ...profileForm, fullName, email })
      if (result?.ok === false) {
        setProfileFeedback({ type: 'error', text: result.message })
        return
      }
      setSidebarInfo({ fullName, email })
      setProfileFeedback({
        type: 'success',
        text: result?.message || 'Đã lưu thay đổi thông tin cá nhân.',
      })
    } finally {
      setIsSavingProfile(false)
    }
  }

  const handleStartAddAddress = () => {
    setEditingAddressId(null)
    setNewAddress({ recipient: '', phone: '', detail: '' })
    setAddressFeedback(null)
    setShowAddAddress((prev) => !prev)
  }

  const handleStartEditAddress = (addr) => {
    setEditingAddressId(addr.id)
    setNewAddress({
      recipient: addr.recipient || '',
      phone: addr.phone || '',
      detail: addr.detail || '',
    })
    setAddressFeedback(null)
    setShowAddAddress(true)
  }

  const handleSaveAddress = async (event) => {
    event.preventDefault()
    const recipient = newAddress.recipient.trim()
    const phone = newAddress.phone.trim()
    const detail = newAddress.detail.trim()
    if (!recipient || !phone || !detail) return

    setAddressFeedback(null)
    const result = editingAddressId
      ? await onUpdateAddress?.(editingAddressId, { recipient, phone, detail })
      : await onAddAddress?.({ recipient, phone, detail })

    if (result?.ok === false) {
      setAddressFeedback({ type: 'error', text: result.message })
      return
    }

    setNewAddress({ recipient: '', phone: '', detail: '' })
    setEditingAddressId(null)
    setShowAddAddress(false)
  }

  const handleSetDefaultAddress = async (addressId) => {
    setAddressFeedback(null)
    const result = await onSetDefaultAddress?.(addressId)
    if (result?.ok === false) {
      setAddressFeedback({ type: 'error', text: result.message })
    }
  }

  const handleDeleteAddress = async (addressId) => {
    setAddressFeedback(null)
    const result = await onDeleteAddress?.(addressId)
    if (result?.ok === false) {
      setAddressFeedback({ type: 'error', text: result.message })
    }
  }

  const handleSavePassword = async (event) => {
    event.preventDefault()
    if (isSavingPassword) return

    if (passwordForm.newPassword.length < 8) {
      setPasswordFeedback({
        type: 'error',
        text: 'Mật khẩu mới cần tối thiểu 8 ký tự.',
      })
      return
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordFeedback({
        type: 'error',
        text: 'Mật khẩu xác nhận không khớp.',
      })
      return
    }

    setPasswordFeedback(null)
    setIsSavingPassword(true)

    try {
      const result = await onUpdatePassword?.({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
        confirmPassword: passwordForm.confirmPassword,
      })

      if (result?.ok === false) {
        setPasswordFeedback({
          type: 'error',
          text: result.message || 'Không thể cập nhật mật khẩu.',
        })
        return
      }

      setPasswordFeedback({
        type: 'success',
        text:
          result?.message ||
          (isSettingInitialPassword
            ? 'Đã thiết lập mật khẩu đăng nhập thành công.'
            : 'Đã cập nhật mật khẩu mới thành công.'),
      })
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
    } finally {
      setIsSavingPassword(false)
    }
  }

  return (
    <section className="profile-section">
      <div className="container">
        {/* Page Title */}
        <div className="profile-head">
          <h1 className="profile-head__title">{currentTabMeta.heading}</h1>
          {activeTab === 'info' && (
            <a
              href="#/orders"
              className="profile-head__link"
              onClick={(event) => {
                event.preventDefault()
                onNavigate?.('orders')
              }}
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                receipt_long
              </span>
              <span>Xem đơn hàng của tôi</span>
            </a>
          )}
        </div>

        <div className="profile-layout">
          {/* Left Sidebar */}
          <aside className="profile-sidebar">
            <div className="profile-summary">
              <div className="profile-avatar">{getInitials(sidebarInfo.fullName)}</div>
              <div className="profile-summary__text">
                <h2 className="profile-summary__name" title={sidebarInfo.fullName}>
                  {sidebarInfo.fullName}
                </h2>
                <p
                  className="profile-summary__email"
                  title={sidebarInfo.email || currentUser?.username || ''}
                >
                  {sidebarInfo.email || currentUser?.username || 'Chưa có email'}
                </p>
              </div>
            </div>

            <nav className="profile-nav" aria-label="Menu tài khoản">
              {PROFILE_TABS.map((tab) => {
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    className={`profile-nav__item ${isActive ? 'profile-nav__item--active' : ''}`}
                    onClick={() => onTabChange?.(tab.id)}
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">
                      {tab.icon}
                    </span>
                    <span>{tab.label}</span>
                  </button>
                )
              })}

              <div className="profile-nav__divider">
                <button
                  type="button"
                  className="profile-nav__item profile-nav__item--danger"
                  onClick={() => onLogout?.()}
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    logout
                  </span>
                  <span>Đăng xuất</span>
                </button>
              </div>
            </nav>
          </aside>

          {/* Right Main Content */}
          <div className="profile-main">
            {/* Tab 1: Personal Info */}
            {activeTab === 'info' && (
              <section className="profile-card">
                <div className="profile-card__head">
                  <h2 className="profile-card__title">Thông tin cá nhân</h2>
                  <p className="profile-card__desc">
                    Quản lý thông tin hồ sơ để bảo mật tài khoản và đặt hàng nhanh hơn.
                  </p>
                </div>

                <form className="profile-form" onSubmit={handleSaveProfile}>
                  <div className="profile-grid-2">
                    <div className="profile-field">
                      <label htmlFor="profile-fullname" className="profile-field__label">
                        Họ và tên
                      </label>
                      <input
                        id="profile-fullname"
                        type="text"
                        required
                        value={profileForm.fullName}
                        onChange={(event) =>
                          setProfileForm((prev) => ({ ...prev, fullName: event.target.value }))
                        }
                        className="profile-field__input"
                      />
                    </div>
                    <div className="profile-field">
                      <label htmlFor="profile-phone" className="profile-field__label">
                        Số điện thoại
                      </label>
                      <input
                        id="profile-phone"
                        type="tel"
                        value={profileForm.phone}
                        onChange={(event) =>
                          setProfileForm((prev) => ({ ...prev, phone: event.target.value }))
                        }
                        className="profile-field__input tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="profile-grid-2">
                    <div className="profile-field">
                      <label htmlFor="profile-email" className="profile-field__label">
                        Email
                      </label>
                      <input
                        id="profile-email"
                        type="email"
                        required={!currentUser?.provider}
                        placeholder="example@gmail.com"
                        value={profileForm.email}
                        onChange={(event) =>
                          setProfileForm((prev) => ({ ...prev, email: event.target.value }))
                        }
                        className="profile-field__input"
                      />
                    </div>
                    <div className="profile-field">
                      <label htmlFor="profile-dob" className="profile-field__label">
                        Ngày sinh
                      </label>
                      <input
                        id="profile-dob"
                        type="date"
                        value={profileForm.dob}
                        onChange={(event) =>
                          setProfileForm((prev) => ({ ...prev, dob: event.target.value }))
                        }
                        className="profile-field__input tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="profile-field">
                    <span className="profile-field__label">Giới tính</span>
                    <div className="profile-gender-row">
                      <div className="profile-radios">
                        {[
                          { value: 'male', label: 'Nam' },
                          { value: 'female', label: 'Nữ' },
                          { value: 'other', label: 'Khác' },
                        ].map((option) => (
                          <label key={option.value} className="profile-radio">
                            <input
                              type="radio"
                              name="gender"
                              value={option.value}
                              checked={profileForm.gender === option.value}
                              onChange={(event) =>
                                setProfileForm((prev) => ({
                                  ...prev,
                                  gender: event.target.value,
                                }))
                              }
                            />
                            <span>{option.label}</span>
                          </label>
                        ))}
                      </div>

                      <button type="submit" className="profile-submit-btn" disabled={isSavingProfile}>
                        {isSavingProfile ? 'Đang lưu...' : 'Lưu thay đổi'}
                      </button>
                    </div>
                    {profileFeedback && (
                      <p
                        className={`profile-feedback ${profileFeedback.type === 'error' ? 'profile-feedback--error' : ''}`}
                        role="status"
                      >
                        {profileFeedback.text}
                      </p>
                    )}
                  </div>
                </form>
              </section>
            )}

            {/* Tab 2: Address Book */}
            {activeTab === 'addresses' && (
              <section className="profile-card">
                <div className="profile-card__head profile-card__head--row">
                  <div>
                    <h2 className="profile-card__title">Sổ địa chỉ nhận hàng</h2>
                    <p className="profile-card__desc">
                      Chọn địa chỉ mặc định khi thanh toán đơn hàng.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="profile-add-btn"
                    onClick={handleStartAddAddress}
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">
                      add
                    </span>
                    <span>Thêm địa chỉ mới</span>
                  </button>
                </div>

                {addressFeedback && (
                  <p
                    className={`profile-feedback ${addressFeedback.type === 'error' ? 'profile-feedback--error' : ''}`}
                    role="status"
                  >
                    {addressFeedback.text}
                  </p>
                )}

                {showAddAddress && (
                  <form className="address-form" onSubmit={handleSaveAddress}>
                    <div className="profile-grid-2">
                      <input
                        type="text"
                        required
                        placeholder="Họ tên người nhận"
                        value={newAddress.recipient}
                        onChange={(event) =>
                          setNewAddress((prev) => ({ ...prev, recipient: event.target.value }))
                        }
                        className="address-form__input"
                      />
                      <input
                        type="tel"
                        required
                        placeholder="Số điện thoại"
                        value={newAddress.phone}
                        onChange={(event) =>
                          setNewAddress((prev) => ({ ...prev, phone: event.target.value }))
                        }
                        className="address-form__input"
                      />
                    </div>
                    <input
                      type="text"
                      required
                      placeholder="Địa chỉ chi tiết (Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/TP)"
                      value={newAddress.detail}
                      onChange={(event) =>
                        setNewAddress((prev) => ({ ...prev, detail: event.target.value }))
                      }
                      className="address-form__input"
                    />
                    <div className="address-form__actions">
                      <button
                        type="button"
                        className="address-form__btn address-form__btn--cancel"
                        onClick={() => {
                          setShowAddAddress(false)
                          setEditingAddressId(null)
                        }}
                      >
                        Hủy
                      </button>
                      <button
                        type="submit"
                        className="address-form__btn address-form__btn--save"
                      >
                        {editingAddressId ? 'Cập nhật địa chỉ' : 'Lưu địa chỉ'}
                      </button>
                    </div>
                  </form>
                )}

                <div className="address-list">
                  {addresses.map((addr) => (
                    <article
                      key={addr.id}
                      className={`address-card ${addr.isDefault ? 'address-card--default' : ''}`}
                    >
                      <div className="address-card__info">
                        <div className="address-card__top">
                          <span className="address-card__name">{addr.recipient}</span>
                          <span className="address-card__phone tabular-nums">{addr.phone}</span>
                          {addr.isDefault && (
                            <span className="address-card__badge">Mặc định</span>
                          )}
                        </div>
                        <p className="address-card__detail">{addr.detail}</p>
                      </div>

                      <div className="address-card__actions">
                        {!addr.isDefault && (
                          <button
                            type="button"
                            className="address-card__default-btn"
                            onClick={() => handleSetDefaultAddress(addr.id)}
                          >
                            Đặt mặc định
                          </button>
                        )}
                        <button
                          type="button"
                          className="address-card__default-btn"
                          onClick={() => handleStartEditAddress(addr)}
                        >
                          Sửa
                        </button>
                        <button
                          type="button"
                          className="address-card__default-btn address-card__delete-btn"
                          onClick={() => handleDeleteAddress(addr.id)}
                        >
                          Xóa
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {/* Tab 3: Change Password */}
            {activeTab === 'password' && (
              <section className="profile-card">
                <div className="profile-card__head">
                  <h2 className="profile-card__title">
                    {isSettingInitialPassword
                      ? 'Thiết lập mật khẩu đăng nhập'
                      : 'Bảo mật & Đổi mật khẩu'}
                  </h2>
                  <p className="profile-card__desc">
                    {isSettingInitialPassword
                      ? `Tài khoản của bạn đăng nhập qua ${currentUser?.provider === 'facebook' ? 'Facebook' : 'Google'} và chưa có mật khẩu riêng. Bạn có thể thiết lập mật khẩu (tối thiểu 8 ký tự) để đăng nhập thêm bằng tên đăng nhập/email.`
                      : 'Sử dụng mật khẩu tối thiểu 8 ký tự để bảo vệ tài khoản của bạn.'}
                  </p>
                </div>

                <form className="profile-form" onSubmit={handleSavePassword}>
                  {!isSettingInitialPassword && (
                    <div className="profile-field">
                      <label htmlFor="current-password" className="profile-field__label">
                        Mật khẩu hiện tại
                      </label>
                      <input
                        id="current-password"
                        type="password"
                        required
                        placeholder="••••••••"
                        value={passwordForm.currentPassword}
                        onChange={(event) =>
                          setPasswordForm((prev) => ({
                            ...prev,
                            currentPassword: event.target.value,
                          }))
                        }
                        className="profile-field__input"
                      />
                    </div>
                  )}

                  <div className="profile-grid-2">
                    <div className="profile-field">
                      <label htmlFor="new-password" className="profile-field__label">
                        Mật khẩu mới
                      </label>
                      <input
                        id="new-password"
                        type="password"
                        required
                        placeholder="Tối thiểu 8 ký tự"
                        value={passwordForm.newPassword}
                        onChange={(event) =>
                          setPasswordForm((prev) => ({
                            ...prev,
                            newPassword: event.target.value,
                          }))
                        }
                        className="profile-field__input"
                      />
                    </div>
                    <div className="profile-field">
                      <label htmlFor="confirm-password" className="profile-field__label">
                        Xác nhận mật khẩu mới
                      </label>
                      <input
                        id="confirm-password"
                        type="password"
                        required
                        placeholder="Nhập lại mật khẩu mới"
                        value={passwordForm.confirmPassword}
                        onChange={(event) =>
                          setPasswordForm((prev) => ({
                            ...prev,
                            confirmPassword: event.target.value,
                          }))
                        }
                        className="profile-field__input"
                      />
                    </div>
                  </div>

                  <div className="profile-password-footer">
                    {passwordFeedback && (
                      <p
                        className={`profile-feedback ${passwordFeedback.type === 'error' ? 'profile-feedback--error' : ''}`}
                        role="status"
                      >
                        {passwordFeedback.text}
                      </p>
                    )}
                    <button
                      type="submit"
                      className="profile-submit-btn profile-submit-btn--right"
                      disabled={isSavingPassword}
                    >
                      {isSavingPassword
                        ? 'Đang lưu...'
                        : isSettingInitialPassword
                          ? 'Thiết lập mật khẩu'
                          : 'Cập nhật mật khẩu'}
                    </button>
                  </div>
                </form>
              </section>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export default ProfilePage
