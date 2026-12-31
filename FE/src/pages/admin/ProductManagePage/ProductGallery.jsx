import { useEffect, useRef, useState } from 'react'
import { deleteProductImage, setPrimaryProductImage, uploadProductImages } from '../../../api/adminApi'
import { resolveAssetUrl } from '../../../api/axios'

function FilePreview({ file }) {
  const image = useRef(null)
  useEffect(() => {
    const url = URL.createObjectURL(file)
    image.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [file])
  return <img ref={image} alt={file.name} />
}

export function ProductImagePicker({ files, onChange, disabled, replacePrimary }) {
  const [error, setError] = useState('')
  const input = useRef(null)

  function chooseFiles(event) {
    const selected = Array.from(event.target.files)
    event.target.value = ''
    if (files.length + selected.length > 10) {
      setError('Mỗi lần lưu tối đa 10 ảnh.')
      return
    }
    const invalid = selected.find((file) =>
      !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 4 * 1024 * 1024,
    )
    if (invalid) {
      setError(`Ảnh “${invalid.name}” không đúng định dạng hoặc vượt quá 4 MB.`)
      return
    }
    setError('')
    onChange([...files, ...selected])
  }

  return (
    <div className="prod-picker">
      <div className="prod-picker__bar">
        <input ref={input} type="file" multiple hidden disabled={disabled}
          accept="image/jpeg,image/png,image/webp" onChange={chooseFiles} />
        <button type="button" className="prod-subpage-btn is-secondary" disabled={disabled}
          onClick={() => input.current.click()}>Chọn ảnh</button>
        <span>JPG, PNG hoặc WEBP · Tối đa 4 MB/ảnh, 10 ảnh/lần</span>
      </div>
      {error && <p role="alert" className="prod-error">{error}</p>}
      {files.length > 0 && (
        <div className="prod-gallery" aria-label="Ảnh chờ tải lên">
          {files.map((file, index) => (
            <div key={index} className="prod-photo">
              <FilePreview file={file} />
              <div className="prod-photo__actions">
                {replacePrimary && (index === 0
                  ? <strong>Ảnh đại diện</strong>
                  : <button type="button" disabled={disabled}
                      onClick={() => onChange([file, ...files.filter((_, i) => i !== index)])}>
                      Đặt làm đại diện
                    </button>)}
                <button type="button" className="prod-remove" disabled={disabled}
                  aria-label={`Bỏ ảnh ${index + 1}`}
                  onClick={() => {
                    setError('')
                    onChange(files.filter((_, i) => i !== index))
                  }}>Bỏ</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function ProductGallery({ product, busy, onSave }) {
  const [files, setFiles] = useState([])
  const images = product.images

  async function upload() {
    if (await onSave(() => uploadProductImages(product.id, files))) setFiles([])
  }

  function remove(image) {
    const note = image.is_primary && images.length > 1
      ? ' Ảnh kế tiếp sẽ trở thành ảnh đại diện.' : ''
    if (window.confirm('Xóa ảnh này khỏi sản phẩm?' + note)) {
      onSave(() => deleteProductImage(product.id, image.id))
    }
  }

  return (
    <section className="prod-card" aria-label="Hình ảnh sản phẩm">
      <div className="prod-card__header">
        <span className="prod-card__icon" aria-hidden="true">
          <span className="material-symbols-outlined">photo_library</span>
        </span>
        <div>
          <h2 className="prod-card__title">Hình ảnh sản phẩm ({images.length})</h2>
          <p className="prod-card__subtitle">Ảnh đại diện xuất hiện đầu tiên trên cửa hàng.</p>
        </div>
      </div>
      {images.length === 0 && <p>Chưa có ảnh riêng. Cửa hàng đang dùng ảnh mặc định.</p>}
      <div className="prod-gallery" aria-label="Ảnh đã lưu">
        {images.map((image, index) => (
          <div className="prod-photo" key={image.id}>
            <img src={resolveAssetUrl(image.image_url)} alt={image.alt_text || product.name} />
            <div className="prod-photo__actions">
              {image.is_primary ? <strong>Ảnh đại diện</strong> : (
                <button type="button" disabled={busy}
                  aria-label={`Đặt ảnh ${index + 1} làm đại diện`}
                  onClick={() => onSave(() => setPrimaryProductImage(product.id, image.id))}>
                  Đặt làm đại diện
                </button>
              )}
              <button type="button" className="prod-remove" disabled={busy}
                aria-label={`Xóa ảnh ${index + 1}`} onClick={() => remove(image)}>Xóa</button>
            </div>
          </div>
        ))}
      </div>
      <ProductImagePicker files={files} onChange={setFiles} disabled={busy}
        replacePrimary={images.length === 0} />
      {files.length > 0 && (
        <div><button type="button" className="prod-subpage-btn is-primary"
          disabled={busy} onClick={upload}>Tải lên {files.length} ảnh</button></div>
      )}
    </section>
  )
}
