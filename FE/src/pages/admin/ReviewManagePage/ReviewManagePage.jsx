import { useCallback, useEffect, useState } from 'react'
import {
  deleteAdminReviewApi,
  getAdminReviewsApi,
  replyAdminReviewApi,
  updateAdminReviewStatusApi,
} from '../../../api/adminApi'
import { formatDateOnlyVN } from '../../../api/customerApi'
import './ReviewManagePage.css'

const STAR_FILTERS = [
  { key: 'all', label: 'Tất cả sao' },
  { key: '5', label: '5 ★' },
  { key: '4', label: '4 ★' },
  { key: '3', label: '3 ★' },
  { key: '2', label: '2 ★' },
  { key: '1', label: '1 ★' },
]

const STATUS_LABELS = {
  approved: 'Đã duyệt hiển thị',
  pending: 'Chờ duyệt',
  hidden: 'Đang ẩn',
}

function renderStars(count) {
  const safe = Math.max(0, Math.min(5, Number(count) || 0))
  return `${'★'.repeat(safe)}${'☆'.repeat(5 - safe)}`
}

export default function ReviewManagePage({ onSummaryChange }) {
  const [reviews, setReviews] = useState([])
  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [starFilter, setStarFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [productFilter, setProductFilter] = useState('all')
  const [replyDrafts, setReplyDrafts] = useState({})
  const [isLoading, setIsLoading] = useState(true)
  const [toastMessage, setToastMessage] = useState('')

  const showToast = (msg) => {
    setToastMessage(msg)
    window.setTimeout(() => setToastMessage(''), 2600)
  }

  const fetchReviews = useCallback(async () => {
    const res = await getAdminReviewsApi({
      rating: starFilter !== 'all' ? starFilter : undefined,
      status: statusFilter !== 'all' ? statusFilter : undefined,
      category_id: categoryFilter !== 'all' ? categoryFilter : undefined,
      product_id: productFilter !== 'all' ? productFilter : undefined,
      per_page: 50,
    })
    setReviews(res.items || [])
    setCategories(res.categories || [])
    setProducts(res.products || [])
    onSummaryChange?.(res.summary)
  }, [starFilter, statusFilter, categoryFilter, productFilter, onSummaryChange])

  useEffect(() => {
    let isMounted = true
    getAdminReviewsApi({
      rating: starFilter !== 'all' ? starFilter : undefined,
      status: statusFilter !== 'all' ? statusFilter : undefined,
      category_id: categoryFilter !== 'all' ? categoryFilter : undefined,
      product_id: productFilter !== 'all' ? productFilter : undefined,
      per_page: 50,
    })
      .then((res) => {
        if (!isMounted) return
        setReviews(res.items || [])
        setCategories(res.categories || [])
        setProducts(res.products || [])
        onSummaryChange?.(res.summary)
      })
      .catch(() => {
        if (!isMounted) return
        setReviews([])
      })
      .finally(() => {
        if (!isMounted) return
        setIsLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [starFilter, statusFilter, categoryFilter, productFilter, onSummaryChange])

  const handleToggleApprove = async (review) => {
    const nextStatus = review.status === 'approved' ? 'hidden' : 'approved'
    try {
      const res = await updateAdminReviewStatusApi(review.id, nextStatus)
      await fetchReviews()
      showToast(res.message || 'Đã cập nhật trạng thái đánh giá.')
    } catch (error) {
      showToast(error.response?.data?.message || 'Không thể cập nhật trạng thái đánh giá.')
    }
  }

  const handleReplySubmit = async (event, reviewId) => {
    event.preventDefault()
    const draft = (replyDrafts[reviewId] || '').trim()
    if (!draft) return

    try {
      const res = await replyAdminReviewApi(reviewId, draft)
      setReplyDrafts((prev) => ({ ...prev, [reviewId]: '' }))
      await fetchReviews()
      showToast(res.message || 'Đã gửi phản hồi đánh giá.')
    } catch (error) {
      const validationErrors = error.response?.data?.errors
      const firstError = validationErrors ? Object.values(validationErrors).flat()[0] : null
      showToast(firstError || error.response?.data?.message || 'Không thể gửi phản hồi.')
    }
  }

  const handleDeleteReview = async (reviewId) => {
    try {
      const res = await deleteAdminReviewApi(reviewId)
      await fetchReviews()
      showToast(res.message || 'Đã xóa đánh giá.')
    } catch (error) {
      showToast(error.response?.data?.message || 'Không thể xóa đánh giá.')
    }
  }

  return (
    <div className="review-manage-page">
      <section aria-label="Bộ lọc đánh giá" className="review-filter-bar">
        <div className="review-star-group" role="group" aria-label="Lọc theo số sao">
          {STAR_FILTERS.map((filter) => (
            <button
              key={filter.key}
              type="button"
              onClick={() => setStarFilter(filter.key)}
              className={`review-star-btn ${
                starFilter === filter.key ? 'is-active' : ''
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>

        <div className="review-select-group">
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Lọc theo trạng thái"
            className="review-filter-select"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="approved">Đã duyệt hiển thị</option>
            <option value="pending">Chờ duyệt</option>
            <option value="hidden">Đang ẩn</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            aria-label="Lọc theo danh mục"
            className="review-filter-select"
          >
            <option value="all">Tất cả danh mục</option>
            {categories.map((cat) => (
              <option key={cat.id} value={String(cat.id)}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            value={productFilter}
            onChange={(event) => setProductFilter(event.target.value)}
            aria-label="Lọc theo sản phẩm"
            className="review-filter-select"
          >
            <option value="all">Tất cả sản phẩm</option>
            {products.map((prod) => (
              <option key={prod.id} value={String(prod.id)}>
                {prod.name}
              </option>
            ))}
          </select>
        </div>
      </section>

      {isLoading ? (
        <div className="review-empty-card">
          <p className="review-empty-title">Đang tải danh sách đánh giá...</p>
        </div>
      ) : reviews.length === 0 ? (
        <div className="review-empty-card">
          <p className="review-empty-title">Không có đánh giá phù hợp</p>
          <p className="review-empty-subtitle">
            Thử thay đổi bộ lọc số sao, trạng thái, danh mục hoặc sản phẩm để xem thêm đánh giá.
          </p>
        </div>
      ) : (
        <div className="review-list">
          {reviews.map((review) => {
            const isApproved = review.status === 'approved'
            const statusLabel = STATUS_LABELS[review.status] || review.status
            return (
              <article key={review.id} className="review-card">
                <div className="review-card-top">
                  <div>
                    <p className="review-card-author">
                      {review.author_name} ·{' '}
                      <span className="review-card-product">{review.product_name}</span>
                    </p>
                    <p className="review-card-meta">
                      <span className="review-card-stars" aria-hidden="true">
                        {renderStars(review.rating)}
                      </span>{' '}
                      {Number(review.rating).toFixed(1)} · {review.category_name} ·{' '}
                      {formatDateOnlyVN(review.created_at) || '—'}
                    </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => handleToggleApprove(review)}
                      className={`review-status-btn ${
                        isApproved ? 'is-approved' : 'is-pending'
                      }`}
                    >
                      {statusLabel}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteReview(review.id)}
                      aria-label={`Xóa đánh giá của ${review.author_name}`}
                      title="Xóa đánh giá"
                      className="review-status-btn"
                      style={{
                        padding: '6px 10px',
                        borderColor: '#fecaca',
                        color: '#b91c1c',
                        background: '#fef2f2',
                      }}
                    >
                      Xóa
                    </button>
                  </div>
                </div>

                <p className="review-card-content">{review.comment}</p>

                {review.admin_reply && (
                  <p className="review-reply-item">
                    Phản hồi từ Goodminton: {review.admin_reply}
                  </p>
                )}

                <form
                  onSubmit={(event) => handleReplySubmit(event, review.id)}
                  className="review-reply-form"
                >
                  <input
                    type="text"
                    value={replyDrafts[review.id] || ''}
                    onChange={(event) =>
                      setReplyDrafts((prev) => ({
                        ...prev,
                        [review.id]: event.target.value,
                      }))
                    }
                    placeholder={
                      review.admin_reply
                        ? 'Cập nhật phản hồi của Goodminton...'
                        : 'Nhập phản hồi của Goodminton...'
                    }
                    aria-label={`Phản hồi đánh giá của ${review.author_name}`}
                    className="review-reply-input"
                  />
                  <button type="submit" className="review-reply-submit">
                    {review.admin_reply ? 'Cập nhật phản hồi' : 'Gửi phản hồi'}
                  </button>
                </form>
              </article>
            )
          })}
        </div>
      )}

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'fixed',
            right: '24px',
            bottom: '24px',
            background: '#0b5132',
            color: '#ffffff',
            padding: '10px 16px',
            borderRadius: '10px',
            fontSize: '13px',
            fontWeight: 600,
            zIndex: 60,
          }}
        >
          {toastMessage}
        </div>
      )}
    </div>
  )
}
