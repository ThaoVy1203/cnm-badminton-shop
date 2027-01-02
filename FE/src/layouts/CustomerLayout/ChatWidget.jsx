import { useEffect, useRef, useState } from 'react'
import api, { CHAT_KEY, resolveAssetUrl } from '../../api/axios'
import './ChatWidget.css'

const INITIAL_MESSAGES = [{
  id: 1, sender: 'bot',
  text: 'Chào bạn! Mình là trợ lý AI của Goodminton. Bạn muốn tìm dụng cụ nào cho buổi tập tiếp theo?',
}]

const suggestions = [
  ['compare', 'So sánh hai mẫu vợt', 'So sánh Yonex Astrox 77 Pro và Yonex Nanoflare 800 Pro'],
  ['racket', 'Chọn vợt cho người mới', 'Mình mới chơi cầu lông, nên chọn vợt nào?'],
  ['shoe', 'Tìm giày cầu lông', 'Shop có những mẫu giày cầu lông nào?'],
  ['tag', 'Xem sản phẩm giảm giá', 'Gợi ý giúp mình các sản phẩm đang giảm giá.'],
  ['wallet', 'Tư vấn theo ngân sách', 'Giúp mình chọn dụng cụ theo ngân sách nhé.'],
]

const icons = {
  compare: 'M4 4h6v16H4zM14 4h6v16h-6z',
  attach: 'M20 11 11 20a6 6 0 0 1-8-8l10-10a4 4 0 0 1 6 6L9 18a2 2 0 0 1-3-3l9-9',
  racket: 'M3 21l6-6m-3-1 4 4m-3-1 2-6m-2 6 6-2M11 13c-5-5 5-15 10-10s-5 15-10 10Z',
  shoe: 'M3 7h4q1 5 6 1l3 5 5 2v4H2v-7ZM2 16h19m-7-6-2 2m4 0-2 2',
  tag: 'M3 3h9l10 10-9 9L3 12ZM8 8h.1',
  wallet: 'M20 8V6H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16V9H5m-2-2 13-4 1 3m4 7h-5v3h5',
  arrow: 'M9 5l7 7-7 7',
  close: 'M6 6l12 12M6 18 18 6',
  send: 'M3 3l18 9-18 9 3-9ZM6 12h15',
  new: 'M12 5v14M5 12h14',
  retry: 'M3 11a9 9 0 1 1 2 7M3 5v6h6',
}

function Icon({ name }) {
  return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={icons[name]} />
  </svg>
}

function Avatar() {
  return <svg className="chat-avatar" viewBox="0 0 44 44" aria-hidden="true">
    <circle cx="22" cy="22" r="22" fill="#dcf9bd"/>
    <path d="M16 19 8 9l8 2 6-6 6 6 8-2-8 10" fill="#fff" stroke="#09593c" strokeWidth="1.6" strokeLinejoin="round"/>
    <path d="M16 11l3 7m9-7-3 7" stroke="#09593c" strokeWidth="1.5"/>
    <rect x="8" y="17" width="28" height="19" rx="9" fill="#09593c"/>
    <path d="M16 24v3m12-3v3" stroke="white" strokeWidth="3" strokeLinecap="round"/>
    <path d="M19 29q3 4 6 0" stroke="#bcff88" strokeWidth="1.7" fill="none" strokeLinecap="round"/>
  </svg>
}

const MAX_TURNS = 5

function restoreChat(owner) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(CHAT_KEY))
    if (saved?.owner === owner && Array.isArray(saved.messages)) {
      return [...INITIAL_MESSAGES, ...saved.messages.slice(-MAX_TURNS * 2)]
    }
  } catch {
    // Storage can be unavailable in private browsing.
  }
  return INITIAL_MESSAGES
}

function buildHistory(messages) {
  return messages.flatMap((msg, index) => {
    const previous = messages[index - 1]
    if (msg.sender !== 'bot' || msg.failed || previous?.sender !== 'user') return []
    // Backend dùng tên ở từng dòng để tra lại giá khi khách hỏi mẫu rẻ hơn.
    const products = msg.products.map((p) => p.name + ' (' + p.price + ' VND)')
    const answer = [msg.text.slice(0, 1500), ...products].join('\n').slice(0, 2500)
    return [{ question: previous.text, answer }]
  }).slice(-MAX_TURNS)
}

