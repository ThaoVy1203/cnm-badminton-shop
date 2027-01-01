import './AboutPage.css'

const COMMITMENTS = [
  {
    id: 'authentic',
    title: 'Hàng chính hãng 100%',
    description: 'Đầy đủ tem mác và bảo hành khung vợt theo tiêu chuẩn hãng.',
  },
  {
    id: 'stringing',
    title: 'Căng cước máy điện tử',
    description: 'Đan vợt 4 nút chuẩn xác, giữ khung vợt ổn định và bền lâu.',
  },
  {
    id: 'return',
    title: 'Đổi trả trong 7 ngày',
    description: 'Hỗ trợ đổi size giày, trang phục linh hoạt khi còn nguyên tem mác.',
  },
]

function AboutPage({ storeSettings = null, onNavigate }) {
  const storeInfo = [
    {
      id: 'address',
      icon: 'location_on',
      label: 'Địa chỉ',
      value: storeSettings?.address || '48 Cao Thắng, P.Hải Châu, TP.Đà Nẵng',
    },
    {
      id: 'hours',
      icon: 'schedule',
      label: 'Giờ mở cửa',
      value: '08:00 – 21:30 (Thứ 2 – Chủ nhật)',
    },
    {
      id: 'hotline',
      icon: 'call',
      label: 'Hotline',
      value: storeSettings?.hotline || '19000311',
    },
    {
      id: 'email',
      icon: 'mail',
      label: 'Email',
      value: storeSettings?.email || 'goodmintonshop@gmail.com',
    },
  ]

  return (
    <section className="about-section">
      <div className="about-container">
        {/* Left: Story & Commitments */}
        <div className="about-story">
          <div className="about-intro">
            <h1 className="about-intro__title">Giới thiệu Goodminton</h1>
            <p className="about-intro__text">
              Goodminton phân phối các sản phẩm cầu lông chính hãng từ Yonex, Victor và Li-Ning,
              phục vụ từ người chơi phong trào đến vận động viên thi đấu. Tại cửa hàng, bạn có
              thể cầm thử vợt trực tiếp, thử size giày và căng cước theo đúng lực tay của mình.
            </p>
          </div>

          <div className="about-commitments">
            <h2 className="about-commitments__title">Cam kết dịch vụ</h2>
            <ul className="about-commitments__list">
              {COMMITMENTS.map((item) => (
                <li key={item.id} className="about-commitments__item">
                  <span
                    className="material-symbols-outlined about-commitments__icon"
                    aria-hidden="true"
                  >
                    check_circle
                  </span>
                  <div>
                    <p className="about-commitments__name">{item.title}</p>
                    <p className="about-commitments__desc">{item.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right: Store Contact Card */}
        <aside className="about-card">
          <h2 className="about-card__title">Thông tin cửa hàng</h2>

          <div className="about-card__list">
            {storeInfo.map((item) => (
              <div key={item.id} className="about-card__item">
                <span
                  className="material-symbols-outlined about-card__icon"
                  aria-hidden="true"
                >
                  {item.icon}
                </span>
                <div>
                  <p className="about-card__label">{item.label}</p>
                  <p className="about-card__value">{item.value}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="about-card__actions">
            <a
              href="#/products"
              className="about-card__btn about-card__btn--primary"
              onClick={(event) => {
                if (!onNavigate) return
                event.preventDefault()
                onNavigate('products', null, 'all')
              }}
            >
              Xem sản phẩm
            </a>
            <a
              href="#/categories"
              className="about-card__btn about-card__btn--secondary"
              onClick={(event) => {
                if (!onNavigate) return
                event.preventDefault()
                onNavigate('categories')
              }}
            >
              Danh mục
            </a>
          </div>
        </aside>
      </div>
    </section>
  )
}

export default AboutPage
