import { useEffect, useRef, useState } from 'react'
import './CancelOrderDialog.css'

export default function CancelOrderDialog({ code, saving, onClose, onSubmit }) {
  const dialog = useRef(null)
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  async function confirm(event) {
    event.preventDefault()
    if (!reason.trim() || saving) return
    if (await onSubmit(code, reason.trim())) onClose()
    else setError('Chưa hủy được đơn. Hãy kiểm tra lại trạng thái đơn hàng hoặc kết nối mạng.')
  }

  return (
    <dialog className="cancel-order" ref={dialog} aria-labelledby="cancel-title"
      onCancel={(event) => {
        event.preventDefault()
        if (!saving) onClose()
      }}>
      <form onSubmit={confirm}>
        <h2 id="cancel-title">Hủy đơn #{code}?</h2>
        <p>Sau khi hủy, bạn có thể mua lại từ lịch sử đơn hàng.</p>
        <label htmlFor="cancel-reason">Lý do hủy đơn</label>
        <textarea id="cancel-reason" rows={3} required maxLength={500}
          value={reason} disabled={saving} placeholder="Ví dụ: Tôi muốn đổi phân loại sản phẩm"
          onChange={(event) => setReason(event.target.value)} />
        <small>{reason.length}/500</small>
        {error && <p role="alert">{error}</p>}
        <div>
          <button type="button" disabled={saving} onClick={onClose}>Giữ đơn</button>
          <button type="submit" disabled={!reason.trim() || saving}>
            {saving ? 'Đang hủy…' : 'Xác nhận hủy'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