function Comparison({ products, rows }) {
  const labels = [...new Set(rows.flatMap((row) => Object.keys(row)))]
  return (
    <div className="chat-compare" tabIndex={0}>
      <table>
        <caption>So sánh sản phẩm</caption>
        <thead><tr>{products.map((p) => <th scope="col" key={p.id}>{p.name}</th>)}</tr></thead>
        {labels.map((label) => (
          <tbody key={label}>
            <tr><th scope="rowgroup" colSpan={rows.length}>{label}</th></tr>
            <tr>{rows.map((row, i) => <td key={products[i].id}>{row[label] ?? '—'}</td>)}</tr>
          </tbody>
        ))}
      </table>
    </div>
  )
}

export default function ChatWidget({ owner, isChatOpen, setChatOpen }) {
  const picker = useRef(null)
  const [retryFile, setRetryFile] = useState(null)
  const [file, setFile] = useState(null)
  const [fileError, setFileError] = useState('')
  const [messages, setMessages] = useState(() => restoreChat(owner))
  const [chatInput, setChatInput] = useState('')
  const [isSending, setIsSending] = useState(false)
  const log = useRef(null)
  const input = useRef(null)
  const launcher = useRef(null)

  useEffect(() => {
    if (isSending || messages.length === 1) return
    try {
      const completed = messages.slice(1).slice(-MAX_TURNS * 2)
      sessionStorage.setItem(CHAT_KEY, JSON.stringify({ owner, messages: completed }))
    } catch {
      // Keep the live chat working even without session storage.
    }
  }, [messages, owner, isSending])

  function resetChat() {
    setFile(null)
    setFileError('')
    setRetryFile(null)
    setMessages(INITIAL_MESSAGES)
    setChatInput('')
    sessionStorage.removeItem(CHAT_KEY)
  }

  useEffect(() => {
    const container = log.current
    if (!isChatOpen || !container) return
    const last = container.lastElementChild
    container.scrollTop = messages.length === 1 ? 0 : last.offsetTop - 14
  }, [messages, isChatOpen, isSending])

  useEffect(() => {
    if (!isChatOpen) return
    if (window.matchMedia('(pointer: fine)').matches) input.current?.focus()
    const close = (event) => {
      if (event.key === 'Escape') {
        setChatOpen(false)
        launcher.current?.focus()
      }
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [isChatOpen, setChatOpen])

  function chooseFile(selected) {
    if (!selected) return
    const valid = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(selected.type)
      && selected.size > 0 && selected.size <= 2 * 1024 * 1024
    setFile(valid ? selected : null)
    setFileError(valid ? '' : 'Chọn ảnh JPG, PNG, WebP hoặc PDF tối đa 2 MB.')
  }

  async function sendMessage(value, retry = false, attached = null) {
    const upload = retry ? retryFile : attached
    const trimmed = value.trim() || (upload ? 'Tìm sản phẩm trong tệp này tại cửa hàng.' : '')
    if (!trimmed || isSending) return
    const id = Date.now()
    setIsSending(true)

    setMessages((prev) => [
      ...(retry ? prev.slice(0, -2) : prev),
      { id, time: id, sender: 'user', text: trimmed, filename: upload?.name },
    ])
    if (!retry) {
      setChatInput('')
      setFile(null)
      setFileError('')
    }
    setRetryFile(null)
    let comparison
    let text
    let products = []
    let failed = false
    try {
      const history = buildHistory(messages)
      let body = { message: trimmed, history }
      if (upload) {
        body = new FormData()
        body.append('message', trimmed)
        body.append('attachment', upload)
        history.forEach(({ question, answer }, i) => {
          body.append('history[' + i + '][question]', question)
          body.append('history[' + i + '][answer]', answer)
        })
      }
      const { data } = await api.post('/chat', body, { timeout: 35000 })
      comparison = data.comparison
      text = data.reply?.trim() || 'Mình chưa nhận được câu trả lời. Bạn thử lại nhé.'
      products = data.products ?? []
    } catch (error) {
      setRetryFile(upload)
      failed = true
      text = upload && [413, 422].includes(error.response?.status)
        ? 'Không đọc được tệp. Hãy chọn ảnh JPG, PNG, WebP hoặc PDF tối đa 2 MB.'
        : error.response?.status === 429
        ? 'Bạn đã gửi nhiều tin nhắn. Vui lòng chờ một phút rồi thử lại.'
        : 'Chưa kết nối được với trợ lý. Bạn vui lòng thử lại sau.'
    } finally {
      setIsSending(false)
    }
    setMessages((prev) => [...prev, { id: 'bot-' + id, time: Date.now(), sender: 'bot', text, products, comparison, failed }])
  }


  return (
    <div className="chatbot-widget">
      {isChatOpen && (
        <section className="chatbot-panel" aria-label="Trợ lý mua sắm Goodminton">
          <header>
            <Avatar />
            <div className="chat-identity">
              <h2>Trợ lý Goodminton</h2>
              <span>Hỗ trợ bằng AI</span>
            </div>
            <button className="chat-reset" disabled={isSending || messages.length === 1}
              onClick={resetChat} title="Xóa lịch sử và bắt đầu cuộc trò chuyện mới">
              <Icon name="new" /> Chat mới
            </button>
            <button className="chat-close" aria-label="Đóng khung chat" onClick={() => setChatOpen(false)}>
              <Icon name="close" />
            </button>
          </header>

          <div ref={log} className="chat-log" role="log" aria-label="Cuộc trò chuyện">
            {messages.map((msg, index) => (
              <div className={'chat-row chat-row--' + msg.sender} key={msg.id}>
                {msg.sender === 'bot' && <Avatar />}
                <div className="chat-content">
                  <p>{msg.filename && <strong>📎 {msg.filename}<br /></strong>}{msg.text}</p>
                  {msg.comparison && <Comparison products={msg.products} rows={msg.comparison} />}
                  {msg.products?.map((product) => (
                    <a key={product.id} className="chat-product" href={`#/products/${product.id}`}
                      onClick={() => setChatOpen(false)}>
                      {product.primary_image && <img src={resolveAssetUrl(product.primary_image)} alt="" />}
                      <span>
                        <strong>{product.name}</strong>
                        <b>{product.price.toLocaleString('vi-VN')} ₫</b>
                        <small>Xem chi tiết →</small>
                      </span>
                    </a>
                  ))}
                  {msg.products?.length > 1 && !msg.comparison && (
                    <button className="chat-retry" disabled={isSending || !!file}
                      onClick={() => sendMessage('So sánh ' + msg.products.map((p) => p.name).join(' và '))}>
                      <Icon name="compare" /> So sánh các mẫu này
                    </button>
                  )}
                  {msg.failed && index === messages.length - 1 && (!messages[index - 1].filename || retryFile) && (
                    <button className="chat-retry" onClick={() => sendMessage(messages[index - 1].text, true)}>
                      <Icon name="retry" /> Thử lại
                    </button>
                  )}
                  {msg.time && <time dateTime={new Date(msg.time).toISOString()}>
                    {new Date(msg.time).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                  </time>}
                </div>
              </div>
            ))}
            {messages.length === 1 && !file && (
              <div className="chat-suggestions">
                <h3>Gợi ý cho bạn</h3>
                {suggestions.map(([icon, label, question]) => (
                  <button key={icon} onClick={() => sendMessage(question)}>
                    <Icon name={icon} />{label}<Icon name="arrow" />
                  </button>
                ))}
              </div>
            )}
            {isSending && (
              <div className="chat-row">
                <Avatar />
                <div className="chat-typing" role="status" aria-label="Đang trả lời">
                  <i /><i /><i />
                </div>
              </div>
            )}
          </div>

          <form onSubmit={(event) => { event.preventDefault(); sendMessage(chatInput, false, file) }}>
            <input hidden type="file" ref={picker} accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(event) => { chooseFile(event.target.files?.[0]); event.target.value = '' }} />
            {fileError && <small role="alert">{fileError}</small>}
            {file && <div className="chat-file">
              <Icon name="attach" /><span>{file.name}</span>
              <button type="button" aria-label="Bỏ tệp" onClick={() => setFile(null)}><Icon name="close" /></button>
            </div>}
            <div className="chat-compose">
              <button className="chat-attach" type="button" disabled={isSending} onClick={() => picker.current.click()}
                title="Tìm bằng ảnh hoặc PDF, tối đa 2 MB" aria-label="Đính kèm ảnh hoặc PDF"><Icon name="attach" /></button>
              <input ref={input} placeholder={file ? 'Gửi ngay hoặc mô tả thêm…' : 'Nhập câu hỏi của bạn…'} aria-label="Câu hỏi cho trợ lý"
                maxLength={1000} value={chatInput} onChange={(event) => setChatInput(event.target.value)} />
              <button disabled={isSending || (!chatInput.trim() && !file)} aria-label="Gửi tin nhắn">
                <Icon name="send" />
              </button>
            </div>
            <small>{file ? 'Tệp sẽ được gửi tới Gemini. Tránh gửi thông tin cá nhân.' : 'Tìm bằng ảnh hoặc PDF đến 2 MB · AI có thể nhầm.'}</small>
          </form>
        </section>
      )}
      <button ref={launcher} className="chatbot-launcher" aria-label={isChatOpen ? 'Thu gọn trợ lý' : 'Mở trợ lý tư vấn AI'}
        aria-expanded={isChatOpen} onClick={() => setChatOpen(!isChatOpen)}>
        <Avatar /> Tư vấn AI
      </button>
    </div>
  )
}
