import { useCallback, useEffect, useRef, useState } from 'react'
import {
  createAdminUserApi,
  getAdminUsersApi,
  updateAdminUserApi,
  updateAdminUserStatusApi,
} from '../../../api/adminApi'
import { formatDateOnlyVN } from '../../../api/customerApi'
import { formatPrice } from '../../../data/products'
import './UserManagePage.css'

function getInitials(name) {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'KH'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function getAvatarVariant(status) {
  return status === 'Tạm khóa' ? 'error' : 'neutral'
}

function mapAdminUser(user) {
  const statusLabel = user.status === 'locked' ? 'Tạm khóa' : 'Hoạt động'
  const joinedDate = formatDateOnlyVN(user.created_at) || '—'
  const lastLoginDate = user.last_login_at ? formatDateOnlyVN(user.last_login_at) : 'Chưa đăng nhập'

  return {
    id: String(user.id),
    code: user.code || `#KH-${String(user.id).padStart(3, '0')}`,
    initials: getInitials(user.name),
    avatarVariant: getAvatarVariant(statusLabel),
    name: user.name,
    username: user.username || '',
    email: user.email || '',
    phone: user.phone || 'Chưa cập nhật',
    rawPhone: user.phone || '',
    orders: Number(user.orders_count ?? 0),
    spent: formatPrice(user.total_spent ?? 0),
    status: statusLabel,
    address: user.default_address || 'Chưa cập nhật địa chỉ',
    rawAddress: user.default_address || '',
    joined: `Tham gia từ: ${joinedDate} · Đăng nhập gần nhất: ${lastLoginDate}`,
  }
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
    phone: user.rawPhone || '',
    address: user.rawAddress || '',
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
  const [users, setUsers] = useState([])
  const [kpi, setKpi] = useState({
    total_customers: 0,
    active_customers: 0,
    locked_customers: 0,
    total_orders: 0,
  })
  const [paginationMeta, setPaginationMeta] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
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
    }, 2800)
  }

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    }
  }, [])

  const fetchUsers = useCallback(
    async (page = currentPage) => {
      const statusKey =
        statusFilter === 'Hoạt động'
          ? 'active'
          : statusFilter === 'Tạm khóa'
            ? 'locked'
            : 'all'
      const { items, meta, kpi: apiKpi } = await getAdminUsersApi({
        page,
        per_page: 12,
        search: searchQuery.trim() || undefined,
        status: statusKey !== 'all' ? statusKey : undefined,
      })
      setUsers(items.map(mapAdminUser))
      if (meta) setPaginationMeta(meta)
      if (apiKpi) setKpi(apiKpi)
    },
    [currentPage, searchQuery, statusFilter],
  )

  useEffect(() => {
    let isMounted = true
    const statusKey =
      statusFilter === 'Hoạt động'
        ? 'active'
        : statusFilter === 'Tạm khóa'
          ? 'locked'
          : 'all'
    getAdminUsersApi({
      page: currentPage,
      per_page: 12,
      search: searchQuery.trim() || undefined,
      status: statusKey !== 'all' ? statusKey : undefined,
    })
      .then(({ items, meta, kpi: apiKpi }) => {
        if (!isMounted) return
        setUsers(items.map(mapAdminUser))
        if (meta) setPaginationMeta(meta)
        if (apiKpi) setKpi(apiKpi)
      })
      .catch(() => {
        if (!isMounted) return
        setUsers([])
      })
      .finally(() => {
        if (!isMounted) return
        setIsLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [currentPage, searchQuery, statusFilter])

  const subView = parseUserSubPath(adminSubPath)
  const activeUser = subView?.userId
    ? users.find((u) => u.id === subView.userId) || null
    : null

  const resolvedFormState =
    formState ??
    (subView?.mode === 'edit' && activeUser
      ? buildEditForm(activeUser)
      : subView?.mode === 'create'
        ? buildCreateForm((kpi.total_customers || users.length) + 1)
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
    setFormState(buildCreateForm((kpi.total_customers || users.length) + 1))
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

  const handleToggleStatus = async (user) => {
    const isLocked = user.status === 'Tạm khóa'
    const nextStatusKey = isLocked ? 'active' : 'locked'
    try {
      const res = await updateAdminUserStatusApi(user.id, nextStatusKey)
      await fetchUsers(currentPage)
      showToast(res.message || (isLocked ? `Đã mở khóa tài khoản ${user.name}` : `Đã tạm khóa tài khoản ${user.name}`))
    } catch (error) {
      showToast(error.response?.data?.message || 'Không thể cập nhật trạng thái tài khoản.')
    }
  }

  const handleSaveForm = async (event) => {
    event.preventDefault()
    if (!resolvedFormState || !subView || isSaving) return

    const cleanName = resolvedFormState.name.trim()
    const cleanEmail = resolvedFormState.email.trim()
    const cleanPhone = resolvedFormState.phone.trim()
    if (!cleanName || !cleanEmail) return

    setIsSaving(true)
    try {
      const payload = {
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone || null,
        default_address: resolvedFormState.address.trim() || null,
        status: resolvedFormState.status === 'Tạm khóa' ? 'locked' : 'active',
      }

      const res =
        subView.mode === 'edit' && activeUser
          ? await updateAdminUserApi(activeUser.id, payload)
          : await createAdminUserApi(payload)

      await fetchUsers(currentPage)
      closeSubView()
      showToast(res.message || `Đã lưu thông tin khách hàng: ${cleanName}`)
    } catch (error) {
      const validationErrors = error.response?.data?.errors
      const firstError = validationErrors ? Object.values(validationErrors).flat()[0] : null
      showToast(firstError || error.response?.data?.message || 'Không thể lưu thông tin khách hàng.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleResetFilters = () => {
    setSearchQuery('')
    setStatusFilter('all')
    setCurrentPage(1)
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
                <div className="user-field__static">{activeUser.email || 'Chưa có email'}</div>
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
                Lịch sử tham gia và tóm tắt đơn hàng của khách hàng
              </p>
            </div>
          </div>

          <div className="user-inner-box">
            <div className="user-profile-row">
              <span className="user-profile-avatar" aria-hidden="true">
                {activeUser.initials}
              </span>
              <div>
                <p className="user-profile-name-lg">{activeUser.name}</p>
                <p className="user-profile-joined">{activeUser.joined}</p>
              </div>
            </div>

            <div className="user-form-grid-2">
              <div className="user-field">
                <span className="user-field__label">Tổng đơn hàng</span>
                <div className="user-field__static is-mono">{activeUser.orders} đơn</div>
              </div>

              <div className="user-field">
                <span className="user-field__label">Tổng chi tiêu</span>
                <div className="user-field__static is-spent">{activeUser.spent}</div>
              </div>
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
              <span>Xem lịch sử đơn hàng của khách hàng</span>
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
                  ? 'Nhập họ tên, email, số điện thoại và địa chỉ khách hàng mới'
                  : 'Cập nhật họ tên, email, số điện thoại và trạng thái tài khoản'}
              </p>
            </div>
          </div>

          <div className="user-inner-box">
            <div className="user-form-grid-2">
              <label className="user-field">
                <span className="user-field__label">Mã khách hàng</span>
                <input
                  type="text"
                  value={resolvedFormState.code}
                  readOnly
                  className="user-field__input is-mono"
                />
              </label>

              <label className="user-field">
                <span className="user-field__label">Trạng thái *</span>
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
                placeholder="VD: Nguyễn Minh Tuấn"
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
                <span className="user-field__label">Số điện thoại</span>
                <input
                  type="tel"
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
          <button type="submit" className="user-subpage-btn is-primary" disabled={isSaving}>
            <span className="material-symbols-outlined" aria-hidden="true">
              save
            </span>
            <span>
              {isSaving ? 'Đang lưu...' : isCreateMode ? 'Thêm khách hàng' : 'Lưu khách hàng'}
            </span>
          </button>
        </div>

        {toastMessage && (
          <div role="status" aria-live="polite" className="user-toast">
            {toastMessage}
          </div>
        )}
      </form>
    )
  }

  const lastPage = Math.max(1, Number(paginationMeta.last_page ?? 1))
  const pageNumbers = Array.from({ length: lastPage }, (_, index) => index + 1)

  return (
    <div className="user-manage-page">
      <section aria-label="Thống kê khách hàng" className="user-kpi-grid">
        <article className="user-kpi-card">
          <div className="user-kpi-text">
            <p className="user-kpi-label">Tổng khách hàng</p>
            <p className="user-kpi-value">{(kpi.total_customers ?? users.length).toLocaleString('vi-VN')}</p>
            <p className="user-kpi-note is-primary">Tài khoản đăng ký</p>
          </div>
          <span className="user-kpi-icon is-primary-container" aria-hidden="true">
            <span className="material-symbols-outlined">group</span>
          </span>
        </article>

        <article className="user-kpi-card">
          <div className="user-kpi-text">
            <p className="user-kpi-label">Đang hoạt động</p>
            <p className="user-kpi-value">{(kpi.active_customers ?? 0).toLocaleString('vi-VN')}</p>
            <p className="user-kpi-note">Tài khoản mua sắm</p>
          </div>
          <span className="user-kpi-icon is-neutral-green" aria-hidden="true">
            <span className="material-symbols-outlined">person</span>
          </span>
        </article>

        <article className="user-kpi-card">
          <div className="user-kpi-text">
            <p className="user-kpi-label">Tổng đơn hàng</p>
            <p className="user-kpi-value">{(kpi.total_orders ?? 0).toLocaleString('vi-VN')}</p>
            <p className="user-kpi-note">Trên toàn hệ thống</p>
          </div>
          <span className="user-kpi-icon is-neutral-green" aria-hidden="true">
            <span className="material-symbols-outlined">receipt_long</span>
          </span>
        </article>

        <article className="user-kpi-card">
          <div className="user-kpi-text">
            <p className="user-kpi-label">Tài khoản tạm khóa</p>
            <p className="user-kpi-value is-error">{(kpi.locked_customers ?? 0).toLocaleString('vi-VN')}</p>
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
            onChange={(event) => {
              setSearchQuery(event.target.value)
              setCurrentPage(1)
            }}
            placeholder="Tìm theo họ tên, email hoặc số điện thoại..."
            aria-label="Tìm theo họ tên, email hoặc số điện thoại"
            className="user-search-input"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value)
            setCurrentPage(1)
          }}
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
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="user-empty-cell">
                    Đang tải danh sách khách hàng...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="user-empty-cell">
                    Không tìm thấy khách hàng phù hợp với bộ lọc hiện tại.
                  </td>
                </tr>
              ) : (
                users.map((user) => {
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
            Hiển thị {users.length} trên {paginationMeta.total ?? kpi.total_customers ?? users.length} khách hàng
          </p>

          <div className="user-pagination" role="navigation" aria-label="Phân trang khách hàng">
            <button
              type="button"
              aria-label="Trang trước"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
              className="user-page-btn"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                chevron_left
              </span>
            </button>
            {pageNumbers.map((page) => (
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
              disabled={currentPage >= lastPage}
              onClick={() => setCurrentPage((page) => Math.min(lastPage, page + 1))}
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
