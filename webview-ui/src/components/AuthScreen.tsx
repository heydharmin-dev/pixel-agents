import { useState } from 'react'

interface AuthScreenProps {
  onAuth: (token: string) => void
}

const API = window.location.origin

export function AuthScreen({ onAuth }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [hovered, setHovered] = useState<string | null>(null)

  const handleSubmit = async () => {
    setError('')
    setLoading(true)
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register'
      const body = mode === 'login' ? { email, password } : { email, password, name }
      const res = await fetch(API + endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (data.error) {
        setError(data.error)
      } else {
        localStorage.setItem('pixel-agents-token', data.token)
        onAuth(data.token)
      }
    } catch (err) {
      setError('Connection failed')
    }
    setLoading(false)
  }

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '10px 12px', fontSize: '22px',
    color: 'var(--pixel-text)', background: 'var(--pixel-input-bg)',
    border: '2px solid var(--pixel-input-border)', outline: 'none',
    boxSizing: 'border-box', fontFamily: 'inherit',
  }

  return (
    <div style={{
      width: '100%', height: '100%',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--pixel-canvas-bg)',
    }}>
      <div style={{
        width: 380, background: 'var(--pixel-bg)',
        border: '3px solid var(--pixel-border)', boxShadow: 'var(--pixel-shadow)',
      }}>
        {/* Header */}
        <div style={{
          padding: '16px 20px', background: 'var(--pixel-bg-raised)',
          borderBottom: '2px solid var(--pixel-border)', textAlign: 'center',
        }}>
          <div style={{ fontSize: '32px', color: 'var(--pixel-green)', marginBottom: 4 }}>
            Pixel Agents
          </div>
          <div style={{ fontSize: '18px', color: 'var(--pixel-text-dim)' }}>
            AI team in a pixel office
          </div>
        </div>

        {/* Tab toggle */}
        <div style={{ display: 'flex', borderBottom: '2px solid var(--pixel-border)' }}>
          {(['login', 'register'] as const).map((m) => (
            <button
              key={m}
              onClick={() => { setMode(m); setError('') }}
              style={{
                flex: 1, padding: '8px', fontSize: '22px', fontFamily: 'inherit',
                color: mode === m ? 'var(--pixel-text)' : 'var(--pixel-text-muted)',
                background: mode === m ? 'var(--pixel-bg)' : 'var(--pixel-bg-raised)',
                border: 'none', borderBottom: mode === m ? '2px solid var(--pixel-accent)' : '2px solid transparent',
                cursor: 'pointer',
              }}
            >
              {m === 'login' ? 'Login' : 'Register'}
            </button>
          ))}
        </div>

        {/* Form */}
        <div style={{ padding: '16px 20px' }}>
          {mode === 'register' && (
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: '16px', color: 'var(--pixel-text-muted)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '1px' }}>
                Name
              </div>
              <input
                type="text" value={name} onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                style={inputStyle}
                onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
              />
            </div>
          )}
          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: '16px', color: 'var(--pixel-text-muted)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '1px' }}>
              Email
            </div>
            <input
              type="email" value={email} onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              style={inputStyle}
              onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
              autoFocus
            />
          </div>
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: '16px', color: 'var(--pixel-text-muted)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '1px' }}>
              Password
            </div>
            <input
              type="password" value={password} onChange={(e) => setPassword(e.target.value)}
              placeholder="****"
              style={inputStyle}
              onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
            />
          </div>

          {error && (
            <div style={{
              padding: '8px 12px', marginBottom: 12,
              background: 'rgba(170, 51, 51, 0.15)', border: '2px solid var(--pixel-danger-bg)',
              color: 'var(--pixel-reset-text)', fontSize: '18px',
            }}>
              {error}
            </div>
          )}

          <button
            onClick={handleSubmit}
            onMouseEnter={() => setHovered('submit')}
            onMouseLeave={() => setHovered(null)}
            disabled={loading}
            style={{
              width: '100%', padding: '12px', fontSize: '24px', fontFamily: 'inherit',
              color: '#fff',
              background: hovered === 'submit' ? 'var(--pixel-agent-hover-bg)' : 'var(--pixel-agent-bg)',
              border: '3px solid var(--pixel-agent-border)',
              cursor: loading ? 'wait' : 'pointer',
              boxShadow: 'var(--pixel-shadow)',
            }}
          >
            {loading ? '...' : mode === 'login' ? '> Enter Office <' : '> Create Account <'}
          </button>
        </div>
      </div>
    </div>
  )
}
