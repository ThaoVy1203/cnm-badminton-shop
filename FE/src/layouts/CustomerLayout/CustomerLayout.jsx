import { useState } from 'react'
import ChatWidget from './ChatWidget'
import Footer from '../../components/customer/Footer/Footer'
import Header from '../../components/customer/Header/Header'
import './CustomerLayout.css'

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

export default CustomerLayout
