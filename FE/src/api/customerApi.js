import api, { resolveAssetUrl } from './axios'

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

export async function addCartItemApi({ productVariantId, quantity = 1 }) {
  const { data } = await api.post('/cart/items', {
    product_variant_id: productVariantId,
    quantity,
  })
  return data
}

export async function clearCartApi() {
  const { data } = await api.delete('/cart')
  return data
}

export async function applyCouponApi({ code, subtotal }) {
  const { data } = await api.post('/coupons/apply', {
    code,
    subtotal,
  })
  return data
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

export async function createOrderApi({
  recipientName,
  recipientPhone,
  recipientEmail,
  shippingAddress,
  paymentMethod,
  couponCode,
  customerNote,
  items,
}) {
  const { data } = await api.post('/orders', {
    recipient_name: recipientName,
    recipient_phone: recipientPhone,
    recipient_email: recipientEmail,
    shipping_address: shippingAddress,
    payment_method: paymentMethod,
    coupon_code: couponCode || undefined,
    customer_note: customerNote || undefined,
    items: items || undefined,
  })
  return {
    message: data.message,
    order: mapOrderFromApi(data.data),
  }
}

function mapAddressFromApi(addr) {
  return {
    id: addr.id,
    recipient: addr.recipient_name,
    phone: addr.phone,
    detail: addr.address_detail,
    isDefault: Boolean(addr.is_default),
  }
}

export async function getAddressesApi() {
  const { data } = await api.get('/addresses')
  return (data.data || []).map(mapAddressFromApi)
}

export async function createAddressApi({ recipientName, phone, addressDetail, isDefault = false }) {
  const { data } = await api.post('/addresses', {
    recipient_name: recipientName,
    phone,
    address_detail: addressDetail,
    is_default: isDefault,
  })
  return {
    message: data.message,
    address: mapAddressFromApi(data.data),
  }
}

export async function updateAddressApi(id, { recipientName, phone, addressDetail, isDefault }) {
  const { data } = await api.put(`/addresses/${encodeURIComponent(id)}`, {
    recipient_name: recipientName,
    phone,
    address_detail: addressDetail,
    is_default: isDefault,
  })
  return {
    message: data.message,
    address: mapAddressFromApi(data.data),
  }
}

export async function deleteAddressApi(id) {
  const { data } = await api.delete(`/addresses/${encodeURIComponent(id)}`)
  return data
}

export async function setDefaultAddressApi(id) {
  const { data } = await api.patch(`/addresses/${encodeURIComponent(id)}/default`)
  return {
    message: data.message,
    address: mapAddressFromApi(data.data),
  }
}

export async function getCustomerNotificationsApi() {
  const { data } = await api.get('/notifications')
  return {
    items: data.data || [],
    unreadCount: Number(data.unread_count ?? 0),
    preferences: data.preferences || { order_status: true, payment_confirm: true },
  }
}

export async function markCustomerNotificationReadApi(id) {
  const { data } = await api.patch(`/notifications/${encodeURIComponent(id)}/read`)
  return {
    item: data.data,
    unreadCount: Number(data.unread_count ?? 0),
  }
}

export async function markAllCustomerNotificationsReadApi() {
  const { data } = await api.patch('/notifications/read-all')
  return {
    unreadCount: Number(data.unread_count ?? 0),
  }
}

export async function updateCustomerNotificationPrefsApi({ orderStatus, paymentConfirm }) {
  const { data } = await api.put('/notifications/preferences', {
    order_status: Boolean(orderStatus),
    payment_confirm: Boolean(paymentConfirm),
  })
  return {
    message: data.message,
    preferences: data.preferences || {
      order_status: Boolean(orderStatus),
      payment_confirm: Boolean(paymentConfirm),
    },
  }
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
    image: resolveAssetUrl(item.image_url) || '/images/Products/racket.jpeg',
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
      image: resolveAssetUrl(item.product_image) || '/images/Products/racket.jpeg',
    })),
  }
}
