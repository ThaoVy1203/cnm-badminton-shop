import { useEffect, useMemo, useRef, useState } from 'react'
import './UserManagePage.css'

const INITIAL_USERS = [
  {
    id: 'usr-1',
    code: '#KH-001',
    initials: 'MK',
    avatarVariant: 'neutral',
    name: 'Nguyễn Minh Khôi',
    email: 'khoi.nguyen@gmail.com',
    phone: '0903 456 789',
    orders: 14,
    spent: '24.850.000₫',
    status: 'Hoạt động',
    address: '128 Lê Lợi, Phường Bến Thành, Quận 1, TP. HCM',
    joined: 'Tham gia từ: 15/03/2025 · Đăng nhập gần nhất: 24/12/2026',
  },
  {
    id: 'usr-2',
    code: '#KH-002',
    initials: 'TH',
    avatarVariant: 'neutral',
    name: 'Trần Thu Hà',
    email: 'thuha.sport@gmail.com',
    phone: '0912 334 890',
    orders: 9,
    spent: '28.400.000₫',
    status: 'Hoạt động',
    address: '45 Nguyễn Thị Minh Khai, Quận 1, TP. HCM',
    joined: 'Tham gia từ: 01/01/2025 · Đăng nhập gần nhất: 25/12/2026',
  },
  {
    id: 'usr-3',
    code: '#KH-003',
    initials: 'LN',
    avatarVariant: 'neutral',
    name: 'Lê Hoàng Nam',
    email: 'nam.le@yahoo.com',
    phone: '0987 112 233',
    orders: 5,
    spent: '7.420.000₫',
    status: 'Hoạt động',
    address: '42 Nguyễn Trãi, Phường 3, Quận 5, TP. HCM',
    joined: 'Tham gia từ: 20/06/2025 · Đăng nhập gần nhất: 22/12/2026',
  },
  {
    id: 'usr-4',
    code: '#KH-004',
    initials: 'GH',
    avatarVariant: 'neutral',
    name: 'Phạm Gia Huy',
    email: 'giahuy.bdm@gmail.com',
    phone: '0934 789 221',
    orders: 2,
    spent: '6.300.000₫',
    status: 'Hoạt động',
    address: '210 Hai Bà Trưng, Quận 1, TP. HCM',
    joined: 'Tham gia từ: 10/04/2025 · Đăng nhập gần nhất: 24/12/2026',
  },
  {
    id: 'usr-5',
    code: '#KH-005',
    initials: 'LA',
    avatarVariant: 'neutral',
    name: 'Đỗ Lan Anh',
    email: 'lananh.do@gmail.com',
    phone: '0977 889 900',
    orders: 11,
    spent: '16.340.000₫',
    status: 'Hoạt động',
    address: '89 Hai Bà Trưng, Quận 1, TP. HCM',
    joined: 'Tham gia từ: 08/02/2025 · Đăng nhập gần nhất: 23/12/2026',
  },
  {
    id: 'usr-6',
    code: '#KH-006',
    initials: 'ĐT',
    avatarVariant: 'error',
    name: 'Vũ Đức Thịnh',
    email: 'thinh.vu@outlook.com',
    phone: '0909 334 455',
    orders: 2,
    spent: '1.890.000₫',
    status: 'Tạm khóa',
    address: '19 Cộng Hòa, Quận Tân Bình, TP. HCM',
    joined: 'Tham gia từ: 12/09/2025 · Đăng nhập gần nhất: 10/11/2026',
  },
]

function getInitials(name) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'KH'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function getAvatarVariant(status) {
  return status === 'Tạm khóa' ? 'error' : 'neutral'
}

function parseUserSubPath(adminSubPath) {
  if (!adminSubPath) return null
  if (adminSubPath === 'new') return { mode: 'create' }
  const parts = adminSubPath.split('/').filter(Boolean)
  const userId = parts[0]
  if (!userId) return null
  if (parts[1] === 'edit') return { mode: 'edit', userId }
  return { mode: 'detail', userId }
}

function buildEditForm(user) {
  return {
    code: user.code || '#KH-001',
    status: user.status || 'Hoạt động',
    name: user.name || '',
    email: user.email || '',
    phone: user.phone || '',
    address: user.address || '',
    orders: String(user.orders ?? 0),
  }
}

