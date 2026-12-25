import './DashboardPage.css'

const KPI_CARDS = [
  {
    id: 'products',
    label: 'Tổng số sản phẩm',
    value: '248',
    trend: '+12 sản phẩm mới tháng này',
    icon: 'inventory_2',
    highlightValue: false,
  },
  {
    id: 'users',
    label: 'Tổng số người dùng',
    value: '1.842',
    trend: '+18% so với tháng trước',
    icon: 'group',
    highlightValue: false,
  },
  {
    id: 'orders',
    label: 'Tổng số đơn hàng',
    value: '634',
    trend: '24 đơn đang chờ xử lý',
    icon: 'shopping_cart',
    highlightValue: false,
  },
  {
    id: 'revenue',
    label: 'Doanh thu tháng 12',
    value: '482.5M₫',
    trend: '+24.6% vượt mục tiêu',
    icon: 'payments',
    highlightValue: true,
  },
]

const MONTHLY_REVENUE = [
  { month: 'T1', percent: 42, revenue: '210M₫' },
  { month: 'T2', percent: 38, revenue: '190M₫' },
  { month: 'T3', percent: 54, revenue: '270M₫' },
  { month: 'T4', percent: 60, revenue: '300M₫' },
  { month: 'T5', percent: 52, revenue: '260M₫' },
  { month: 'T6', percent: 68, revenue: '340M₫' },
  { month: 'T7', percent: 74, revenue: '370M₫' },
  { month: 'T8', percent: 70, revenue: '350M₫' },
  { month: 'T9', percent: 82, revenue: '410M₫' },
  { month: 'T10', percent: 78, revenue: '390M₫' },
  { month: 'T11', percent: 88, revenue: '440M₫' },
  { month: 'T12', percent: 96, revenue: '482.5M₫', isCurrent: true },
]

const BEST_SELLING_PRODUCTS = [
  {
    id: 1,
    name: 'Yonex Astrox 77 Pro',
    soldLabel: 'Đã bán 142 cây',
    revenue: '495M₫',
    image: '/images/Products/racket.jpeg',
    alt: 'Yonex Astrox 77 Pro',
  },
  {
    id: 2,
    name: 'Giày Comfort Z3 Wide',
    soldLabel: 'Đã bán 98 đôi',
    revenue: '263M₫',
    image: '/images/Products/shoes.jpeg',
    alt: 'Giày Comfort Z3 Wide',
  },
  {
    id: 3,
    name: 'Nanoflare 800 Pro',
    soldLabel: 'Đã bán 64 cây',
    revenue: '265M₫',
    image: '/images/Products/racket1.jpeg',
    alt: 'Nanoflare 800 Pro',
  },
  {
    id: 4,
    name: 'Ống cầu Yonex AS-30',
    soldLabel: 'Đã bán 310 ống',
    revenue: '99M₫',
    image: '/images/Products/caulong.jpeg',
    alt: 'Ống cầu Yonex AS-30',
  },
]

const RECENT_ORDERS = [
  {
    code: '#GC-2026-089',
    customer: 'Nguyễn Minh Tuấn',
    product: 'Yonex Astrox 77 Pro + 2 món',
    payment: 'Stripe',
    total: '6.500.000₫',
    status: 'Đã thanh toán',
    statusVariant: 'success',
  },
  {
    code: '#GC-2026-088',
    customer: 'Trần Thảo Vy',
    product: 'Giày Yonex Comfort Z3 Wide',
    payment: 'COD',
    total: '2.690.000₫',
    status: 'Đang giao hàng',
    statusVariant: 'neutral',
  },
  {
    code: '#GC-2026-087',
    customer: 'Lê Hoàng Nam',
    product: 'Bao vợt Victor Pro 6 ngăn',
    payment: 'Stripe',
    total: '1.290.000₫',
    status: 'Hoàn tất',
    statusVariant: 'success',
  },
]

function DashboardPage({ searchQuery = '', onViewAllOrders }) {
  const normalizedQuery = searchQuery.trim().toLowerCase()

  const filteredProducts = normalizedQuery
    ? BEST_SELLING_PRODUCTS.filter((item) =>
        item.name.toLowerCase().includes(normalizedQuery),
      )
    : BEST_SELLING_PRODUCTS

  const filteredOrders = normalizedQuery
    ? RECENT_ORDERS.filter(
        (order) =>
          order.code.toLowerCase().includes(normalizedQuery) ||
          order.customer.toLowerCase().includes(normalizedQuery) ||
          order.product.toLowerCase().includes(normalizedQuery),
      )
    : RECENT_ORDERS

  return (
    <div className="admin-dashboard">
      {/* 4 KPI Cards */}
      <section aria-label="Chỉ số tổng quan" className="kpi-grid">
        {KPI_CARDS.map((card) => (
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
              <h2 className="dashboard-card__title">Biểu đồ doanh thu theo tháng (2026)</h2>
              <p className="dashboard-card__subtitle">
                Đơn vị: Triệu VNĐ · Thanh toán Stripe &amp; COD
              </p>
            </div>
            <span className="year-pill">Năm 2026</span>
          </div>

          <div
            className="revenue-bars"
            role="img"
            aria-label="Biểu đồ cột doanh thu 12 tháng năm 2026, cao nhất là tháng 12 với 482.5 triệu đồng"
          >
            {MONTHLY_REVENUE.map((item) => (
              <div
                key={item.month}
                className="revenue-bar-col"
                title={`${item.month}/2026: ${item.revenue}`}
              >
                <div
                  className={`revenue-bar-col__bar ${
                    item.isCurrent ? 'revenue-bar-col__bar--active' : ''
                  }`}
                  style={{ height: `${item.percent}%` }}
                />
                <span
                  className={`revenue-bar-col__label ${
                    item.isCurrent ? 'revenue-bar-col__label--active' : ''
                  }`}
                >
                  {item.month}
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
                      src={product.image}
                      alt={product.alt}
                      className="bestseller-item__thumb"
                    />
                    <div className="bestseller-item__meta">
                      <p className="bestseller-item__name">{product.name}</p>
                      <p className="bestseller-item__sold">{product.soldLabel}</p>
                    </div>
                  </div>
                  <span className="bestseller-item__revenue tabular-nums">
                    {product.revenue}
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
                {filteredOrders.map((order) => (
                  <tr key={order.code}>
                    <th scope="row" className="admin-table__code">
                      {order.code}
                    </th>
                    <td>{order.customer}</td>
                    <td className="admin-table__muted">{order.product}</td>
                    <td className="admin-table__mono">{order.payment}</td>
                    <td className="admin-table__total tabular-nums">{order.total}</td>
                    <td>
                      <span
                        className={`order-status-pill order-status-pill--${order.statusVariant}`}
                      >
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))}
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
