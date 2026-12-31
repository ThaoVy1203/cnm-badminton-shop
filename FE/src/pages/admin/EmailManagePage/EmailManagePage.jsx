import { useCallback, useEffect, useState } from 'react'
import {
  getAdminEmailsApi,
  sendAdminEmailCampaignApi,
  toggleAdminEmailTemplateApi,
} from '../../../api/adminApi'
import { formatDateTimeVN } from '../../../api/customerApi'
import './EmailManagePage.css'

export default function EmailManagePage({ onCampaignSent }) {
  const [templates, setTemplates] = useState([])
  const [campaigns, setCampaigns] = useState([])
  const [targetGroups, setTargetGroups] = useState([
    { key: 'all_customers', label: 'Tất cả khách hàng có email', count: 0 },
    { key: 'active_month_customers', label: 'Khách hàng đã mua trong tháng', count: 0 },
  ])
  const [targetGroup, setTargetGroup] = useState('all_customers')
  const [subject, setSubject] = useState(
    '[Goodminton] Ưu đãi căng cước miễn phí & giảm 10% Astrox 77 Pro',
  )
  const [body, setBody] = useState(
    'Chào bạn, tuần này Goodminton tặng voucher miễn phí công căng cước điện tử cho mọi đơn hàng từ 1.000.000₫.',
  )
  const [isLoading, setIsLoading] = useState(true)
  const [isSending, setIsSending] = useState(false)
  const [feedback, setFeedback] = useState('')

  const fetchEmails = useCallback(async () => {
    const data = await getAdminEmailsApi()
    setTemplates(data.templates || [])
    setCampaigns(data.campaigns || [])
    if (Array.isArray(data.target_groups) && data.target_groups.length > 0) {
      setTargetGroups(data.target_groups)
    }
  }, [])

  useEffect(() => {
    let isMounted = true
    getAdminEmailsApi()
      .then((data) => {
        if (!isMounted) return
        setTemplates(data.templates || [])
        setCampaigns(data.campaigns || [])
        if (Array.isArray(data.target_groups) && data.target_groups.length > 0) {
          setTargetGroups(data.target_groups)
        }
      })
      .catch(() => {
        if (!isMounted) return
        setTemplates([])
      })
      .finally(() => {
        if (!isMounted) return
        setIsLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [])

  const handleToggleTemplate = async (template) => {
    try {
      const res = await toggleAdminEmailTemplateApi(template.id, !template.is_enabled)
      await fetchEmails()
      setFeedback(res.message || 'Đã cập nhật mẫu email.')
    } catch (error) {
      setFeedback(error.response?.data?.message || 'Không thể cập nhật trạng thái mẫu email.')
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!subject.trim() || !body.trim() || isSending) return

    setIsSending(true)
    setFeedback('')
    try {
      const res = await sendAdminEmailCampaignApi({
        target_group: targetGroup,
        subject: subject.trim(),
        body: body.trim(),
      })
      await fetchEmails()
      setFeedback(res.message || 'Đã gửi chiến dịch email thành công.')
      onCampaignSent?.()
    } catch (error) {
      const validationErrors = error.response?.data?.errors
      const firstError = validationErrors ? Object.values(validationErrors).flat()[0] : null
      setFeedback(firstError || error.response?.data?.message || 'Không thể gửi chiến dịch email.')
    } finally {
      setIsSending(false)
    }
  }

  return (
    <div className="email-manage-page">
      <section aria-labelledby="email-templates-heading" className="email-card">
        <h2 id="email-templates-heading" className="email-card-title">
          Mẫu email tự động
        </h2>

        {isLoading ? (
          <p className="email-template-desc">Đang tải cấu hình mẫu email...</p>
        ) : (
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
                      template.is_enabled ? 'is-on' : 'is-off'
                    }`}
                  >
                    {template.is_enabled ? 'Đang bật' : 'Đang tắt'}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={template.is_enabled}
                    aria-label={`Bật hoặc tắt ${template.title}`}
                    onClick={() => handleToggleTemplate(template)}
                    className={`email-toggle-switch ${
                      template.is_enabled ? 'is-on' : ''
                    }`}
                  >
                    <span className="email-toggle-thumb" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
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
              {targetGroups.map((group) => (
                <option key={group.key} value={group.key}>
                  {group.label}
                </option>
              ))}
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
              required
              value={body}
              onChange={(event) => setBody(event.target.value)}
              className="email-form-textarea"
            />
          </div>

          {feedback && (
            <p
              role="status"
              style={{ margin: 0, fontSize: '13px', fontWeight: 600, color: '#0b5132' }}
            >
              {feedback}
            </p>
          )}

          <div className="email-form-actions">
            <button type="submit" disabled={isSending} className="email-submit-btn">
              {isSending ? 'Đang gửi chiến dịch...' : 'Gửi chiến dịch ngay'}
            </button>
          </div>
        </form>
      </section>

      <section aria-labelledby="email-history-heading" className="email-card">
        <h2 id="email-history-heading" className="email-card-title">
          Lịch sử chiến dịch đã gửi ({campaigns.length})
        </h2>

        {campaigns.length === 0 ? (
          <p className="email-template-desc">Chưa có chiến dịch email nào được gửi.</p>
        ) : (
          <div className="email-template-list">
            {campaigns.map((campaign) => (
              <div key={campaign.id} className="email-template-item">
                <div className="email-template-info">
                  <p className="email-template-name">{campaign.subject}</p>
                  <p className="email-template-desc">
                    {campaign.target_group_label} · {campaign.recipients_count} người nhận ·{' '}
                    {formatDateTimeVN(campaign.sent_at) || '—'} · Bởi {campaign.sent_by_name}
                  </p>
                </div>
                <span className="email-template-badge is-on">Đã gửi</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
