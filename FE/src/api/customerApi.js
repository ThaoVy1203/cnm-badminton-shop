import api from './axios'

const TIMELINE_META = {
  placed: { icon: 'check_circle', label: 'Đã đặt hàng', pendingSub: 'Chờ ghi nhận' },
  confirmed: { icon: 'inventory_2', label: 'Xác nhận & đóng gói', pendingSub: 'Đang chờ xử lý' },
  shipping: { icon: 'local_shipping', label: 'Đang vận chuyển', pendingSub: 'Chưa bàn giao' },
  delivered: { icon: 'task_alt', label: 'Giao thành công', pendingSub: 'Chờ giao hàng' },
  cancelled: { icon: 'cancel', label: 'Đơn đã hủy', pendingSub: 'Đã hủy' },
}

const PAYMENT_STATUS_LABELS = {
  pending: 'Chưa thanh toán',
  succeeded: 'Đã thanh toán',
  failed: 'Thanh toán thất bại',
  cancelled: 'Đã hủy',
  refunded: 'Đã hoàn tiền',
}

export function formatDateTimeVN(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const year = date.getFullYear()
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${day}/${month}/${year} · ${hours}:${minutes}`
}

export function formatShortDateTimeVN(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${day}/${month} · ${hours}:${minutes}`
}

export function formatDateOnlyVN(dateStr) {
  if (!dateStr) return ''
  const parts = String(dateStr).slice(0, 10).split('-')
  if (parts.length !== 3) return dateStr
  return `${parts[2]}/${parts[1]}/${parts[0]}`
}

export async function getCartApi(couponCode) {
  const { data } = await api.get('/cart', { params: { coupon_code: couponCode } })
  return data.data
}

export async function addCartItemsApi(items) {
  const { data } = await api.post('/cart/items', { items })
  return data.data
}

export async function selectCartItemsApi(ids, couponCode) {
  const { data } = await api.patch('/cart/selection', { item_ids: ids, coupon_code: couponCode || null })
  return data.data
}

export async function updateCartItemApi(id, quantity) {
  const { data } = await api.patch(`/cart/items/${id}`, { quantity })
  return data.data
}

export async function removeCartItemApi(id) {
  const { data } = await api.delete(`/cart/items/${id}`)
  return data.data
}

export async function previewBuyNowApi(params) {
  const { data } = await api.get('/orders/preview', { params })
  return data.data
}

export async function placeOrderApi(payload) {
  const { data } = await api.post('/orders', payload)
  return mapOrderFromApi(data.data)
}

export async function cancelOrderApi(code, reason) {
  const { data } = await api.post(`/orders/${encodeURIComponent(code)}/cancel`, { reason })
  return mapOrderFromApi(data.data)
}

export async function getOrdersApi(params = {}) {
  const { data } = await api.get('/orders', { params })
  return {
    items: (data.data || []).map(mapOrderFromApi),
    counts: data.counts || {},
  }
}

export async function getOrderDetailApi(idOrCode) {
  const { data } = await api.get(`/orders/${encodeURIComponent(idOrCode)}`)
  return mapOrderFromApi(data.data)
}

export async function getAddressesApi() {
  const { data } = await api.get('/addresses')
  return (data.data || []).map((addr) => ({
    id: addr.id,
    recipient: addr.recipient_name,
    phone: addr.phone,
    detail: addr.address_detail,
    isDefault: Boolean(addr.is_default),
  }))
}

export function mapCartItemFromApi(item) {
  return {
    id: item.id,
    selected: item.is_selected,
    key: item.key || `variant-${item.product_variant_id}`,
    productVariantId: item.product_variant_id,
    productId: item.product_id,
    brand: item.brand || '',
    name: item.name,
    shortName: item.name,
    price: Number(item.unit_price ?? 0),
    image: item.image_url || '/images/Products/racket.jpeg',
    variant: item.variant_label || 'Tiêu chuẩn',
    quantity: Number(item.quantity ?? 1),
    stockQuantity: Number(item.stock_quantity ?? 0),
  }
}

