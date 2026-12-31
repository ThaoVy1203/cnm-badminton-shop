import { useState } from 'react'
import { createAdminVariantApi, deleteAdminVariantApi, updateAdminVariantApi } from '../../../api/adminApi'

function VariantEditor({ variant, colors, sizes, busy, onSubmit, onCancel }) {
  const [stock, setStock] = useState(String(variant?.stock_quantity ?? 0))
  const initialStock = variant?.stock_quantity ?? 0

  function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const sku = form.get('sku').trim().toUpperCase()
    const fields = {
      color_id: form.get('color') || null,
      size_id: form.get('size') || null,
      is_active: form.get('status') === 'active',
    }
    if (sku) fields.sku = sku
    if (!variant || Number(stock) !== initialStock) {
      fields.stock_quantity = Number(stock)
      if (variant) fields.expected_stock_quantity = initialStock
    }
    onSubmit(fields)
  }

  return (
    <form className="prod-inner-box prod-variant-form" onSubmit={submit}>
      <h3>{variant ? `Sửa biến thể ${variant.sku || '#' + variant.id}` : 'Thêm biến thể'}</h3>
      <div className="prod-form-grid-2">
        <label className="prod-field">
          <span className="prod-field__label">Mã SKU</span>
          <input name="sku" maxLength={50} defaultValue={variant?.sku || ''}
            required={Boolean(variant?.sku)} placeholder="Tự động tạo nếu để trống" />
        </label>
        <label className="prod-field">
          <span className="prod-field__label">Trạng thái biến thể</span>
          <select name="status" defaultValue={variant?.is_active === false ? 'hidden' : 'active'}>
            <option value="active">Đang bán</option>
            <option value="hidden">Tạm ẩn</option>
          </select>
        </label>
        <label className="prod-field">
          <span className="prod-field__label">Màu sắc</span>
          <select name="color" defaultValue={variant?.color?.id ?? ''}>
            <option value="">Mặc định</option>
            {colors.map((color) => <option key={color.id} value={color.id}>{color.name}</option>)}
          </select>
        </label>
        <label className="prod-field">
          <span className="prod-field__label">Kích cỡ / Trọng lượng</span>
          <select name="size" defaultValue={variant?.size?.id ?? ''}>
            <option value="">Tiêu chuẩn</option>
            {sizes.map((size) => (
              <option key={size.id} value={size.id}>{size.value} ({size.group})</option>
            ))}
          </select>
        </label>
      </div>
      <div className="prod-inventory-bar">
        <div className="prod-stock-input">
          <label className="prod-field">
            <span className="prod-field__label">Số lượng tồn kho</span>
            <input type="number" min="0" max="2147483647" required value={stock}
              onChange={(event) => setStock(event.target.value)} />
          </label>
          {[-1, 1, 5].map((delta) => (
            <button type="button" className="prod-subpage-btn is-secondary" key={delta}
              disabled={busy || Number(stock) + delta < 0 || Number(stock) + delta > 2147483647}
              onClick={() => setStock(String(Number(stock) + delta))}>
              {delta > 0 ? '+' : ''}{delta}
            </button>
          ))}
        </div>
        <div className="prod-dialog__actions">
          <button type="button" className="prod-subpage-btn is-secondary"
            disabled={busy} onClick={onCancel}>Hủy</button>
          <button type="submit" className="prod-subpage-btn is-primary" disabled={busy}>
            Lưu biến thể
          </button>
        </div>
      </div>
    </form>
  )
}

export default function ProductInventory({ product, colors, sizes, busy, onSave }) {
  const [editor, setEditor] = useState(null)
  const rows = product.variants

  async function save(fields) {
    const saved = await onSave(() => editor.id
      ? updateAdminVariantApi(editor.id, fields)
      : createAdminVariantApi(product.id, fields))
    if (saved) setEditor(null)
  }

  function remove(row) {
    if (window.confirm(`Xóa biến thể ${row.sku || row.id} khỏi sản phẩm và các giỏ hàng?`)) {
      onSave(() => deleteAdminVariantApi(row.id))
    }
  }

  return (
    <section className="prod-card" aria-label="Danh sách biến thể sản phẩm">
      <div className="prod-card__header prod-inventory-bar">
        <div>
          <h2 className="prod-card__title">Biến thể và tồn kho ({rows.length})</h2>
          <p className="prod-card__subtitle">
            {product.stock} trong kho · {product.availableStock} thuộc biến thể đang bán
          </p>
        </div>
        {!editor && <button className="prod-subpage-btn is-primary" type="button"
          disabled={busy} onClick={() => setEditor({})}>Thêm biến thể</button>}
      </div>
      {editor && (
        <VariantEditor variant={editor.id ? editor : null} colors={colors} sizes={sizes}
          busy={busy} onSubmit={save} onCancel={() => setEditor(null)} />
      )}
      {!rows.length ? <p>Chưa có biến thể. Thêm biến thể để nhập kho sản phẩm.</p> : (
        <div className="prod-table-wrap">
          <table className="prod-table prod-variant-table">
            <thead>
              <tr>
                <th scope="col">SKU</th>
                <th scope="col">Màu sắc</th>
                <th scope="col">Kích cỡ</th>
                <th scope="col" className="prod-table__th--center">Tồn kho</th>
                <th scope="col" className="prod-table__th--center">Trạng thái</th>
                <th scope="col" className="prod-table__th--right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <th scope="row">{row.sku || '—'}</th>
                  <td>{row.color?.name || 'Mặc định'}</td>
                  <td>{row.size?.value || 'Tiêu chuẩn'}</td>
                  <td className="prod-table__stock-cell tabular-nums">{row.stock_quantity}</td>
                  <td className="prod-table__status-cell">
                    <span className={`prod-stock__badge prod-stock__badge--${!row.is_active ? 'warning' : row.stock_quantity ? 'success' : 'danger'}`}>
                      {!row.is_active ? 'Tạm ẩn' : row.stock_quantity ? 'Đang bán' : 'Hết hàng'}
                    </span>
                  </td>
                  <td>
                    <div className="prod-actions">
                      <button type="button" className="prod-action-btn" disabled={busy || !!editor}
                        aria-label={`Sửa biến thể ${row.sku || row.id}`} onClick={() => setEditor(row)}>
                        <span className="material-symbols-outlined" aria-hidden="true">edit</span>
                      </button>
                      <button type="button" className="prod-action-btn prod-action-btn--danger"
                        disabled={busy || !!editor} aria-label={`Xóa biến thể ${row.sku || row.id}`}
                        onClick={() => remove(row)}>
                        <span className="material-symbols-outlined" aria-hidden="true">delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
