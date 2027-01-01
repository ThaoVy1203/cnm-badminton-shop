import { useRef, useState } from 'react'
import { getAuthToken } from './axios'
import {
  addCartItemsApi, cancelOrderApi, getCartApi, getOrdersApi, mapCartItemFromApi,
  placeOrderApi, removeCartItemApi, selectCartItemsApi, updateCartItemApi,
} from './customerApi'

// Preview the same pricing rules while Laravel confirms the selection.
function previewTotals(items, pricing) {
  const totalQty = items.reduce((sum, item) => sum + item.quantity, 0)
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const shipping = subtotal && subtotal < pricing.free_shipping_threshold ? pricing.shipping_fee : 0
  const coupon = pricing.coupon
  let discount = 0
  if (coupon && subtotal >= coupon.min_order_amount) {
    discount = coupon.discount_type === 'percent'
      ? Math.round(subtotal * coupon.discount_value / 100)
      : Math.min(subtotal, coupon.discount_value)
  }
  return {
    totalQty,
    subtotal,
    shipping,
    discount,
    total: subtotal + shipping - discount,
    freeShippingThreshold: pricing.free_shipping_threshold ?? 1000000,
  }
}

export function useShopping({ cart, setCart, setOrders, showToast, loading, navigate }) {
  const [saving, setSaving] = useState(false)
  const busy = useRef(false)
  const selectionQueue = useRef(null)
  const [pending, setPending] = useState(null)
  const pendingIds = pending && pending.cartId === cart?.id ? pending.ids : null
  const cartItems = (cart?.items || []).map((line) => {
    const item = mapCartItemFromApi(line)
    if (pendingIds) item.selected = pendingIds.has(item.id)
    return item
  })
  const selectedItems = cartItems.filter((item) => item.selected)
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0)
  const promoCode = cart?.promoCode || ''
  const cartSummary = pendingIds && cart?.pricing ? previewTotals(selectedItems, cart.pricing) : {
    totalQty: cart?.summary.total_qty ?? 0,
    subtotal: cart?.summary.subtotal ?? 0,
    shipping: cart?.summary.shipping_fee ?? 0,
    discount: cart?.summary.discount ?? 0,
    total: cart?.summary.total ?? 0,
    freeShippingThreshold: cart?.pricing?.free_shipping_threshold ?? 1000000,
  }

  async function run(action, apply) {
    if (busy.current || selectionQueue.current || loading) {
      showToast('Đang xử lý, vui lòng chờ.')
      return null
    }
    const token = getAuthToken()
    busy.current = true
    setSaving(true)
    try {
      const result = await action()
      if (token !== getAuthToken()) return null
      apply(result)
      return result
    } catch (error) {
      if (token !== getAuthToken()) return null
      const body = error.response?.data
      showToast(error.response?.status === 404 ? 'Sản phẩm hoặc đơn hàng không còn tồn tại.'
        : Object.values(body?.errors || {}).flat()[0] || body?.message || 'Không thể kết nối máy chủ.')
      if (error.response?.status === 409 || body?.errors?.items) {
        const [fresh, history] = await Promise.all([getCartApi(), getOrdersApi()]).catch(() => [])
        if (fresh && token === getAuthToken()) {
          setCart(fresh)
          setOrders(history.items)
        }
      }
      return null
    } finally {
      busy.current = false
      setSaving(false)
    }
  }

  function addProduct(product, quantity = 1, variant = product.defaultVariant) {
    if (!variant?.id) {
      showToast('Vui lòng chọn phân loại sản phẩm còn hàng.')
      return
    }
    return run(() => addCartItemsApi([{ product_variant_id: variant.id, quantity }]), (data) => {
      setCart(data)
      showToast(`Đã thêm ${product.name} vào giỏ`)
    })
  }

  async function handleSelection(ids) {
    if (busy.current || loading || !cart) return
    const token = getAuthToken()
    setPending({ cartId: cart.id, ids: new Set(ids) })

    // Keep at most one write in flight. Only the most recent queued selection matters.
    if (selectionQueue.current?.token === token) {
      selectionQueue.current.next = ids
      return
    }
    const queue = { token, next: ids }
    selectionQueue.current = queue
    try {
      while (queue.next && token === getAuthToken()) {
        const next = queue.next
        queue.next = null
        try {
          const updated = await selectCartItemsApi(next, promoCode)
          if (queue.next || token !== getAuthToken()) continue
          if (promoCode && next.length && !updated.coupon_id) {
            showToast('Mã ưu đãi không còn áp dụng cho các sản phẩm đã chọn.')
          }
          setCart({ ...updated, promoCode: updated.pricing.coupon?.code || '' })
        } catch {
          if (queue.next || token !== getAuthToken()) continue
          const fresh = await getCartApi().catch(() => null)
          if (queue.next || token !== getAuthToken()) continue
          if (fresh) setCart(fresh)
          showToast('Không thể xác nhận lựa chọn. Vui lòng kiểm tra lại giỏ hàng.')
        }
      }
    } finally {
      if (selectionQueue.current === queue) {
        selectionQueue.current = null
        setPending(null)
      }
    }
  }

  async function handleApplyPromo(rawCode) {
    const code = rawCode.trim().toUpperCase()
    const result = await run(() => getCartApi(code), (data) => setCart({ ...data, promoCode: code }))
    if (!result) return { message: 'Chưa thay đổi mã ưu đãi.' }
    return { ok: Boolean(code), message: code ? `Đã áp dụng mã ${code}.` : 'Đã bỏ mã ưu đãi.' }
  }

  function handlePlaceOrder(form, method, direct) {
    return run(() => placeOrderApi({
      recipient_name: form.name.trim(),
      recipient_phone: form.phone.replace(/[ .-]/g, ''),
      recipient_email: form.email.trim(),
      shipping_address: form.address.trim(),
      customer_note: form.note.trim(),
      ...(direct ? { buy_now: direct.item } : { coupon_code: promoCode || null }),
      payment_method: method,
      cart_version: direct?.version ?? cart.version,
    }), (order) => {
      setOrders((prev) => [order, ...prev])
      if (direct) {
        const purchased = order.items[0]
        setCart((prev) => prev && ({
          ...prev,
          items: prev.items.map((line) => line.product_variant_id === purchased.productVariantId
            ? { ...line, stock_quantity: Math.max(0, line.stock_quantity - purchased.quantity) }
            : line),
        }))
        return
      }
      setCart({
        ...cart,
        items: cart.items.filter((item) => !item.is_selected),
        summary: {},
        pricing: { ...cart.pricing, coupon: null },
        promoCode: '',
        version: null,
      })
    })
  }

  function handleCancelOrder(code, reason) {
    return run(() => cancelOrderApi(code, reason), (order) => {
      setOrders((prev) => prev.some((item) => item.id === order.id)
        ? prev.map((item) => item.id === order.id ? order : item) : [order, ...prev])
      showToast(`Đã hủy đơn hàng #${code}`)
    })
  }

  function handleReorder(order) {
    const items = order.items.map((item) => ({
      product_variant_id: item.productVariantId, quantity: item.quantity,
    }))
    if (items.some((item) => !item.product_variant_id)) {
      showToast('Đơn có sản phẩm không còn bán.')
      return
    }
    return run(() => addCartItemsApi(items), (data) => {
      setCart(data)
      navigate('cart')
    })
  }

  return {
    selectionPending: Boolean(pendingIds),
    saving: saving || loading, cartItems, cartSummary, promoCode, addProduct,
    selectedItems, cartCount, handleSelection, handleApplyPromo, handlePlaceOrder, handleCancelOrder, handleReorder,
    handleUpdateCartQty: (item, delta) => run(() => updateCartItemApi(item.id, Math.min(item.stockQuantity, item.quantity + delta)), setCart),
    handleRemoveCartItem: (item) => run(() => removeCartItemApi(item.id), setCart),
  }
}
