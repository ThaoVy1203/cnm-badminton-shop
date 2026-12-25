import { useMemo, useState } from 'react'
import './ReviewManagePage.css'

const INITIAL_REVIEWS = [
  {
    id: 'rev-1',
    author: 'Nguyễn Minh Tuấn',
    product: 'Yonex Astrox 77 Pro',
    category: 'Vợt cầu lông',
    stars: 5,
    ratingText: '5.0',
    date: '19/12/2026',
    status: 'Đã duyệt hiển thị',
    content:
      'Vợt đánh rất đầm tay, shop căng cước BG65 Ti 11kg chuẩn xác, giao hàng nhanh trong ngày.',
    replies: [],
  },
  {
    id: 'rev-2',
    author: 'Lê Quốc Bảo',
    product: 'Giày Power Cushion 65Z3',
    category: 'Giày cầu lông',
    stars: 4,
    ratingText: '4.0',
    date: '17/12/2026',
    status: 'Chờ duyệt',
    content:
      'Đế giày bám sân thảm cực tốt, form hơi ôm nên bạn nào chân bè nên tăng nửa size nhé.',
    replies: [],
  },
  {
    id: 'rev-3',
    author: 'Phạm Gia Huy',
    product: 'Yonex Nanoflare 800 Pro',
    category: 'Vợt cầu lông',
    stars: 5,
    ratingText: '5.0',
    date: '15/12/2026',
    status: 'Đã duyệt hiển thị',
    content:
      'Vợt nhẹ, phản tạt cực nhanh trên lưới, đóng gói hộp cứng rất cẩn thận.',
    replies: [],
  },
  {
    id: 'rev-4',
    author: 'Trần Thu Hà',
    product: 'Bao vợt Pro 9 ngăn',
    category: 'Phụ kiện',
    stars: 3,
    ratingText: '3.0',
    date: '14/12/2026',
    status: 'Chờ duyệt',
    content:
      'Bao vợt rộng rãi đựng được nhiều đồ, tuy nhiên dây đeo vai hơi cứng lúc mới dùng.',
    replies: [],
  },
]

const STAR_FILTERS = [
  { key: 'all', label: 'Tất cả sao' },
  { key: '5', label: '5 ★' },
  { key: '4', label: '4 ★' },
  { key: '3', label: '3 ★' },
  { key: '2', label: '2 ★' },
  { key: '1', label: '1 ★' },
]

function renderStars(count) {
  return `${'★'.repeat(count)}${'☆'.repeat(Math.max(0, 5 - count))}`
}

export default function ReviewManagePage() {
  const [reviews, setReviews] = useState(INITIAL_REVIEWS)
  const [starFilter, setStarFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [productFilter, setProductFilter] = useState('all')
  const [replyDrafts, setReplyDrafts] = useState({})

  const filteredReviews = useMemo(() => {
    return reviews.filter((review) => {
      const matchStar =
        starFilter === 'all' || String(review.stars) === starFilter
      const matchCategory =
        categoryFilter === 'all' || review.category === categoryFilter
      const matchProduct =
        productFilter === 'all' || review.product === productFilter
      return matchStar && matchCategory && matchProduct
    })
  }, [reviews, starFilter, categoryFilter, productFilter])

  const handleToggleApprove = (reviewId) => {
    setReviews((prev) =>
      prev.map((item) => {
        if (item.id !== reviewId) return item
        const nextStatus =
          item.status === 'Chờ duyệt' || item.status === 'Đang ẩn'
            ? 'Đã duyệt hiển thị'
            : 'Đang ẩn'
        return { ...item, status: nextStatus }
      })
    )
  }

  const handleReplySubmit = (event, reviewId) => {
    event.preventDefault()
    const draft = (replyDrafts[reviewId] || '').trim()
    if (!draft) return

    setReviews((prev) =>
      prev.map((item) =>
        item.id === reviewId
          ? { ...item, replies: [...item.replies, draft] }
          : item
      )
    )
    setReplyDrafts((prev) => ({ ...prev, [reviewId]: '' }))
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
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            aria-label="Lọc theo danh mục"
            className="review-filter-select"
          >
            <option value="all">Tất cả danh mục</option>
            <option value="Vợt cầu lông">Vợt cầu lông</option>
            <option value="Giày cầu lông">Giày cầu lông</option>
            <option value="Quần áo">Quần áo</option>
            <option value="Phụ kiện">Phụ kiện</option>
          </select>

          <select
            value={productFilter}
            onChange={(event) => setProductFilter(event.target.value)}
            aria-label="Lọc theo sản phẩm"
            className="review-filter-select"
          >
            <option value="all">Tất cả sản phẩm</option>
            <option value="Yonex Astrox 77 Pro">Yonex Astrox 77 Pro</option>
            <option value="Giày Power Cushion 65Z3">Giày Power Cushion 65Z3</option>
            <option value="Yonex Nanoflare 800 Pro">Yonex Nanoflare 800 Pro</option>
            <option value="Bao vợt Pro 9 ngăn">Bao vợt Pro 9 ngăn</option>
          </select>
        </div>
      </section>

      {filteredReviews.length === 0 ? (
        <div className="review-empty-card">
          <p className="review-empty-title">Không có đánh giá phù hợp</p>
          <p className="review-empty-subtitle">
            Thử thay đổi bộ lọc số sao, danh mục hoặc sản phẩm để xem thêm đánh giá.
          </p>
        </div>
      ) : (
        <div className="review-list">
          {filteredReviews.map((review) => {
            const isApproved = review.status === 'Đã duyệt hiển thị'
            return (
              <article key={review.id} className="review-card">
                <div className="review-card-top">
                  <div>
                    <p className="review-card-author">
                      {review.author} ·{' '}
                      <span className="review-card-product">{review.product}</span>
                    </p>
                    <p className="review-card-meta">
                      <span className="review-card-stars" aria-hidden="true">
                        {renderStars(review.stars)}
                      </span>{' '}
                      {review.ratingText} · {review.category} · Đã mua hàng ·{' '}
                      {review.date}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleApprove(review.id)}
                    className={`review-status-btn ${
                      isApproved ? 'is-approved' : 'is-pending'
                    }`}
                  >
                    {review.status}
                  </button>
                </div>

                <p className="review-card-content">{review.content}</p>

                {review.replies.map((reply, index) => (
                  <p key={`${review.id}-reply-${index}`} className="review-reply-item">
                    Phản hồi từ Goodminton: {reply}
                  </p>
                ))}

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
                    placeholder="Nhập phản hồi của Goodminton..."
                    aria-label={`Phản hồi đánh giá của ${review.author}`}
                    className="review-reply-input"
                  />
                  <button type="submit" className="review-reply-submit">
                    Gửi phản hồi
                  </button>
                </form>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
