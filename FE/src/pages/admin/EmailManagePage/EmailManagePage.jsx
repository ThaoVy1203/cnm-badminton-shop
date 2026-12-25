import { useState } from 'react'
import './EmailManagePage.css'

const INITIAL_EMAIL_TEMPLATES = [
  {
    id: 'tpl-order-confirm',
    title: 'Xác nhận đơn hàng mới',
    description: 'Gửi ngay sau khi đặt hàng / Stripe',
    enabled: true,
  },
  {
    id: 'tpl-stringing-done',
    title: 'Thông báo hoàn tất căng cước',
    description: 'Gửi kèm mã vận đơn GHN',
    enabled: true,
  },
  {
    id: 'tpl-password-reset',
    title: 'Khôi phục mật khẩu',
    description: 'Mã OTP hiệu lực 15 phút',
    enabled: true,
  },
]

export default function EmailManagePage({ onCampaignSent }) {
  const [templates, setTemplates] = useState(INITIAL_EMAIL_TEMPLATES)
  const [targetGroup, setTargetGroup] = useState(
    'Tất cả khách hàng (1.240 khách hàng)'
  )
  const [subject, setSubject] = useState(
    '[Goodminton] Ưu đãi căng cước miễn phí & giảm 10% Astrox 77 Pro'
  )
  const [body, setBody] = useState(
    'Chào bạn, tuần này Goodminton tặng voucher miễn phí công căng cước điện tử cho mọi đơn hàng từ 1.000.000₫.'
  )

  const handleToggleTemplate = (templateId) => {
    setTemplates((prev) =>
      prev.map((item) =>
        item.id === templateId ? { ...item, enabled: !item.enabled } : item
      )
    )
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!subject.trim()) return
    onCampaignSent?.()
  }

  return (
    <div className="email-manage-page">
      <section aria-labelledby="email-templates-heading" className="email-card">
        <h2 id="email-templates-heading" className="email-card-title">
          Mẫu email tự động
        </h2>

        <div className="email-template-list">
          {templates.map((template) => (
            <div key={template.id} className="email-template-item">
              <div className="email-template-info">
                <p className="email-template-name">{template.title}</p>
                <p className="email-template-desc">{template.description}</p>
              </div>
              <div className="email-template-actions">
                <span
                  className={`email-template-badge ${
                    template.enabled ? 'is-on' : 'is-off'
                  }`}
                >
                  {template.enabled ? 'Đang bật' : 'Đang tắt'}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={template.enabled}
                  aria-label={`Bật hoặc tắt ${template.title}`}
                  onClick={() => handleToggleTemplate(template.id)}
                  className={`email-toggle-switch ${
                    template.enabled ? 'is-on' : ''
                  }`}
                >
                  <span className="email-toggle-thumb" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="email-compose-heading" className="email-card">
        <h2 id="email-compose-heading" className="email-card-title">
          Soạn email thông báo khuyến mãi
        </h2>

        <form onSubmit={handleSubmit} className="email-form">
          <div className="email-form-field">
            <label htmlFor="email-target" className="email-form-label">
              Nhóm người nhận
            </label>
            <select
              id="email-target"
              value={targetGroup}
              onChange={(event) => setTargetGroup(event.target.value)}
              className="email-form-control"
            >
              <option value="Tất cả khách hàng (1.240 khách hàng)">
                Tất cả khách hàng (1.240 khách hàng)
              </option>
              <option value="Khách hàng đã mua hàng trong tháng (318 khách hàng)">
                Khách hàng đã mua hàng trong tháng (318 khách hàng)
              </option>
            </select>
          </div>

          <div className="email-form-field">
            <label htmlFor="email-subject" className="email-form-label">
              Tiêu đề email
            </label>
            <input
              id="email-subject"
              type="text"
              required
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              className="email-form-control"
            />
          </div>

          <div className="email-form-field">
            <label htmlFor="email-body" className="email-form-label">
              Nội dung
            </label>
            <textarea
              id="email-body"
              rows={4}
              value={body}
              onChange={(event) => setBody(event.target.value)}
              className="email-form-textarea"
            />
          </div>

          <div className="email-form-actions">
            <button type="submit" className="email-submit-btn">
              Gửi chiến dịch ngay
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
