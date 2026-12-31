import { useEffect, useRef, useState } from 'react'
import Footer from '../../components/customer/Footer/Footer'
import Header from '../../components/customer/Header/Header'
import './CustomerLayout.css'

const INITIAL_MESSAGES = [
  {
    id: 1,
    sender: 'user',
    text: 'Mình mới chơi cầu lông thì nên mua vợt nào?',
  },
  {
    id: 2,
    sender: 'bot',
    text: 'Bạn có thể tham khảo các dòng vợt dành cho người mới chơi (4U, dẻo vừa). Mình có thể gợi ý một số sản phẩm phù hợp với nhu cầu của bạn.',
  },
]

function CustomerLayout({
  children,
  activePage = 'home',
  cartCount = 0,
  toastMessage = '',
  searchQuery = '',
  currentUser = null,
  storeSettings = null,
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
  const [messages, setMessages] = useState(INITIAL_MESSAGES)
  const [chatInput, setChatInput] = useState('')
  const messagesEndRef = useRef(null)

  useEffect(() => {
    if (isChatOpen && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, isChatOpen])

  const handleSendMessage = (event) => {
    event.preventDefault()
    const trimmed = chatInput.trim()
    if (!trimmed) return

    setMessages((prev) => [
      ...prev,
      { id: Date.now(), sender: 'user', text: trimmed },
    ])
    setChatInput('')
  }

  return (
    <div className="customer-layout">
      <Header
        activePage={activePage}
        cartCount={cartCount}
        searchQuery={searchQuery}
        currentUser={currentUser}
        storeSettings={storeSettings}
        onSearchChange={onSearchChange}
        onSearchSubmit={onSearchSubmit}
        onNavigate={onNavigate}
        onNavigateAdmin={onNavigateAdmin}
        onLogout={onLogout}
      />

      <main id="top" className="customer-layout__main">
        {children}
      </main>

      <Footer storeSettings={storeSettings} />

      {toastMessage && (
        <div className="toast-notification" role="status" aria-live="polite">
          <span className="material-symbols-outlined" aria-hidden="true">
            check_circle
          </span>
          <span>{toastMessage}</span>
        </div>
      )}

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

            <div className="chatbot-panel__messages">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`chatbot-msg chatbot-msg--${msg.sender}`}
                >
                  <p>{msg.text}</p>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            <form className="chatbot-panel__form" onSubmit={handleSendMessage}>
              <input
                type="text"
                placeholder="Nhập câu hỏi về vợt, giày, đơn hàng..."
                value={chatInput}
                onChange={(event) => setChatInput(event.target.value)}
                className="chatbot-panel__input"
              />
              <button type="submit" aria-label="Gửi tin nhắn" className="chatbot-panel__send">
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
    </div>
  )
}

export default CustomerLayout