export function mapOrderFromApi(order) {
  if (!order) return null

  const paymentMethod = order.payment?.method || 'cod'
  const paymentStatusKey = order.payment?.status || 'pending'
  const paymentMethodShort =
    paymentMethod === 'stripe' ? 'Thẻ quốc tế (Stripe)' : 'COD (Khi nhận hàng)'
  const paymentStatusLabel = PAYMENT_STATUS_LABELS[paymentStatusKey] || paymentStatusKey
  const paymentLabel =
    paymentMethod === 'stripe'
      ? `Thẻ quốc tế (Stripe) · ${paymentStatusLabel}`
      : 'Thanh toán khi nhận hàng (COD)'

  const estimatedLabel = order.estimated_delivery_date
    ? `Dự kiến giao: ${formatDateOnlyVN(order.estimated_delivery_date)}`
    : ''

  const placedFormatted = formatDateTimeVN(order.placed_at)
  const placedAtText = [
    placedFormatted ? `Đặt lúc ${placedFormatted}` : '',
    order.tracking_code ? `Mã vận đơn: ${order.tracking_code}` : estimatedLabel,
  ]
    .filter(Boolean)
    .join(' · ')

  let footerNote = `Giao đến: ${order.recipient_name} · ${order.recipient_phone}`
  if (order.status === 'shipping' && order.tracking_code) {
    footerNote = `Đơn vị vận chuyển: ${order.carrier || 'GHN'} · Mã vận đơn: ${order.tracking_code}`
  } else if (order.status === 'completed' && order.delivered_at) {
    footerNote = `Đã giao thành công ngày ${formatDateOnlyVN(order.delivered_at)}`
  } else if (order.status === 'cancelled' && order.cancel_reason) {
    footerNote = `Lý do hủy: ${order.cancel_reason}`
  }

  return {
    dbId: order.id,
    cancelReason: order.cancel_reason,
    canCancel: order.status === 'pending' && paymentMethod === 'cod' && paymentStatusKey !== 'succeeded',
    id: order.code || `GM-${String(order.id).padStart(4, '0')}`,
    date: placedFormatted,
    placedAtText,
    paymentLabel,
    paymentMethodShort,
    paymentStatus: paymentStatusLabel,
    carrier: order.carrier || 'Giao Hàng Nhanh (GHN)',
    trackingCode: order.tracking_code || '',
    recipient: order.recipient_name,
    phone: order.recipient_phone,
    email: order.recipient_email,
    address: order.shipping_address,
    note: order.customer_note || '',
    status: order.status,
    footerNote,
    total: Number(order.total_amount ?? 0),
    subtotal: Number(order.subtotal ?? 0),
    discountAmount: Number(order.discount_amount ?? 0),
    shippingFee: Number(order.shipping_fee ?? 0),
    shippingLabel:
      Number(order.shipping_fee ?? 0) === 0
        ? 'Miễn phí'
        : `${Number(order.shipping_fee).toLocaleString('vi-VN')}₫`,
    estimatedDelivery: estimatedLabel,
    detailButtonLabel: order.status === 'shipping' ? 'Theo dõi vận đơn' : 'Xem chi tiết',
    timeline: (order.timelines || []).map((step) => {
      const meta = TIMELINE_META[step.step_key] || {
        icon: 'check_circle',
        label: step.step_key,
        pendingSub: '',
      }
      return {
        icon: meta.icon,
        label: meta.label,
        sub: step.occurred_at ? formatShortDateTimeVN(step.occurred_at) : meta.pendingSub,
        done: Boolean(step.is_done),
      }
    }),
    items: (order.items || []).map((item) => ({
      id: item.id,
      productId: item.product_id,
      productVariantId: item.product_variant_id,
      name: item.product_name,
      variant: item.variant_summary || 'Tiêu chuẩn',
      unitPrice: Number(item.unit_price ?? 0),
      price: Number(item.line_total ?? 0),
      quantity: Number(item.quantity ?? 1),
      image: item.product_image || '/images/Products/racket.jpeg',
    })),
  }
}
