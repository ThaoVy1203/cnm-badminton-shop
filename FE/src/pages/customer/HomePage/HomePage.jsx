import { useMemo, useState } from 'react'
import bannerImg from '../../../assets/images/banner.jpg'
import ProductCard from '../../../components/customer/ProductCard/ProductCard'
import { categories, products, reviews } from '../../../data/products'
import './HomePage.css'

const PRODUCT_TABS = [
  { id: 'bestseller', label: 'Bán chạy' },
  { id: 'new', label: 'Sản phẩm mới' },
  { id: 'sale', label: 'Khuyến mãi' },
]

function HomePage({
  onAddToCart,
  onViewDetail,
  searchQuery = '',
  onClearSearch,
  onNavigate,
}) {
  const [activeTab, setActiveTab] = useState('bestseller')

  const filteredProducts = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase()

    return products.filter((product) => {
      const matchesTab = product.tags.includes(activeTab)
      const matchesKeyword =
        !keyword ||
        product.name.toLowerCase().includes(keyword) ||
        product.brand.toLowerCase().includes(keyword)

      return matchesTab && matchesKeyword
    })
  }, [activeTab, searchQuery])

  return (
    <>
      {/* Hero Banner */}
      <section className="hero-banner">
        <img
          src={bannerImg}
          alt="Vợt cầu lông và quả cầu lông trên nền sân xanh"
          className="hero-banner__bg"
        />
        <div className="hero-banner__overlay" />

        <div className="container hero-banner__content">
          <div className="hero-banner__text">
            <h1 className="hero-banner__title">BADMINTON IS YOUR PASSION</h1>
            <p className="hero-banner__subtitle">
              Khám phá bộ sưu tập cầu lông mới nhất — vợt trợ lực, giày bám sân và trang phục
              thi đấu chuẩn chuyên nghiệp từ Yonex, Victor, Li-Ning.
            </p>
            <div className="hero-banner__actions">
              <a href="#bestsellers" className="hero-banner__cta">
                MUA SẮM NGAY
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Danh mục sản phẩm nổi bật */}
      <section id="categories" className="home-section home-section--tinted">
        <div className="container">
          <div className="section-header">
            <div>
              <h2 className="section-header__title">Danh mục sản phẩm nổi bật</h2>
              <p className="section-header__subtitle">
                Chọn nhanh trang bị phù hợp với phong cách đánh và trình độ của bạn.
              </p>
            </div>
            <a
              href="#/categories"
              className="section-header__link"
              onClick={(event) => {
                if (!onNavigate) return
                event.preventDefault()
                onNavigate('categories')
              }}
            >
              <span>Xem tất cả danh mục</span>
              <span className="material-symbols-outlined" aria-hidden="true">
                chevron_right
              </span>
            </a>
          </div>

          <div className="card-grid card-grid--4">
            {categories.map((category) => (
              <a
                key={category.id}
                href="#/categories"
                className="category-card"
                onClick={(event) => {
                  if (!onNavigate) return
                  event.preventDefault()
                  onNavigate('categories')
                }}
              >
                <div className="category-card__media">
                  <img src={category.image} alt={category.alt} className="category-card__img" />
                </div>
                <div className="category-card__body">
                  <h3 className="category-card__title">{category.name}</h3>
                  <p className="category-card__desc">{category.description}</p>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Sản phẩm bán chạy */}
      <section id="bestsellers" className="home-section">
        <div className="container">
          <div className="section-header">
            <div>
              <h2 className="section-header__title">Sản phẩm bán chạy</h2>
              <p className="section-header__subtitle">
                Những mẫu vợt và giày được cộng đồng lông thủ tin chọn nhiều nhất tháng này.
              </p>
            </div>

            <div className="product-tabs" role="tablist" aria-label="Bộ lọc sản phẩm trang chủ">
              {PRODUCT_TABS.map((tab) => {
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`product-tab ${isActive ? 'product-tab--active' : ''}`}
                    onClick={() => setActiveTab(tab.id)}
                  >
                    {tab.label}
                  </button>
                )
              })}
            </div>
          </div>

          {filteredProducts.length > 0 ? (
            <div className="card-grid card-grid--4">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onAddToCart={onAddToCart}
                  onViewDetail={onViewDetail}
                />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>Không tìm thấy sản phẩm phù hợp với từ khóa “{searchQuery}”.</p>
              <button type="button" className="empty-state__btn" onClick={onClearSearch}>
                Xóa bộ lọc tìm kiếm
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Đánh giá khách hàng */}
      <section id="reviews" className="home-section">
        <div className="container">
          <div className="section-header section-header--simple">
            <h2 className="section-header__title">Đánh giá khách hàng</h2>
            <p className="section-header__subtitle">
              Trải nghiệm thực tế từ người chơi tại hệ thống Goodminton.
            </p>
          </div>

          <div className="card-grid card-grid--3">
            {reviews.map((review) => (
              <article key={review.id} className="review-card">
                <div>
                  <div
                    className="review-card__stars"
                    aria-label={`${review.rating} trên 5 sao`}
                  >
                    {Array.from({ length: review.rating }).map((_, idx) => (
                      <span
                        key={idx}
                        className="material-symbols-outlined is-filled"
                        aria-hidden="true"
                      >
                        star
                      </span>
                    ))}
                  </div>
                  <p className="review-card__quote">{review.quote}</p>
                </div>
                <header className="review-card__author">
                  <h3>{review.author}</h3>
                  <p>{review.meta}</p>
                </header>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

export default HomePage
