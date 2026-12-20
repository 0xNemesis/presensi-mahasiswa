import { memo, useState } from 'react'

const PanelAuth = memo(function PanelAuth({ user, onLogin, onLogout }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await onLogin({ username, password })
    } catch (err) {
      setError(err?.message || 'Gagal login ke backend.')
    } finally {
      setLoading(false)
    }
  }

  if (user) {
    return (
      <section className="auth-bar auth-bar-logged" aria-label="Status autentikasi">
        <p className="auth-status">
          Terautentikasi (JWT): <strong>{user.username}</strong>
        </p>
        <button type="button" className="btn-secondary" onClick={onLogout}>
          Logout
        </button>
      </section>
    )
  }

  return (
    <section className="auth-bar" aria-label="Login autentikasi fitur AI">
      <form className="auth-form" onSubmit={handleSubmit}>
        <input
          type="text"
          aria-label="Username dosen"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />
        <input
          type="password"
          aria-label="Password dosen"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button type="submit" disabled={loading}>
          {loading ? 'Masuk...' : 'Login Dosen'}
        </button>
      </form>
      <p className="auth-hint">
        Login diperlukan (JWT) untuk menggunakan endpoint AI proxy{' '}
        <code>POST /ai/parse-presensi</code>.
      </p>
      {error && (
        <p className="ai-error" role="alert">
          {error}
        </p>
      )}
    </section>
  )
})

export default PanelAuth