function buildCreateForm(nextNumber) {
  return {
    code: `#KH-${String(nextNumber).padStart(3, '0')}`,
    status: 'Hoạt động',
    name: '',
    email: '',
    phone: '',
    address: '',
    orders: '0',
  }
}

export default function UserManagePage({
  adminSubPath = '',
  onNavigateSubPath,
  registerOpenModal,
  registerBackFromSubView,
  onViewUserOrders,
}) {
  const [users, setUsers] = useState(INITIAL_USERS)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [toastMessage, setToastMessage] = useState('')
  const [formState, setFormState] = useState(null)

  const toastTimerRef = useRef(null)

  const showToast = (msg) => {
    setToastMessage(msg)
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => {
      setToastMessage('')
    }, 2600)
  }

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    }
  }, [])

  const subView = parseUserSubPath(adminSubPath)
  const activeUser = subView?.userId
    ? users.find((u) => u.id === subView.userId) || null
    : null

  const resolvedFormState =
    formState ??
    (subView?.mode === 'edit' && activeUser
      ? buildEditForm(activeUser)
      : subView?.mode === 'create'
        ? buildCreateForm(users.length + 1)
        : null)

  const navigateSubView = (nextSubPath) => {
    onNavigateSubPath?.(nextSubPath)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  const openDetailView = (user) => {
    setFormState(null)
    navigateSubView(user.id)
  }

  const openEditView = (user) => {
    setFormState(buildEditForm(user))
    navigateSubView(`${user.id}/edit`)
  }

  const openCreateView = () => {
    setFormState(buildCreateForm(users.length + 1))
    navigateSubView('new')
  }

  const closeSubView = () => {
    setFormState(null)
    navigateSubView('')
  }

  useEffect(() => {
    registerBackFromSubView?.(closeSubView)
    return () => registerBackFromSubView?.(null)
  })

  useEffect(() => {
    registerOpenModal?.(openCreateView)
    return () => registerOpenModal?.(null)
  })

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return users.filter((user) => {
      const matchQuery =
        !q ||
        user.name.toLowerCase().includes(q) ||
        (user.email || '').toLowerCase().includes(q) ||
        (user.phone || '').replace(/\s+/g, '').includes(q.replace(/\s+/g, '')) ||
        (user.phone || '').toLowerCase().includes(q)
      const matchStatus = statusFilter === 'all' || user.status === statusFilter
      return matchQuery && matchStatus
    })
  }, [users, searchQuery, statusFilter])

  const isFiltering = Boolean(searchQuery.trim()) || statusFilter !== 'all'

  const handleToggleStatus = (user) => {
    const isLocked = user.status === 'Tạm khóa'
    const nextStatus = isLocked ? 'Hoạt động' : 'Tạm khóa'
    setUsers((prev) =>
      prev.map((item) =>
        item.id === user.id
          ? {
              ...item,
              status: nextStatus,
              avatarVariant: getAvatarVariant(nextStatus),
            }
          : item
      )
    )
    showToast(
      isLocked
        ? `Đã mở khóa tài khoản ${user.name}`
        : `Đã tạm khóa tài khoản ${user.name}`
    )
  }

  const handleSaveForm = (event) => {
    event.preventDefault()
    if (!resolvedFormState || !subView) return

    const cleanName = resolvedFormState.name.trim()
    const cleanEmail = resolvedFormState.email.trim()
    const cleanPhone = resolvedFormState.phone.trim()
    if (!cleanName || !cleanEmail || !cleanPhone) return

    const cleanCode =
      resolvedFormState.code.trim() || `#KH-${String(users.length + 1).padStart(3, '0')}`
    const cleanAddress = resolvedFormState.address.trim() || 'Chưa cập nhật địa chỉ'
    const nextStatus = resolvedFormState.status || 'Hoạt động'

    if (subView.mode === 'edit' && activeUser) {
      setUsers((prev) =>
        prev.map((item) =>
          item.id === activeUser.id
            ? {
                ...item,
                code: cleanCode,
                name: cleanName,
                email: cleanEmail,
                phone: cleanPhone,
                address: cleanAddress,
                status: nextStatus,
                initials: getInitials(cleanName),
                avatarVariant: getAvatarVariant(nextStatus),
              }
            : item
        )
      )
      closeSubView()
      showToast(`Đã lưu thay đổi khách hàng: ${cleanName}`)
      return
    }

    const newUser = {
      id: `usr-${Date.now()}`,
      code: cleanCode,
      initials: getInitials(cleanName),
      avatarVariant: getAvatarVariant(nextStatus),
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      orders: 0,
      spent: '0₫',
      status: nextStatus,
      address: cleanAddress,
      joined: 'Tham gia từ: 25/12/2026 · Chưa đăng nhập',
    }
    setUsers((prev) => [newUser, ...prev])
    closeSubView()
    showToast(`Đã thêm khách hàng mới: ${cleanName}`)
  }

  const handleResetFilters = () => {
    setSearchQuery('')
    setStatusFilter('all')
  }

  if (subView?.mode === 'detail' && activeUser) {
    const isLocked = activeUser.status === 'Tạm khóa'
    return (
      <div className="user-subpage">
        <section className="user-card" aria-label="Thông tin cơ bản">
          <div className="user-card__header">
            <span className="user-card__icon" aria-hidden="true">
              <span className="material-symbols-outlined">person</span>
            </span>
            <div>
              <h2 className="user-card__title">Thông tin cơ bản</h2>
              <p className="user-card__subtitle">
                Thông tin định danh, liên hệ và trạng thái tài khoản khách hàng
              </p>
            </div>
          </div>

          <div className="user-inner-box">
            <div className="user-form-grid-2">
              <div className="user-field">
                <span className="user-field__label">Mã khách hàng</span>
                <div className="user-field__static is-mono">{activeUser.code}</div>
              </div>

              <div className="user-field">
                <span className="user-field__label">Trạng thái tài khoản</span>
                <div className="user-field__static">
                  <span>{isLocked ? 'Đang tạm khóa' : 'Đang hoạt động'}</span>
                  <span
                    className={`user-status-pill ${isLocked ? 'is-locked' : 'is-active'}`}
                  >
                    {activeUser.status}
                  </span>
                </div>
              </div>
            </div>

            <div className="user-field">
              <span className="user-field__label">Họ và tên</span>
              <div className="user-field__static is-name">{activeUser.name}</div>
            </div>

            <div className="user-form-grid-2">
              <div className="user-field">
                <span className="user-field__label">Email</span>
                <div className="user-field__static">{activeUser.email}</div>
              </div>

              <div className="user-field">
                <span className="user-field__label">Số điện thoại</span>
                <div className="user-field__static is-mono">{activeUser.phone}</div>
              </div>
            </div>

            <div className="user-field">
              <span className="user-field__label">Địa chỉ giao hàng mặc định</span>
              <div className="user-field__static">{activeUser.address}</div>
            </div>
          </div>
        </section>

        <section className="user-card" aria-label="Hồ sơ thành viên">
          <div className="user-card__header">
            <span className="user-card__icon" aria-hidden="true">
              <span className="material-symbols-outlined">badge</span>
            </span>
            <div>
              <h2 className="user-card__title">Hồ sơ khách hàng</h2>
              <p className="user-card__subtitle">
                Ảnh đại diện viết tắt và thời gian tham gia hệ thống
              </p>
            </div>
          </div>

          <div className="user-profile-dashed">
            <span className="user-profile-dashed__avatar" aria-hidden="true">
              {activeUser.initials}
            </span>
            <div>
              <p className="user-profile-dashed__name">{activeUser.name}</p>
              <p className="user-profile-dashed__meta">{activeUser.joined}</p>
            </div>
          </div>
        </section>

        <section className="user-card" aria-label="Hoạt động mua hàng và chi tiêu">
          <div className="user-card__header">
            <span className="user-card__icon" aria-hidden="true">
              <span className="material-symbols-outlined">analytics</span>
            </span>
            <div>
              <h2 className="user-card__title">Hoạt động mua hàng &amp; chi tiêu</h2>
              <p className="user-card__subtitle">
                Thống kê đơn hàng đã đặt và tổng chi tiêu
              </p>
            </div>
          </div>

          <div className="user-form-grid-2">
            <div className="user-field">
              <span className="user-field__label">Số đơn hàng</span>
              <div className="user-field__static is-stat">{activeUser.orders} đơn</div>
            </div>
            <div className="user-field">
              <span className="user-field__label">Tổng chi tiêu</span>
              <div className="user-field__static is-spent">{activeUser.spent}</div>
            </div>
          </div>

          <div>
            <button
              type="button"
              onClick={() => onViewUserOrders?.()}
              className="user-dashed-link"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                receipt_long
              </span>
              <span>Xem lịch sử đơn hàng của khách</span>
            </button>
          </div>
        </section>

        <div className="user-subpage-actions">
          <button
            type="button"
            onClick={closeSubView}
            className="user-subpage-btn is-secondary"
          >
            Quay lại
          </button>
          <a
            href={`#/admin/users/${activeUser.id}/edit`}
            onClick={(event) => {
              event.preventDefault()
              openEditView(activeUser)
            }}
            className="user-subpage-btn is-primary"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              edit
            </span>
            <span>Chỉnh sửa khách hàng</span>
          </a>
        </div>

        {toastMessage && (
          <div role="status" aria-live="polite" className="user-toast">
            {toastMessage}
          </div>
        )}
      </div>
    )
  }

  if ((subView?.mode === 'edit' || subView?.mode === 'create') && resolvedFormState) {
    const isCreateMode = subView.mode === 'create'
    return (
      <form className="user-subpage" onSubmit={handleSaveForm}>
        <section className="user-card" aria-label="Thông tin cơ bản">
          <div className="user-card__header">
            <span className="user-card__icon" aria-hidden="true">
              <span className="material-symbols-outlined">
                {isCreateMode ? 'person_add' : 'edit_note'}
              </span>
            </span>
            <div>
              <h2 className="user-card__title">Thông tin cơ bản</h2>
              <p className="user-card__subtitle">
                {isCreateMode
                  ? 'Nhập họ tên, thông tin liên hệ và địa chỉ giao hàng'
                  : 'Cập nhật họ tên, thông tin liên hệ và địa chỉ giao hàng'}
              </p>
            </div>
          </div>

          <div className="user-inner-box">
            <div className="user-form-grid-2">
              <label className="user-field">
                <span className="user-field__label">Mã khách hàng *</span>
                <input
                  type="text"
                  value={resolvedFormState.code}
                  readOnly={!isCreateMode}
                  onChange={(event) =>
                    setFormState((prev) => ({
                      ...(prev ?? resolvedFormState),
                      code: event.target.value,
                    }))
                  }
                  className="user-field__input is-mono"
                />
              </label>

              <label className="user-field">
                <span className="user-field__label">Trạng thái tài khoản *</span>
                <select
                  value={resolvedFormState.status}
                  onChange={(event) =>
                    setFormState((prev) => ({
                      ...(prev ?? resolvedFormState),
                      status: event.target.value,
                    }))
                  }
                  className="user-field__select"
                >
                  <option value="Hoạt động">Hoạt động</option>
                  <option value="Tạm khóa">Tạm khóa</option>
                </select>
              </label>
            </div>

            <label className="user-field">
              <span className="user-field__label">Họ và tên *</span>
              <input
                type="text"
                required
                value={resolvedFormState.name}
                onChange={(event) =>
                  setFormState((prev) => ({
                    ...(prev ?? resolvedFormState),
                    name: event.target.value,
                  }))
                }
                placeholder="VD: Nguyễn Minh Khôi"
                className="user-field__input"
              />
            </label>

            <div className="user-form-grid-2">
              <label className="user-field">
                <span className="user-field__label">Email *</span>
                <input
                  type="email"
                  required
                  value={resolvedFormState.email}
                  onChange={(event) =>
                    setFormState((prev) => ({
                      ...(prev ?? resolvedFormState),
                      email: event.target.value,
                    }))
                  }
                  placeholder="email@goodminton.vn"
                  className="user-field__input"
                />
              </label>

              <label className="user-field">
                <span className="user-field__label">Số điện thoại *</span>
                <input
                  type="tel"
                  required
                  value={resolvedFormState.phone}
                  onChange={(event) =>
                    setFormState((prev) => ({
                      ...(prev ?? resolvedFormState),
                      phone: event.target.value,
                    }))
                  }
                  placeholder="0903 456 789"
                  className="user-field__input is-mono"
                />
              </label>
            </div>

            <label className="user-field">
              <span className="user-field__label">Địa chỉ giao hàng mặc định</span>
              <input
                type="text"
                value={resolvedFormState.address}
                onChange={(event) =>
                  setFormState((prev) => ({
                    ...(prev ?? resolvedFormState),
                    address: event.target.value,
                  }))
                }
                placeholder="VD: 128 Lê Lợi, Phường Bến Thành, Quận 1, TP. HCM"
                className="user-field__input"
              />
            </label>
          </div>
        </section>

        <section className="user-card" aria-label="Thông tin đơn hàng">
          <div className="user-card__header">
            <span className="user-card__icon" aria-hidden="true">
              <span className="material-symbols-outlined">receipt_long</span>
            </span>
            <div>
              <h2 className="user-card__title">Thông tin đơn hàng</h2>
              <p className="user-card__subtitle">
                Theo dõi tổng số đơn hàng đã đặt của khách hàng
              </p>
            </div>
          </div>

          <label className="user-field">
            <span className="user-field__label">Tổng đơn hàng</span>
            <input
              type="number"
              min={0}
              value={resolvedFormState.orders}
              readOnly
              className="user-field__input is-mono"
            />
          </label>
        </section>

        <div className="user-subpage-actions">
          <button
            type="button"
            onClick={closeSubView}
            className="user-subpage-btn is-secondary"
          >
            Hủy
          </button>
          <button type="submit" className="user-subpage-btn is-primary">
            <span className="material-symbols-outlined" aria-hidden="true">
              save
            </span>
            <span>{isCreateMode ? 'Thêm khách hàng' : 'Lưu khách hàng'}</span>
          </button>
        </div>
      </form>
    )
  }

  return (
    <div className="user-manage-page">
      <section aria-label="Thống kê khách hàng" className="user-kpi-grid">
        <article className="user-kpi-card">
          <div className="user-kpi-text">
            <p className="user-kpi-label">Tổng khách hàng</p>
            <p className="user-kpi-value">1.284</p>
            <p className="user-kpi-note is-primary">+68 khách hàng mới</p>
          </div>
          <span className="user-kpi-icon is-primary-container" aria-hidden="true">
            <span className="material-symbols-outlined">group</span>
          </span>
        </article>

        <article className="user-kpi-card">
          <div className="user-kpi-text">
            <p className="user-kpi-label">Đang hoạt động</p>
            <p className="user-kpi-value">1.270</p>
            <p className="user-kpi-note">Tài khoản mua sắm</p>
          </div>
          <span className="user-kpi-icon is-neutral-green" aria-hidden="true">
            <span className="material-symbols-outlined">person</span>
          </span>
        </article>

        <article className="user-kpi-card">
          <div className="user-kpi-text">
            <p className="user-kpi-label">Tổng đơn hàng</p>
            <p className="user-kpi-value">184</p>
            <p className="user-kpi-note">Trong tháng 12</p>
          </div>
          <span className="user-kpi-icon is-neutral-green" aria-hidden="true">
            <span className="material-symbols-outlined">receipt_long</span>
          </span>
        </article>

        <article className="user-kpi-card">
          <div className="user-kpi-text">
            <p className="user-kpi-label">Tài khoản tạm khóa</p>
            <p className="user-kpi-value is-error">14</p>
            <p className="user-kpi-note is-error">Cần rà soát</p>
          </div>
          <span className="user-kpi-icon is-error" aria-hidden="true">
            <span className="material-symbols-outlined">block</span>
          </span>
        </article>
      </section>

      <section aria-label="Bộ lọc khách hàng" className="user-filter-bar">
        <div className="user-search-field">
          <span className="material-symbols-outlined user-search-icon" aria-hidden="true">
            search
          </span>
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Tìm theo họ tên, email hoặc số điện thoại..."
            aria-label="Tìm theo họ tên, email hoặc số điện thoại"
            className="user-search-input"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          aria-label="Lọc theo trạng thái"
          className="user-filter-select"
        >
          <option value="all">Tất cả trạng thái</option>
          <option value="Hoạt động">Hoạt động</option>
          <option value="Tạm khóa">Tạm khóa</option>
        </select>

        <button
          type="button"
          onClick={handleResetFilters}
          className="user-reset-btn"
        >
          Đặt lại
        </button>
      </section>

      <section aria-label="Danh sách khách hàng" className="user-table-card">
        <div
          tabIndex={0}
          role="region"
          aria-label="Bảng danh sách khách hàng"
          className="user-table-region"
        >
          <table className="user-table">
            <thead>
              <tr>
                <th>Khách hàng</th>
                <th>Số điện thoại</th>
                <th className="is-center">Đơn hàng</th>
                <th className="is-right">Tổng chi tiêu</th>
                <th className="is-center">Trạng thái</th>
                <th className="is-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="user-empty-cell">
                    Không tìm thấy khách hàng phù hợp với bộ lọc hiện tại.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const isLocked = user.status === 'Tạm khóa'
                  return (
                    <tr key={user.id}>
                      <td data-label="Khách hàng">
                        <div className="user-profile-cell">
                          <span
                            className={`user-avatar is-${user.avatarVariant}`}
                            aria-hidden="true"
                          >
                            {user.initials}
                          </span>
                          <div className="user-profile-meta">
                            <span className="user-profile-name">{user.name}</span>
                            <span className="user-profile-email">
                              {user.email || 'Chưa có email'}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td data-label="Số điện thoại" className="user-phone-cell">
                        {user.phone}
                      </td>

                      <td data-label="Đơn hàng" className="is-center user-orders-cell">
                        {user.orders}
                      </td>

                      <td data-label="Tổng chi tiêu" className="is-right user-spent-cell">
                        {user.spent}
                      </td>

                      <td data-label="Trạng thái" className="is-center">
                        <span
                          className={`user-status-pill ${
                            isLocked ? 'is-locked' : 'is-active'
                          }`}
                        >
                          {user.status}
                        </span>
                      </td>

                      <td data-label="Thao tác" className="is-right">
                        <div className="user-row-actions">
                          <button
                            type="button"
                            onClick={() => openDetailView(user)}
                            aria-label={`Xem chi tiết ${user.name}`}
                            title="Xem chi tiết"
                            className="user-icon-btn"
                          >
                            <span className="material-symbols-outlined" aria-hidden="true">
                              visibility
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditView(user)}
                            aria-label={`Chỉnh sửa ${user.name}`}
                            title="Chỉnh sửa"
                            className="user-icon-btn is-edit"
                          >
                            <span className="material-symbols-outlined" aria-hidden="true">
                              edit
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(user)}
                            aria-label={`Khóa hoặc mở tài khoản ${user.name}`}
                            title={isLocked ? 'Mở khóa tài khoản' : 'Tạm khóa tài khoản'}
                            className={`user-icon-btn ${
                              isLocked ? 'is-unlock' : 'is-lock'
                            }`}
                          >
                            <span className="material-symbols-outlined" aria-hidden="true">
                              {isLocked ? 'lock_open' : 'lock'}
                            </span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="user-table-footer">
          <p className="user-count-text">
            {isFiltering
              ? `Hiển thị ${filteredUsers.length} khách hàng phù hợp`
              : `Hiển thị 1–${users.length} trên 1.284 khách hàng`}
          </p>

          <div className="user-pagination" role="navigation" aria-label="Phân trang khách hàng">
            <button
              type="button"
              aria-label="Trang trước"
              onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
              className="user-page-btn"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                chevron_left
              </span>
            </button>
            {[1, 2, 3].map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => setCurrentPage(page)}
                className={`user-page-btn ${currentPage === page ? 'is-active' : ''}`}
              >
                {page}
              </button>
            ))}
            <button
              type="button"
              aria-label="Trang sau"
              onClick={() => setCurrentPage((page) => Math.min(3, page + 1))}
              className="user-page-btn"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                chevron_right
              </span>
            </button>
          </div>
        </div>
      </section>

      {toastMessage && (
        <div role="status" aria-live="polite" className="user-toast">
          {toastMessage}
        </div>
      )}
    </div>
  )
}
