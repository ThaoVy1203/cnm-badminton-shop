import { useEffect, useRef, useState } from 'react'
import api, { CHAT_KEY, resolveAssetUrl } from '../../api/axios'
import Footer from '../../components/customer/Footer/Footer'
import Header from '../../components/customer/Header/Header'
import './CustomerLayout.css'

const INITIAL_MESSAGES = [
  {
    id: 1,
    sender: 'bot',
    text: 'Chào bạn! Mình có thể giúp bạn chọn vợt, giày và phụ kiện cầu lông. Bạn muốn tìm hiểu gì hôm nay?',
  },
]

function CustomerLayout({
  children,
  activePage = 'home',
  cartCount = 0,
  toastMessage = '',
  searchQuery = '',
  currentUser = null,
  onSearchChange,
  onSearchSubmit,
  onNavigate,
  onNavigateAdmin,
  onLogout,
  isChatOpen: controlledChatOpen,
  onSetChatOpen,
}) {
  const [internalChatOpen, setInternalChatOpen] = useState(false)
  const isChatOpen = controlledChatOpen ?? internalChatOpen
  const setChatOpen = onSetChatOpen ?? setInternalChatOpen
  return (
    <div className="customer-layout">
      <Header
        activePage={activePage}
        cartCount={cartCount}
        searchQuery={searchQuery}
        currentUser={currentUser}
        onSearchChange={onSearchChange}
        onSearchSubmit={onSearchSubmit}
        onNavigate={onNavigate}
        onNavigateAdmin={onNavigateAdmin}
        onLogout={onLogout}
      />

      <main id="top" className="customer-layout__main">
        {children}
      </main>

      <Footer />

      {toastMessage && (
        <div className="toast-notification" role="status" aria-live="polite">
          <span className="material-symbols-outlined" aria-hidden="true">
            check_circle
          </span>
          <span>{toastMessage}</span>
        </div>
      )}

      <ChatWidget key={currentUser?.id ?? "guest"} owner={currentUser?.id ?? "guest"}
        isChatOpen={isChatOpen} setChatOpen={setChatOpen} />
    </div>
  )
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
    const products = msg.products.map((p) => p.name + ' (' + p.price + ' VND)')
    const answer = [msg.text.slice(0, 1500), ...products].join('\n').slice(0, 2500)
    return [{ question: previous.text, answer }]
  }).slice(-MAX_TURNS)
}

function ChatWidget({ owner, isChatOpen, setChatOpen }) {
  const [messages, setMessages] = useState(() => restoreChat(owner))
  const [chatInput, setChatInput] = useState('')
  const [isSending, setIsSending] = useState(false)
  const messagesEndRef = useRef(null)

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
    setMessages(INITIAL_MESSAGES)
    setChatInput('')
    sessionStorage.removeItem(CHAT_KEY)
  }

  useEffect(() => {
    if (isChatOpen && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, isChatOpen, isSending])

  const handleSendMessage = async (event) => {
    event.preventDefault()
    const trimmed = chatInput.trim()
    if (!trimmed || isSending) return
    const id = Date.now()
    setIsSending(true)

    setMessages((prev) => [
      ...prev,
      { id, sender: 'user', text: trimmed },
    ])
    setChatInput('')
    let text
    let products = []
    let failed = false
    try {
      const history = buildHistory(messages)
      const { data } = await api.post('/chat', { message: trimmed, history }, { timeout: 35000 })
      text = data.reply?.trim() || 'Mình chưa nhận được câu trả lời. Bạn thử lại nhé.'
      products = data.products ?? []
    } catch (error) {
      failed = true
      text = error.response?.status === 429
        ? 'Bạn đã gửi nhiều tin nhắn. Vui lòng chờ một phút rồi thử lại.'
        : 'Chưa kết nối được với trợ lý. Bạn vui lòng thử lại sau.'
    } finally {
      setIsSending(false)
    }
    setMessages((prev) => [...prev, { id: 'bot-' + id, sender: 'bot', text, products, failed }])
  }

  return (
    <div className="chatbot-widget">
      {isChatOpen && (
        <section className="chatbot-panel" aria-label="Trợ lý mua sắm Goodminton">
          <header className="chatbot-panel__header">
            <div className="chatbot-panel__identity">
              <span className="material-symbols-outlined" aria-hidden="true">
                smart_toy
              </span>
              <div>
                <h2 className="chatbot-panel__title">Trợ lý Goodminton</h2>
                <div className="chatbot-panel__status">
                  <span className="chatbot-panel__dot" />
                  <span>Sẵn sàng tư vấn 24/7</span>
                </div>
              </div>
            </div>
            <button type="button" className="chatbot-panel__reset" disabled={isSending || messages.length === 1}
              onClick={resetChat} title="Xóa lịch sử và bắt đầu cuộc trò chuyện mới">
              Chat mới
            </button>
            <button
              type="button"
              aria-label="Đóng khung chat"
              className="chatbot-panel__close"
              onClick={() => setChatOpen(false)}
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                close
              </span>
            </button>
          </header>

          <div className="chatbot-panel__messages" role="log" aria-label="Cuộc trò chuyện">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`chatbot-msg chatbot-msg--${msg.sender}`}
              >
                <p>{msg.text}</p>
                {msg.products?.map((product) => (
                  <a key={product.id} className="chatbot-product"
                    href={`#/products/${product.id}`} onClick={() => setChatOpen(false)}>
                    {product.primary_image && <img src={resolveAssetUrl(product.primary_image)} alt="" />}
                    <span>
                      <strong>{product.name}</strong>
                      <b>{product.price.toLocaleString('vi-VN')} ₫</b>
                      <small>Xem chi tiết →</small>
                    </span>
                  </a>
                ))}
              </div>
            ))}
            {isSending && <div className="chatbot-msg chatbot-msg--bot">Đang trả lời…</div>}
            <div ref={messagesEndRef} />
          </div>

          <form className="chatbot-panel__form" onSubmit={handleSendMessage}>
            <input
              type="text"
              placeholder="Nhập câu hỏi về vợt, giày..."
              aria-label="Câu hỏi cho trợ lý"
              maxLength={1000}
              value={chatInput}
              onChange={(event) => setChatInput(event.target.value)}
              className="chatbot-panel__input"
            />
            <button type="submit" disabled={isSending || !chatInput.trim()} aria-label="Gửi tin nhắn" className="chatbot-panel__send">
              <span className="material-symbols-outlined" aria-hidden="true">
                send
              </span>
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        aria-label="Mở trợ lý tư vấn AI"
        className="chatbot-launcher"
        onClick={() => setChatOpen(!isChatOpen)}
      >
        <span className="material-symbols-outlined" aria-hidden="true">
          chat
        </span>
        <span>Tư vấn AI</span>
      </button>
    </div>
  )
}

export default CustomerLayout
