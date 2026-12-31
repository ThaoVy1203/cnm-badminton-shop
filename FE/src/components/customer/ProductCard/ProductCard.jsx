import { formatPrice } from '../../../data/products'
import './ProductCard.css'

function ProductCard({ product, onAddToCart, onViewDetail }) {
  return (
    <article className="product-card">
      <div>
        <div className="product-card__media">
          <img src={product.image} alt={product.alt} className="product-card__img" />
          {product.badge && (
            <span
              className={`product-card__badge product-card__badge--${product.badge.variant} tabular-nums`}
            >
              {product.badge.text}
            </span>
          )}
        </div>

        <div className="product-card__info">
          <span className="product-card__brand">{product.brand}</span>
          <h3 className="product-card__title">{product.name}</h3>

          <div className="product-card__rating">
            <span className="material-symbols-outlined is-filled" aria-hidden="true">
              star
            </span>
            <span className="product-card__score tabular-nums">{product.rating}</span>
            <span className="product-card__count tabular-nums">
              ({product.reviewCount} đánh giá)
            </span>
          </div>

          <div className="product-card__prices">
            <span className="product-card__price tabular-nums">
              {formatPrice(product.price)}
            </span>
            {product.originalPrice && (
              <span className="product-card__old-price tabular-nums">
                {formatPrice(product.originalPrice)}
              </span>
            )}
          </div>
        </div>
      </div>

      <footer className="product-card__actions">
        <button
          type="button"
          disabled={product.inStock === false}
          onClick={() => onAddToCart?.(product)}
          className="product-card__btn product-card__btn--primary"
        >
          {product.inStock === false ? 'Hết hàng' : 'Thêm vào giỏ'}
        </button>
        <a
          href={`#/products/${product.id}`}
          className="product-card__btn product-card__btn--secondary"
          onClick={(event) => {
            if (!onViewDetail) return
            event.preventDefault()
            onViewDetail(product.id)
          }}
        >
          Xem chi tiết
        </a>
      </footer>
    </article>
  )
}

export default ProductCard
