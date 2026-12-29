import { useState } from 'react'
import { formatPrice } from '../../../data/products'
import './CartPage.css'

function CartPage({
  cartItems,
  subtotal,
  shipping,
  discount,
  total,
  totalQty,
  promoCode,
  onApplyPromo,
  onUpdateQty,
  onRemoveItem,
  onNavigate,
  onViewDetail,
}) {
  const [promoInput, setPromoInput] = useState(promoCode || '')
  const [promoMessage, setPromoMessage] = useState('')
  const [isApplyingPromo, setIsApplyingPromo] = useState(false)

  const handleApplyPromo = async (event) => {
    event.preventDefault()
    if (isApplyingPromo) return
    setIsApplyingPromo(true)
    try {
      const result = await onApplyPromo?.(promoInput)
      if (result?.message) {
        setPromoMessage(result.message)
      }
    } finally {
      setIsApplyingPromo(false)
    }
  }

  return (
    <section className="cart-section">
      <div className="container">
        <div className="cart-head">
          <div className="cart-head__title-group">
            <h1 className="cart-head__title">Giỏ hàng của bạn</h1>
            <span className="cart-head__count tabular-nums">({totalQty} sản phẩm)</span>
          </div>
          <a
            href="#/products"
            className="cart-head__back"
            onClick={(event) => {
              event.preventDefault()
              onNavigate?.('products', null, 'all')
            }}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_back
            </span>
            <span>Tiếp tục mua sắm</span>
          </a>
        </div>

        <div className="cart-layout">
          {/* Left: Cart Items */}
          <div className="cart-items-col">
            {cartItems.length > 0 ? (
              <div className="cart-items-list">
                {cartItems.map((item) => (
                  <article key={item.key} className="cart-item">
                    <a
                      href={`#/products/${item.productId}`}
                      className="cart-item__media"
                      onClick={(event) => {
                        event.preventDefault()
                        onViewDetail?.(item.productId)
                      }}
                    >
                      <img src={item.image} alt={item.name} className="cart-item__img" />
                    </a>

                    <div className="cart-item__info">
                      <span className="cart-item__brand">{item.brand}</span>
                      <a
                        href={`#/products/${item.productId}`}
                        className="cart-item__name"
                        onClick={(event) => {
                          event.preventDefault()
                          onViewDetail?.(item.productId)
                        }}
                      >
                        {item.name}
                      </a>
                      <span className="cart-item__variant">Phân loại: {item.variant}</span>
                    </div>

                    <div className="cart-item__controls">
                      <div className="cart-qty">
                        <button
                          type="button"
                          aria-label="Giảm số lượng"
                          className="cart-qty__btn"
                          onClick={() => onUpdateQty?.(item.key, -1)}
                        >
                          <span className="material-symbols-outlined" aria-hidden="true">
                            remove
                          </span>
                        </button>
                        <span className="cart-qty__value tabular-nums">{item.quantity}</span>
                        <button
                          type="button"
                          aria-label="Tăng số lượng"
                          className="cart-qty__btn"
                          onClick={() => onUpdateQty?.(item.key, 1)}
                        >
                          <span className="material-symbols-outlined" aria-hidden="true">
                            add
                          </span>
                        </button>
                      </div>

                      <div className="cart-item__price-col">
                        <p className="cart-item__subtotal tabular-nums">
                          {formatPrice(item.price * item.quantity)}
                        </p>
                        <p className="cart-item__unit tabular-nums">
                          {formatPrice(item.price)} / sp
                        </p>
                      </div>

                      <button
                        type="button"
                        aria-label="Xóa sản phẩm"
                        className="cart-item__remove"
                        onClick={() => onRemoveItem?.(item.key)}
                      >
                        <span className="material-symbols-outlined" aria-hidden="true">
                          delete
                        </span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="cart-empty">
                <span className="material-symbols-outlined cart-empty__icon" aria-hidden="true">
                  shopping_bag
                </span>
                <p className="cart-empty__title">Giỏ hàng của bạn đang trống</p>
                <a
                  href="#/products"
                  className="cart-empty__btn"
                  onClick={(event) => {
                    event.preventDefault()
                    onNavigate?.('products', null, 'all')
                  }}
                >
                  Khám phá sản phẩm
                </a>
              </div>
            )}
          </div>

          {/* Right: Order Summary */}
          <aside className="cart-summary">
            <h2 className="cart-summary__title">Tóm tắt đơn hàng</h2>

            <form className="cart-promo" onSubmit={handleApplyPromo}>
              <label htmlFor="promo-input" className="cart-promo__label">
                Mã ưu đãi
              </label>
              <div className="cart-promo__row">
                <input
                  id="promo-input"
                  type="text"
                  placeholder="Nhập mã (VD: GOOD10)"
                  value={promoInput}
                  onChange={(event) => setPromoInput(event.target.value)}
                  className="cart-promo__input"
                />
                <button type="submit" className="cart-promo__btn" disabled={isApplyingPromo}>
                  {isApplyingPromo ? 'Đang kiểm tra...' : 'Áp dụng'}
                </button>
              </div>
              {promoMessage && <p className="cart-promo__feedback">{promoMessage}</p>}
            </form>

            <div className="cart-breakdown">
              <div className="cart-breakdown__row">
                <span>Tạm tính</span>
                <strong className="tabular-nums">{formatPrice(subtotal)}</strong>
              </div>
              <div className="cart-breakdown__row">
                <span>Phí vận chuyển</span>
                <strong className="cart-breakdown__shipping tabular-nums">
                  {shipping === 0 ? 'Miễn phí' : formatPrice(shipping)}
                </strong>
              </div>
              {discount > 0 && (
                <div className="cart-breakdown__row">
                  <span>Giảm giá</span>
                  <strong className="cart-breakdown__discount tabular-nums">
                    -{formatPrice(discount)}
                  </strong>
                </div>
              )}
              <div className="cart-breakdown__total">
                <span>Tổng cộng</span>
                <strong className="tabular-nums">{formatPrice(total)}</strong>
              </div>
            </div>

            <a
              href="#/checkout"
              className={`cart-summary__cta ${cartItems.length === 0 ? 'cart-summary__cta--disabled' : ''}`}
              aria-disabled={cartItems.length === 0}
              onClick={(event) => {
                event.preventDefault()
                if (cartItems.length === 0) return
                onNavigate?.('checkout')
              }}
            >
              Tiến hành thanh toán
            </a>

            <p className="cart-summary__note">
              Miễn phí vận chuyển cho đơn hàng từ 1.000.000₫
            </p>
          </aside>
        </div>
      </div>
    </section>
  )
}

export default CartPage
