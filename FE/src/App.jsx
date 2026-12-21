import { useCallback, useEffect, useState } from 'react'
import api from './api/axios'
import './App.css'

function App() {
  const [status, setStatus] = useState('loading')
  const [health, setHealth] = useState(null)
  const [error, setError] = useState('')

  const checkHealth = useCallback(async () => {
    setStatus('loading')
    setError('')
    try {
      const response = await api.get('/health')
      setHealth(response.data)
      setStatus('ok')
    } catch (err) {
      setHealth(err.response?.data || null)
      setError(
        err.response?.data?.message ||
          err.message ||
          'Không thể kết nối đến Backend API',
      )
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    checkHealth()
  }, [checkHealth])

  return (
    <main className="health-page">
      <section className="health-card">
        <p className="health-eyebrow">Badminton Shop • Project Scaffold</p>
        <h1>Kiểm tra kết nối hệ thống</h1>
        <p className="health-subtitle">
          API URL: <code>{api.defaults.baseURL}/health</code>
        </p>

        <div className={`health-badge health-badge--${status}`}>
          {status === 'loading' && 'Đang kiểm tra kết nối...'}
          {status === 'ok' && 'Kết nối FE → BE → PostgreSQL thành công'}
          {status === 'error' && 'Kết nối thất bại'}
        </div>

        {health && (
          <pre className="health-json">{JSON.stringify(health, null, 2)}</pre>
        )}

        {error && <p className="health-error">{error}</p>}

        <button
          type="button"
          className="health-button"
          onClick={checkHealth}
          disabled={status === 'loading'}
        >
          {status === 'loading' ? 'Đang gọi API...' : 'Kiểm tra lại'}
        </button>
      </section>
    </main>
  )
}

export default App
