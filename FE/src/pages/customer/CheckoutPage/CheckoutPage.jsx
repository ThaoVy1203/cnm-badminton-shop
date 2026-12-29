import { useRef, useState } from 'react'
import { formatPrice } from '../../../data/products'
import './CheckoutPage.css'

function CheckoutPage({
  cartItems,
  subtotal,
  shipping,
  discount,
  total,
  totalQty,
  currentUser = null,
  addresses = [],
  onPlaceOrder,
  onNavigate,
}) {
  const defaultAddress = addresses.find((addr) => addr.isDefault) || addresses[0] || null
  const [formOverrides, setFormOverrides] = useState({})
  const formData = {
    name: formOverrides.name ?? defaultAddress?.recipient ?? currentUser?.fullName ?? '',
    phone: formOverrides.phone ?? defaultAddress?.phone ?? currentUser?.phone ?? '',
    email: formOverrides.email ?? currentUser?.email ?? '',
    address: formOverrides.address ?? defaultAddress?.detail ?? '',
    note: formOverrides.note ?? '',
  }
  const [paymentMethod, setPaymentMethod] = useState('cod')
  const [orderSubmitted, setOrderSubmitted] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const successRef = useRef(null)

  const handleFieldChange = (field) => (event) => {
    setFormOverrides((prev) => ({ ...prev, [field]: event.target.value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if ((cartItems.length === 0 && !orderSubmitted) || isSubmitting) return

    setSubmitError('')
    setIsSubmitting(true)

    const snapshotItems = [...cartItems]
    const snapshotSubtotal = subtotal
    const snapshotShipping = shipping
    const snapshotDiscount = discount
    const snapshotTotal = total
    const snapshotQty = totalQty

    try {
      const result = await onPlaceOrder?.({
        recipientName: formData.name.trim(),
        recipientPhone: formData.phone.trim(),
        recipientEmail: formData.email.trim(),
        shippingAddress: formData.address.trim(),
        paymentMethod,
        customerNote: formData.note.trim(),
      })

      if (result?.ok === false) {
        setSubmitError(result.message || 'Không thể đặt hàng. Vui lòng thử lại.')
        return
      }

      const createdOrder = result?.order
      setOrderSubmitted({
        code: createdOrder?.id || 'GM-NEW',
        items: createdOrder?.items || snapshotItems,
        subtotal: createdOrder?.subtotal ?? snapshotSubtotal,
        shipping: createdOrder?.shippingFee ?? snapshotShipping,
        discount: createdOrder?.discountAmount ?? snapshotDiscount,
        total: createdOrder?.total ?? snapshotTotal,
        totalQty: snapshotQty,
      })

      requestAnimationFrame(() => {
        successRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const displayItems = orderSubmitted ? orderSubmitted.items : cartItems
  const displaySubtotal = orderSubmitted ? orderSubmitted.subtotal : subtotal
  const displayShipping = orderSubmitted ? orderSubmitted.shipping : shipping
  const displayDiscount = orderSubmitted ? orderSubmitted.discount : discount
  const displayTotal = orderSubmitted ? orderSubmitted.total : total
  const displayQty = orderSubmitted ? orderSubmitted.totalQty : totalQty

  return (
    <section className="checkout-section">
      <div className="container">
        <h1 className="checkout-title">Thanh toán đơn hàng</h1>

        {orderSubmitted && (
          <div ref={successRef} className="checkout-success" role="status">
            <div className="checkout-success__content">
              <span className="material-symbols-outlined" aria-hidden="true">
                check_circle
              </span>
              <div>
                <p className="checkout-success__title">
                  Đặt hàng thành công — Mã đơn #{orderSubmitted.code}
                </p>
                <p className="checkout-success__desc">
                  Goodminton sẽ liên hệ xác nhận và giao hàng đến bạn trong thời gian sớm nhất.
                </p>
              </div>
            </div>
            <a
              href="#/home"
              className="checkout-success__btn"
              onClick={(event) => {
                event.preventDefault()
                onNavigate?.('home')
              }}
            >
              Về trang chủ
            </a>
          </div>
        )}

        <form className="checkout-layout" onSubmit={handleSubmit}>
          {/* Left: Shipping & Payment */}
          <div className="checkout-forms">
            {/* 1. Shipping Info */}
            <div className="checkout-card">
              <h2 className="checkout-card__title">1. Thông tin giao hàng</h2>

              <div className="checkout-grid-2">
                <div className="checkout-field">
                  <label htmlFor="checkout-name" className="checkout-field__label">
                    Họ và tên
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={handleFieldChange('name')}
                    className="checkout-field__input"
                  />
                </div>
                <div className="checkout-field">
                  <label htmlFor="checkout-phone" className="checkout-field__label">
                    Số điện thoại
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={handleFieldChange('phone')}
                    className="checkout-field__input"
                  />
                </div>
              </div>

              <div className="checkout-field">
                <label htmlFor="checkout-email" className="checkout-field__label">
                  Email nhận thông báo đơn hàng
                </label>
                <input
                  id="checkout-email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={handleFieldChange('email')}
                  className="checkout-field__input"
                />
              </div>

              <div className="checkout-field">
                <label htmlFor="checkout-address" className="checkout-field__label">
                  Địa chỉ nhận hàng
                </label>
                <input
                  id="checkout-address"
                  type="text"
                  required
                  value={formData.address}
                  onChange={handleFieldChange('address')}
                  className="checkout-field__input"
                />
              </div>

              <div className="checkout-field">
                <label htmlFor="checkout-note" className="checkout-field__label">
                  Ghi chú giao hàng (tùy chọn)
                </label>
                <textarea
                  id="checkout-note"
                  rows={2}
                  placeholder="Ví dụ: Giao giờ hành chính, gọi trước khi giao..."
                  value={formData.note}
                  onChange={handleFieldChange('note')}
                  className="checkout-field__input checkout-field__textarea"
                />
              </div>
            </div>

            {/* 2. Payment Method */}
            <div className="checkout-card">
              <h2 className="checkout-card__title">2. Phương thức thanh toán</h2>

              <div className="payment-methods">
                <label
                  className={`payment-option ${paymentMethod === 'cod' ? 'payment-option--active' : ''}`}
                >
                  <input
                    type="radio"
                    name="payment-method"
                    value="cod"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                  />
                  <div>
                    <p className="payment-option__title">Thanh toán khi nhận hàng (COD)</p>
                    <p className="payment-option__desc">
                      Kiểm tra hàng và thanh toán trực tiếp cho nhân viên giao hàng.
                    </p>
                  </div>
                </label>

                <label
                  className={`payment-option ${paymentMethod === 'stripe' ? 'payment-option--active' : ''}`}
                >
                  <input
                    type="radio"
                    name="payment-method"
                    value="stripe"
                    checked={paymentMethod === 'stripe'}
                    onChange={() => setPaymentMethod('stripe')}
                  />
                  <div>
                    <p className="payment-option__title">Thẻ quốc tế (Visa / Mastercard)</p>
                    <p className="payment-option__desc">
                      Thanh toán trực tuyến bảo mật qua cổng Stripe.
                    </p>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Right: Order Summary */}
          <aside className="checkout-summary">
            <h2 className="checkout-card__title">
              Đơn hàng của bạn ({displayQty})
            </h2>

            {displayItems.length > 0 ? (
              <div className="checkout-items">
                {displayItems.map((item) => (
                  <div key={item.key} className="checkout-item">
                    <img src={item.image} alt={item.name} className="checkout-item__img" />
                    <div className="checkout-item__info">
                      <p className="checkout-item__name">{item.name}</p>
                      <p className="checkout-item__meta">
                        {item.variant} × {item.quantity}
                      </p>
                    </div>
                    <span className="checkout-item__price tabular-nums">
                      {formatPrice(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="checkout-empty-note">
                Chưa có sản phẩm trong đơn hàng. Hãy chọn sản phẩm trước khi thanh toán.
              </p>
            )}

            <div className="checkout-totals">
              <div className="checkout-totals__row">
                <span>Tạm tính</span>
                <strong className="tabular-nums">{formatPrice(displaySubtotal)}</strong>
              </div>
              <div className="checkout-totals__row">
                <span>Phí vận chuyển</span>
                <strong className="checkout-totals__shipping tabular-nums">
                  {displayShipping === 0 ? 'Miễn phí' : formatPrice(displayShipping)}
                </strong>
              </div>
              {displayDiscount > 0 && (
                <div className="checkout-totals__row">
                  <span>Giảm giá</span>
                  <strong className="checkout-totals__discount tabular-nums">
                    -{formatPrice(displayDiscount)}
                  </strong>
                </div>
              )}
              <div className="checkout-totals__final">
                <span>Tổng thanh toán</span>
                <strong className="tabular-nums">{formatPrice(displayTotal)}</strong>
              </div>
            </div>

            {submitError && (
              <p className="checkout-empty-note" style={{ color: '#c62828', marginBottom: '12px' }} role="alert">
                {submitError}
              </p>
            )}

            <button
              type="submit"
              className="checkout-submit-btn"
              disabled={cartItems.length === 0 || Boolean(orderSubmitted) || isSubmitting}
            >
              {isSubmitting
                ? 'Đang xử lý...'
                : orderSubmitted
                  ? 'Đã đặt hàng'
                  : 'Đặt hàng ngay'}
            </button>

            <a
              href="#/cart"
              className="checkout-back-link"
              onClick={(event) => {
                event.preventDefault()
                onNavigate?.('cart')
              }}
            >
              Quay lại giỏ hàng
            </a>
          </aside>
        </form>
      </div>
    </section>
  )
}

export default CheckoutPage
