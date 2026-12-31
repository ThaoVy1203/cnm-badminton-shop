import './Toast.css'

const ICON_MAP = {
  success: 'check_circle',
  error: 'error',
  warning: 'warning',
  info: 'info',
}

function Toast({ message = '', type = 'success', onClose }) {
  if (!message) return null
  const safeType = ICON_MAP[type] ? type : 'success'

  return (
    <div
      className={`ui-toast ui-toast--${safeType}`}
      role={safeType === 'error' ? 'alert' : 'status'}
      aria-live={safeType === 'error' ? 'assertive' : 'polite'}
    >
      <span className="material-symbols-outlined" aria-hidden="true">
        {ICON_MAP[safeType]}
      </span>
      <span>{message}</span>
      {onClose && (
        <button
          type="button"
          className="ui-toast__close"
          aria-label="Đóng thông báo"
          onClick={onClose}
        >
          <span className="material-symbols-outlined" aria-hidden="true">
            close
          </span>
        </button>
      )}
    </div>
  )
}

export function Alert({ type = 'info', children, className = '' }) {
  if (!children) return null
  const safeType = ICON_MAP[type] ? type : 'info'

  return (
    <div
      className={`ui-alert ui-alert--${safeType} ${className}`.trim()}
      role={safeType === 'error' ? 'alert' : 'status'}
    >
      <span className="material-symbols-outlined" aria-hidden="true">
        {ICON_MAP[safeType]}
      </span>
      <span>{children}</span>
    </div>
  )
}

export default Toast
