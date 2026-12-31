import { useState } from 'react'
import { formatPrice } from '../../../data/products'
import './CartPage.css'

function CartPage({
  saving,
  selectionPending,
  cartItems,
  selectedItems,
  cartCount,
  onSelection,
  subtotal,
  shipping,
  freeShippingThreshold = 1000000,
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
  const updating = saving || selectionPending
  const allSelected = selectedItems.length === cartItems.length
  const partiallySelected = selectedItems.length > 0 && !allSelected
  const cannotCheckout = saving || !selectedItems.length || selectedItems.some((item) => item.quantity > item.stockQuantity)
  const [promoInput, setPromoInput] = useState(promoCode || '')
  const [promoMessage, setPromoMessage] = useState('')

  function selectItems(items) {
    setPromoMessage('')
    onSelection(items.map((item) => item.id))
  }

  const handleApplyPromo = async (event) => {
    event.preventDefault()
    if (updating) return
    const result = await onApplyPromo?.(promoInput)
    if (result?.message) {
      setPromoMessage(result.ok ? '' : result.message)
    }
  }

  return (
    <section className="cart-section">
      <div className="container">
        <div className="cart-head">
          <div className="cart-head__title-group">
            <h1 className="cart-head__title">Giỏ hàng của bạn</h1>
            <span className="cart-head__count tabular-nums">({cartCount} sản phẩm)</span>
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
                <div className="cart-selection">
                  <label>
                    <input
                      className="cart-check"
                      type="checkbox"
                      checked={allSelected}
                      ref={(el) => { if (el) el.indeterminate = partiallySelected }}
                      disabled={saving}
                      onChange={(event) => selectItems(event.target.checked ? cartItems : [])}
                    />
                    Chọn tất cả
                  </label>
                  <span aria-live="polite">Đã chọn {totalQty}/{cartCount} sản phẩm</span>
                </div>
                {cartItems.map((item) => (
                  <article key={item.key} className="cart-item">
                    <input
                      type="checkbox"
                      className="cart-check"
                      checked={item.selected}
                      disabled={saving}
                      aria-label={`Chọn ${item.name} · ${item.variant}`}
                      onChange={(event) => selectItems(event.target.checked
                        ? [...selectedItems, item]
                        : selectedItems.filter((line) => line.id !== item.id))}
                    />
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
                      {item.quantity > item.stockQuantity && (
                        <span role="alert">Chỉ còn {item.stockQuantity} sản phẩm. Hãy giảm số lượng hoặc xóa.</span>
                      )}
                    </div>

                    <div className="cart-item__controls">
                      <div className="cart-qty">
                        <button
                          type="button"
                          aria-label="Giảm số lượng"
                          className="cart-qty__btn"
                          disabled={updating || item.quantity <= 1 || !item.stockQuantity}
                          onClick={() => onUpdateQty?.(item, -1)}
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
                          disabled={updating || item.quantity >= item.stockQuantity}
                          onClick={() => onUpdateQty?.(item, 1)}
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
                        disabled={updating}
                        onClick={() => onRemoveItem?.(item)}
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
                <button disabled={updating || !totalQty} type="submit" className="cart-promo__btn">
                  Áp dụng
                </button>
              </div>
              {promoCode && <p>Mã đang áp dụng {promoCode}. Khi sửa giỏ, hãy áp dụng lại mã.</p>}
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
                  {!totalQty ? '—' : shipping === 0 ? 'Miễn phí' : formatPrice(shipping)}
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

            <button
              type="button"
              className={`cart-summary__cta ${cannotCheckout ? 'cart-summary__cta--disabled' : ''}`}
              disabled={cannotCheckout}
              onClick={() => onNavigate?.('checkout')}
            >
              Tiến hành thanh toán ({totalQty})
            </button>

            <p className="cart-summary__note">
              {!totalQty
                ? 'Chọn sản phẩm để thanh toán.'
                : freeShippingThreshold <= 0
                  ? 'Miễn phí vận chuyển cho mọi đơn hàng.'
                  : `Miễn phí vận chuyển cho đơn hàng từ ${formatPrice(freeShippingThreshold)}`}
            </p>
          </aside>
        </div>
      </div>
    </section>
  )
}

export default CartPage
