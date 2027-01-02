import { useEffect, useState } from 'react'
import {
  getCategoriesApi,
  getFeaturedReviewsApi,
  getProductsApi,
  mapProductFromApi,
} from '../../../api/catalogApi'
import bannerImg from '../../../assets/images/banner.jpg'
import ProductCard from '../../../components/customer/ProductCard/ProductCard'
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
  const [categories, setCategories] = useState([])
  const [featuredReviews, setFeaturedReviews] = useState([])
  const [productsState, setProductsState] = useState({
    key: '',
    items: [],
    error: '',
  })

  useEffect(() => {
    let isMounted = true
    getCategoriesApi()
      .then((list) => {
        if (!isMounted) return
        setCategories(list.slice(0, 4))
      })
      .catch(() => {
        if (!isMounted) return
        setCategories([])
      })

    getFeaturedReviewsApi({ limit: 3 })
      .then((list) => {
        if (!isMounted) return
        setFeaturedReviews(list)
      })
      .catch(() => {
        if (!isMounted) return
        setFeaturedReviews([])
      })

    return () => {
      isMounted = false
    }
  }, [])

  const trimmedSearch = searchQuery.trim()
  const requestKey = `${activeTab}::${trimmedSearch}`
  const isLoadingProducts = productsState.key !== requestKey

  useEffect(() => {
    let isMounted = true
    const params = {
      tab: activeTab,
      limit: 4,
    }
    if (trimmedSearch) {
      params.search = trimmedSearch
    }

    getProductsApi(params)
      .then(({ items }) => {
        if (!isMounted) return
        setProductsState({
          key: requestKey,
          items: items.map(mapProductFromApi),
          error: '',
        })
      })
      .catch(() => {
        if (!isMounted) return
        setProductsState({
          key: requestKey,
          items: [],
          error: 'Không thể tải danh sách sản phẩm. Vui lòng thử lại.',
        })
      })

    return () => {
      isMounted = false
    }
  }, [activeTab, trimmedSearch, requestKey])

  const filteredProducts = productsState.items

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
                href={`#/products?category=${category.slug}`}
                className="category-card"
                onClick={(event) => {
                  if (!onNavigate) return
                  event.preventDefault()
                  onNavigate('products', null, category.slug)
                }}
              >
                <div className="category-card__media">
                  <img
                    src={category.image_url || '/images/Categories/racket.jpeg'}
                    alt={category.name}
                    className={category.slug === 'vot-cau-long' ? 'category-card__img category-card__img--racket' : 'category-card__img'}
                  />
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

          {isLoadingProducts ? (
            <div className="empty-state">
              <p>Đang tải danh sách sản phẩm...</p>
            </div>
          ) : productsState.error ? (
            <div className="empty-state">
              <p>{productsState.error}</p>
            </div>
          ) : filteredProducts.length > 0 ? (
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
              <p>
                {trimmedSearch
                  ? `Không tìm thấy sản phẩm phù hợp với từ khóa “${searchQuery}”.`
                  : 'Hiện chưa có sản phẩm trong mục này.'}
              </p>
              {trimmedSearch && (
                <button type="button" className="empty-state__btn" onClick={onClearSearch}>
                  Xóa bộ lọc tìm kiếm
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Đánh giá khách hàng từ cơ sở dữ liệu */}
      <section id="reviews" className="home-section">
        <div className="container">
          <div className="section-header section-header--simple">
            <h2 className="section-header__title">Đánh giá khách hàng</h2>
            <p className="section-header__subtitle">
              Trải nghiệm thực tế từ người chơi tại hệ thống Goodminton.
            </p>
          </div>

          {featuredReviews.length > 0 ? (
            <div className="card-grid card-grid--3">
              {featuredReviews.map((review) => (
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
                    <p className="review-card__quote">“{review.comment}”</p>
                  </div>
                  <header className="review-card__author">
                    <h3>{review.author_name}</h3>
                    <p>{review.product_name}</p>
                  </header>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>Chưa có đánh giá nào được hiển thị.</p>
            </div>
          )}
        </div>
      </section>
    </>
  )
}

export default HomePage
