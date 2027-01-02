import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  createProductReviewApi,
  getProductDetailApi,
  getProductReviewsApi,
  mapProductFromApi,
} from '../../../api/catalogApi'
import ProductCard from '../../../components/customer/ProductCard/ProductCard'
import { formatPrice } from '../../../data/products'
import './ProductDetailPage.css'

function formatReviewDate(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function ProductDetailPage({
  productId,
  currentUser = null,
  onAddToCart,
  onNavigate,
  onViewDetail,
}) {
  const [product, setProduct] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [selectedImageIndex, setSelectedImageIndex] = useState(0)
  const [selectedOptions, setSelectedOptions] = useState({})
  const [quantity, setQuantity] = useState(1)
  const [activeTab, setActiveTab] = useState('specs')
  const [showAddedFeedback, setShowAddedFeedback] = useState(false)

  const [reviews, setReviews] = useState([])
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewComment, setReviewComment] = useState('')
  const [isSubmittingReview, setIsSubmittingReview] = useState(false)
  const [reviewFeedback, setReviewFeedback] = useState('')
  const [reviewError, setReviewError] = useState('')

  const loadReviews = useCallback(async () => {
    try {
      const res = await getProductReviewsApi(productId)
      setReviews(res.items || [])
    } catch {
      setReviews([])
    }
  }, [productId])

  useEffect(() => {
    let isMounted = true
    Promise.all([
      getProductDetailApi(productId),
      getProductReviewsApi(productId).catch(() => ({ items: [] })),
    ])
      .then(([raw, reviewRes]) => {
        if (!isMounted) return
        const mapped = mapProductFromApi(raw)
        setProduct(mapped)
        setReviews(reviewRes.items || [])
        const initialOptions = {}
        ;(mapped?.optionGroups || []).forEach((group) => {
          initialOptions[group.id] = group.options[0]
        })
        setSelectedOptions(initialOptions)
        setSelectedImageIndex(0)
        setQuantity(1)
        setShowAddedFeedback(false)
        setErrorMessage('')
      })
      .catch(() => {
        if (!isMounted) return
        setProduct(null)
        setErrorMessage('Không tìm thấy sản phẩm hoặc không thể kết nối máy chủ.')
      })
      .finally(() => {
        if (!isMounted) return
        setIsLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [productId])

  const handleSubmitReview = async (event) => {
    event.preventDefault()
    if (isSubmittingReview) return

    const trimmed = reviewComment.trim()
    if (trimmed.length < 5) {
      setReviewError('Nội dung đánh giá tối thiểu 5 ký tự.')
      return
    }

    setIsSubmittingReview(true)
    setReviewError('')
    setReviewFeedback('')
    try {
      const res = await createProductReviewApi(productId, {
        rating: reviewRating,
        comment: trimmed,
      })
      setReviewComment('')
      setReviewRating(5)
      setReviewFeedback(
        res.message || 'Cảm ơn bạn đã đánh giá! Đánh giá của bạn đang chờ duyệt hiển thị.',
      )
      await loadReviews()
    } catch (error) {
      const errors = error?.response?.data?.errors
      const first = errors ? Object.values(errors).flat()[0] : null
      setReviewError(first || error?.response?.data?.message || 'Không thể gửi đánh giá.')
    } finally {
      setIsSubmittingReview(false)
    }
  }

  const matchedVariant = useMemo(() => {
    if (!product?.variants?.length) return null
    return (
      product.variants.find((variant) => {
        const colorOk =
          !selectedOptions.color || variant.color?.name === selectedOptions.color
        const sizeGroupKey = variant.size?.group
        const sizeOk =
          !sizeGroupKey ||
          !selectedOptions[sizeGroupKey] ||
          variant.size?.value === selectedOptions[sizeGroupKey]
        return colorOk && sizeOk
      }) || null
    )
  }, [product, selectedOptions])

  if (isLoading) {
    return (
      <section className="detail-hero">
        <div className="container" style={{ padding: '48px 0', textAlign: 'center' }}>
          <p>Đang tải thông tin sản phẩm...</p>
        </div>
      </section>
    )
  }

  if (!product || errorMessage) {
    return (
      <section className="detail-hero">
        <div className="container" style={{ padding: '48px 0', textAlign: 'center' }}>
          <h1 className="detail-title">{errorMessage || 'Không tìm thấy sản phẩm'}</h1>
          <a
            href="#/products"
            className="detail-btn detail-btn--primary"
            style={{ display: 'inline-flex', marginTop: '16px' }}
            onClick={(event) => {
              event.preventDefault()
              onNavigate?.('products', null, 'all')
            }}
          >
            Quay lại danh sách sản phẩm
          </a>
        </div>
      </section>
    )
  }

  const colorVariants = product.variants.filter((v) => v.color?.name === selectedOptions.color)
  const colorId = colorVariants[0]?.color?.id
  const colorImages = colorId ? product.gallery.filter((img) => img.colorId === colorId) : []
  const sharedImages = product.gallery.filter((img) => img.colorId == null)
  const gallery = colorImages.length ? colorImages : sharedImages
  const activeImage = gallery[selectedImageIndex] || gallery[0] || product.gallery[0]
  const savings = product.originalPrice ? product.originalPrice - product.price : 0
  const variantStock = matchedVariant ? matchedVariant.stock_quantity : 0
  const stockDisplay = variantStock > 0 ? `Còn hàng (${variantStock})` : 'Tạm hết hàng'

  const handleSelectOption = (groupId, value) => {
    if (groupId === 'color' && value !== selectedOptions.color) {
      setSelectedImageIndex(0)
      const sizes = product.variants.filter((v) => v.color?.name === value && v.size).map((v) => v.size)
      const key = sizes[0]?.group
      if (key && !sizes.some((size) => size.value === selectedOptions[key])) {
        setSelectedOptions((prev) => ({ ...prev, [key]: sizes[0].value }))
      }
    }
    setQuantity(1)
    setShowAddedFeedback(false)
    setSelectedOptions((prev) => ({ ...prev, [groupId]: value }))
  }

  const handleUpdateQty = (delta) => {
    setQuantity((prev) => Math.max(1, prev + delta))
  }

  const handleAdd = async () => {
    if (matchedVariant && await onAddToCart?.(product, quantity, matchedVariant)) {
      setShowAddedFeedback(true)
    }
  }

  return (
    <>
      {/* Product Hero Section */}
      <section className="detail-hero">
        <div className="container detail-hero__grid">
          {/* Left: Gallery */}
          <div className="detail-gallery">
            <div className="detail-gallery__main">
              <img
                src={activeImage.src}
                alt={activeImage.alt}
                className="detail-gallery__main-img"
              />
              {product.badge && (
                <span
                  className={`detail-gallery__badge detail-gallery__badge--${product.badge.variant} tabular-nums`}
                >
                  {product.badge.text}
                </span>
              )}
            </div>

            <div className="detail-gallery__thumbs">
              {gallery.map((img, index) => (
                <button
                  key={`${product.id}-thumb-${index}`}
                  type="button"
                  className={`detail-thumb ${selectedImageIndex === index ? 'detail-thumb--active' : ''}`}
                  onClick={() => setSelectedImageIndex(index)}
                  aria-label={`Xem ảnh ${index + 1}: ${img.alt}`}
                >
                  <img src={img.src} alt={img.alt} className="detail-thumb__img" />
                </button>
              ))}
            </div>
          </div>

          {/* Right: Purchase Details */}
          <div className="detail-info">
            <div className="detail-head">
              <div className="detail-meta-top">
                <span className="detail-brand">{product.brand}</span>
                <span className="detail-stock">{stockDisplay}</span>
              </div>

              <h1 className="detail-title">{product.name}</h1>

              <div className="detail-stats">
                <span className="detail-rating">
                  <span className="material-symbols-outlined is-filled" aria-hidden="true">
                    star
                  </span>
                  <strong className="tabular-nums">{product.rating}</strong>
                </span>
                <span className="detail-dot" aria-hidden="true">
                  •
                </span>
                <span className="tabular-nums">{product.reviewCount} đánh giá</span>
                <span className="detail-dot" aria-hidden="true">
                  •
                </span>
                <span className="tabular-nums">Đã bán {product.soldCount}</span>
              </div>
            </div>

            <div className="detail-price-box">
              <span className="detail-price-box__current tabular-nums">
                {formatPrice(product.price)}
              </span>
              {product.originalPrice && (
                <>
                  <span className="detail-price-box__old tabular-nums">
                    {formatPrice(product.originalPrice)}
                  </span>
                  <span className="detail-price-box__save tabular-nums">
                    Tiết kiệm {formatPrice(savings)}
                  </span>
                </>
              )}
            </div>

            <p className="detail-desc">{product.description}</p>

            {/* Dynamic Option Groups */}
            {product.optionGroups.map((group) => (
              <div key={group.id} className="detail-option-group">
                <span className="detail-option-group__label">{group.label}</span>
                <div className="detail-option-group__list">
                  {group.options.map((opt) => {
                    const isSelected = selectedOptions[group.id] === opt
                    return (
                      <button
                        key={opt}
                        type="button"
                        className={`detail-option-btn ${isSelected ? 'detail-option-btn--active' : ''}`}
                        onClick={() => handleSelectOption(group.id, opt)}
                      >
                        {opt}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}

            {/* Quantity & Actions */}
            <div className="detail-actions">
              <div className="qty-control">
                <button
                  type="button"
                  aria-label="Giảm số lượng"
                  className="qty-control__btn"
                  onClick={() => handleUpdateQty(-1)}
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    remove
                  </span>
                </button>
                <span className="qty-control__value tabular-nums">{quantity}</span>
                <button
                  type="button"
                  aria-label="Tăng số lượng"
                  className="qty-control__btn"
                  disabled={quantity >= variantStock}
                  onClick={() => handleUpdateQty(1)}
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    add
                  </span>
                </button>
              </div>

              <div className="detail-actions__buttons">
                <button
                  type="button"
                  className="detail-btn detail-btn--primary"
                  disabled={variantStock <= 0}
                  onClick={handleAdd}
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    add_shopping_cart
                  </span>
                  <span>{variantStock > 0 ? 'Thêm vào giỏ hàng' : 'Hết hàng'}</span>
                </button>

                <button
                  type="button"
                  className="detail-btn detail-btn--secondary"
                  disabled={!matchedVariant || quantity > variantStock}
                  onClick={() => {
                    window.location.hash = `#/checkout?variant=${matchedVariant.id}&quantity=${quantity}`
                    window.scrollTo(0, 0)
                  }}
                >
                  Mua ngay
                </button>
              </div>
            </div>

            {showAddedFeedback && (
              <p className="detail-feedback" role="status">
                Đã thêm sản phẩm vào giỏ hàng.
              </p>
            )}

            {/* Store Commitments */}
            <div className="detail-commitments">
              <div className="detail-commitments__item">
                <span className="material-symbols-outlined" aria-hidden="true">
                  verified
                </span>
                <span>Chính hãng 100%</span>
              </div>
              <div className="detail-commitments__item">
                <span className="material-symbols-outlined" aria-hidden="true">
                  shield
                </span>
                <span>
                  {product.warrantyMonths
                    ? `Bảo hành ${product.warrantyMonths} tháng`
                    : 'Đảm bảo chất lượng'}
                </span>
              </div>
              <div className="detail-commitments__item">
                <span className="material-symbols-outlined" aria-hidden="true">
                  autorenew
                </span>
                <span>Đổi trả trong 7 ngày</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Tabs: Specifications & Reviews */}
      <section className="detail-tabs-section">
        <div className="container">
          <div className="detail-tabs-nav" role="tablist" aria-label="Thông tin chi tiết sản phẩm">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'specs'}
              className={`detail-tab-btn ${activeTab === 'specs' ? 'detail-tab-btn--active' : ''}`}
              onClick={() => setActiveTab('specs')}
            >
              Mô tả
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'reviews'}
              className={`detail-tab-btn ${activeTab === 'reviews' ? 'detail-tab-btn--active' : ''}`}
              onClick={() => setActiveTab('reviews')}
            >
              Đánh giá ({product.reviewCount})
            </button>
          </div>

          {activeTab === 'specs' ? (
            <div className="detail-specs-grid">
              <div className="detail-panel-card">
                <div className="detail-panel-card__head">
                  <h2 className="detail-panel-card__title">Thông số chi tiết</h2>
                  <span className="detail-panel-card__code">
                    {matchedVariant?.sku || product.code}
                  </span>
                </div>

                <div className="specs-list">
                  {product.specs.map((spec) => (
                    <div key={spec.label} className="specs-item">
                      <span className="specs-item__label">{spec.label}</span>
                      <span className="specs-item__value">{spec.value}</span>
                    </div>
                  ))}
                  {product.warrantyNote && (
                    <div className="specs-item">
                      <span className="specs-item__label">Điều kiện bảo hành</span>
                      <span className="specs-item__value">{product.warrantyNote}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="detail-panel-card detail-panel-card--spaced">
                <div className="detail-highlight-body">
                  <h2 className="detail-panel-card__title detail-panel-card__title--bordered">
                    Đặc điểm nổi bật
                  </h2>
                  <p className="detail-highlight-summary">{product.highlightSummary}</p>
                </div>

                <ul className="detail-highlight-list">
                  {product.highlights.map((text) => (
                    <li key={text} className="detail-highlight-list__item">
                      <span className="material-symbols-outlined" aria-hidden="true">
                        check_circle
                      </span>
                      <span>{text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="detail-reviews-wrap">
              {/* Review Form */}
              <div className="detail-review-form-card">
                <h2 className="detail-panel-card__title">Viết đánh giá sản phẩm</h2>
                {currentUser ? (
                  <form className="detail-review-form" onSubmit={handleSubmitReview}>
                    <div className="detail-review-stars" role="radiogroup" aria-label="Chọn số sao">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          className={`detail-star-btn ${star <= reviewRating ? 'is-selected' : ''}`}
                          aria-label={`${star} sao`}
                          onClick={() => setReviewRating(star)}
                        >
                          ★
                        </button>
                      ))}
                      <span className="detail-review-stars__label">{reviewRating} / 5 sao</span>
                    </div>

                    <textarea
                      rows={3}
                      required
                      minLength={5}
                      maxLength={1000}
                      placeholder="Chia sẻ trải nghiệm thực tế của bạn về sản phẩm..."
                      value={reviewComment}
                      onChange={(event) => setReviewComment(event.target.value)}
                      className="detail-review-textarea"
                    />

                    {reviewError && (
                      <p className="detail-review-error" role="alert">
                        {reviewError}
                      </p>
                    )}
                    {reviewFeedback && (
                      <p className="detail-feedback" role="status">
                        {reviewFeedback}
                      </p>
                    )}

                    <div className="detail-review-form__actions">
                      <button
                        type="submit"
                        className="detail-btn detail-btn--primary"
                        disabled={isSubmittingReview}
                      >
                        {isSubmittingReview ? 'Đang gửi...' : 'Gửi đánh giá'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="detail-review-login-prompt">
                    <p className="detail-review-card__text">
                      Vui lòng đăng nhập tài khoản khách hàng để gửi đánh giá sản phẩm này.
                    </p>
                    <button
                      type="button"
                      className="detail-btn detail-btn--secondary"
                      onClick={() => onNavigate?.('login')}
                    >
                      Đăng nhập ngay
                    </button>
                  </div>
                )}
              </div>

              {/* Approved Reviews List */}
              {reviews.length > 0 ? (
                <div className="detail-reviews-grid">
                  {reviews.map((review) => (
                    <article key={review.id} className="detail-review-card">
                      <div className="detail-review-card__head">
                        <div>
                          <span className="detail-review-card__author">{review.author_name}</span>
                          {review.created_at && (
                            <span className="detail-review-card__date">
                              {' '}
                              · {formatReviewDate(review.created_at)}
                            </span>
                          )}
                        </div>
                        <span className="detail-review-card__score tabular-nums">
                          {Number(review.rating).toFixed(1)} ★
                        </span>
                      </div>
                      {review.is_own_pending && (
                        <span className="detail-review-pending-badge">
                          Đang chờ quản trị viên duyệt
                        </span>
                      )}
                      <p className="detail-review-card__text">{review.comment}</p>
                      {review.admin_reply && (
                        <div className="detail-review-reply">
                          <strong>Phản hồi từ Goodminton:</strong> {review.admin_reply}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              ) : (
                <div className="detail-review-empty">
                  <p>Chưa có đánh giá nào cho sản phẩm này. Hãy là người đầu tiên chia sẻ trải nghiệm!</p>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Related Products */}
      <section className="detail-related-section">
        <div className="container">
          <div className="detail-related-head">
            <h2 className="detail-related-title">Sản phẩm liên quan</h2>
            <a
              href="#/products"
              className="detail-related-link"
              onClick={(event) => {
                if (!onNavigate) return
                event.preventDefault()
                onNavigate('products', null, 'all')
              }}
            >
              Xem tất cả
            </a>
          </div>

          <div className="detail-related-grid">
            {product.relatedProducts.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                onAddToCart={onAddToCart}
                onViewDetail={onViewDetail}
              />
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

export default ProductDetailPage
