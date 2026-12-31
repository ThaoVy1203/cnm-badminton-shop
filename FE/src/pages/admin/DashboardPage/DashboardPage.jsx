import { useEffect, useState } from 'react'
import { getAdminDashboardApi } from '../../../api/adminApi'
import { formatPrice } from '../../../data/products'
import './DashboardPage.css'

const ORDER_STATUS_META = {
  pending: { label: 'Chờ xác nhận', variant: 'neutral' },
  confirmed: { label: 'Đã xác nhận', variant: 'neutral' },
  shipping: { label: 'Đang giao hàng', variant: 'neutral' },
  completed: { label: 'Hoàn tất', variant: 'success' },
  cancelled: { label: 'Đã hủy', variant: 'neutral' },
}

function formatCompactMoney(amount) {
  const num = Number(amount || 0)
  if (num >= 1000000) {
    return `${(num / 1000000).toFixed(1).replace(/\.0$/, '')}M₫`
  }
  return formatPrice(num)
}

function DashboardPage({ searchQuery = '', onViewAllOrders }) {
  const [selectedYear, setSelectedYear] = useState('')
  const [dashboard, setDashboard] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    let isMounted = true
    const params = selectedYear ? { year: Number(selectedYear) } : {}
    getAdminDashboardApi(params)
      .then((data) => {
        if (!isMounted) return
        setDashboard(data)
        setErrorMessage('')
      })
      .catch(() => {
        if (!isMounted) return
        setDashboard(null)
        setErrorMessage('Không thể tải dữ liệu thống kê tổng quan.')
      })
      .finally(() => {
        if (!isMounted) return
        setIsLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [selectedYear])

  if (isLoading) {
    return (
      <div className="admin-dashboard">
        <section className="dashboard-card">
          <p className="dashboard-empty">Đang tải dữ liệu thống kê từ máy chủ...</p>
        </section>
      </div>
    )
  }

  if (errorMessage || !dashboard) {
    return (
      <div className="admin-dashboard">
        <section className="dashboard-card">
          <p className="dashboard-empty">{errorMessage || 'Không có dữ liệu thống kê.'}</p>
        </section>
      </div>
    )
  }

  const kpi = dashboard.kpi || {}
  const kpiCards = [
    {
      id: 'products',
      label: 'Tổng số sản phẩm',
      value: (kpi.total_products ?? 0).toLocaleString('vi-VN'),
      trend: `${kpi.active_products ?? 0} sản phẩm đang mở bán`,
      icon: 'inventory_2',
      highlightValue: false,
    },
    {
      id: 'users',
      label: 'Tổng số khách hàng',
      value: (kpi.total_customers ?? 0).toLocaleString('vi-VN'),
      trend:
        (kpi.locked_customers ?? 0) > 0
          ? `${kpi.locked_customers} tài khoản tạm khóa`
          : 'Tất cả đang hoạt động',
      icon: 'group',
      highlightValue: false,
    },
    {
      id: 'orders',
      label: 'Tổng số đơn hàng',
      value: (kpi.total_orders ?? 0).toLocaleString('vi-VN'),
      trend: `${kpi.pending_orders ?? 0} đơn đang chờ xử lý`,
      icon: 'shopping_cart',
      highlightValue: false,
    },
    {
      id: 'revenue',
      label: `Doanh thu năm ${dashboard.year}`,
      value: formatCompactMoney(kpi.total_revenue),
      trend: `Tháng ${dashboard.current_month}: ${formatCompactMoney(kpi.current_month_revenue)}`,
      icon: 'payments',
      highlightValue: true,
    },
  ]

  const monthlyRevenue = dashboard.monthly_revenue || []
  const bestSellingProducts = dashboard.best_selling_products || []
  const recentOrders = dashboard.recent_orders || []

  const normalizedQuery = searchQuery.trim().toLowerCase()

  const filteredProducts = normalizedQuery
    ? bestSellingProducts.filter((item) =>
        item.name.toLowerCase().includes(normalizedQuery),
      )
    : bestSellingProducts

  const filteredOrders = normalizedQuery
    ? recentOrders.filter(
        (order) =>
          (order.code || '').toLowerCase().includes(normalizedQuery) ||
          (order.customer_name || '').toLowerCase().includes(normalizedQuery) ||
          (order.product_summary || '').toLowerCase().includes(normalizedQuery),
      )
    : recentOrders

  return (
    <div className="admin-dashboard">
      {/* 4 KPI Cards */}
      <section aria-label="Chỉ số tổng quan" className="kpi-grid">
        {kpiCards.map((card) => (
          <article key={card.id} className="kpi-card">
            <div className="kpi-card__head">
              <span className="kpi-card__label">{card.label}</span>
              <span className="kpi-card__icon-box" aria-hidden="true">
                <span className="material-symbols-outlined">{card.icon}</span>
              </span>
            </div>
            <span
              className={`kpi-card__value tabular-nums ${
                card.highlightValue ? 'kpi-card__value--primary' : ''
              }`}
            >
              {card.value}
            </span>
            <span className="kpi-card__trend">{card.trend}</span>
          </article>
        ))}
      </section>

      {/* Middle Row: Monthly Revenue Chart + Top Selling Products */}
      <section className="dashboard-middle" aria-label="Biểu đồ và sản phẩm bán chạy">
        <div className="dashboard-card revenue-chart-card">
          <div className="revenue-chart-card__head">
            <div>
              <h2 className="dashboard-card__title">
                Biểu đồ doanh thu theo tháng ({dashboard.year})
              </h2>
              <p className="dashboard-card__subtitle">
                Đơn vị: VNĐ · Thanh toán Stripe &amp; COD (không tính đơn hủy)
              </p>
            </div>
            <select
              aria-label="Chọn năm thống kê doanh thu"
              className="year-pill year-pill--select"
              value={String(selectedYear || dashboard.year)}
              onChange={(event) => setSelectedYear(event.target.value)}
            >
              {(dashboard.available_years?.length
                ? dashboard.available_years
                : [dashboard.year]
              ).map((yr) => (
                <option key={yr} value={String(yr)}>
                  Năm {yr}
                </option>
              ))}
            </select>
          </div>

          <div
            className="revenue-bars"
            role="img"
            aria-label={`Biểu đồ cột doanh thu 12 tháng năm ${dashboard.year}`}
          >
            {monthlyRevenue.map((item) => (
              <div
                key={item.month}
                className="revenue-bar-col"
                title={`${item.label}/${dashboard.year}: ${formatPrice(item.revenue)}`}
              >
                <div
                  className={`revenue-bar-col__bar ${
                    item.is_current ? 'revenue-bar-col__bar--active' : ''
                  }`}
                  style={{ height: `${Math.max(item.percent, item.revenue > 0 ? 8 : 2)}%` }}
                />
                <span
                  className={`revenue-bar-col__label ${
                    item.is_current ? 'revenue-bar-col__label--active' : ''
                  }`}
                >
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="dashboard-card bestsellers-card">
          <h2 className="dashboard-card__title">Sản phẩm bán chạy</h2>

          {filteredProducts.length > 0 ? (
            <div className="bestsellers-list">
              {filteredProducts.map((product) => (
                <div key={product.id} className="bestseller-item">
                  <div className="bestseller-item__left">
                    <img
                      src={product.image_url || '/images/Products/racket.jpeg'}
                      alt={product.name}
                      className="bestseller-item__thumb"
                    />
                    <div className="bestseller-item__meta">
                      <p className="bestseller-item__name">{product.name}</p>
                      <p className="bestseller-item__sold">
                        Đã bán {product.sold_count} sản phẩm
                      </p>
                    </div>
                  </div>
                  <span className="bestseller-item__revenue tabular-nums">
                    {formatCompactMoney(product.revenue)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="dashboard-empty">Không tìm thấy sản phẩm phù hợp.</p>
          )}
        </div>
      </section>

      {/* Bottom Row: Recent Orders Table */}
      <section className="dashboard-card recent-orders-card" aria-labelledby="recent-orders-heading">
        <div className="recent-orders-card__head">
          <h2 id="recent-orders-heading" className="dashboard-card__title">
            Danh sách đơn hàng gần đây
          </h2>
          <a
            href="#/admin/orders"
            className="recent-orders-card__link"
            onClick={(event) => {
              if (!onViewAllOrders) return
              event.preventDefault()
              onViewAllOrders()
            }}
          >
            Xem tất cả đơn hàng
          </a>
        </div>

        {filteredOrders.length > 0 ? (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="recent-orders-heading"
            className="admin-table-wrap"
          >
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">Mã đơn</th>
                  <th scope="col">Khách hàng</th>
                  <th scope="col">Sản phẩm chính</th>
                  <th scope="col">Thanh toán</th>
                  <th scope="col">Tổng tiền</th>
                  <th scope="col">Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => {
                  const statusMeta =
                    ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending
                  return (
                    <tr key={order.code}>
                      <th scope="row" className="admin-table__code">
                        #{order.code}
                      </th>
                      <td>{order.customer_name}</td>
                      <td className="admin-table__muted">{order.product_summary}</td>
                      <td className="admin-table__mono">
                        {order.payment_method === 'stripe' ? 'Stripe' : 'COD'}
                      </td>
                      <td className="admin-table__total tabular-nums">
                        {formatPrice(order.total_amount)}
                      </td>
                      <td>
                        <span
                          className={`order-status-pill order-status-pill--${statusMeta.variant}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="dashboard-empty">Không tìm thấy đơn hàng nào khớp với từ khóa.</p>
        )}
      </section>
    </div>
  )
}

export default DashboardPage
