import { useState, useEffect, useRef } from 'react'
import { getCharacterSprites } from '../office/sprites/spriteData.js'
import { getCachedSprite } from '../office/sprites/spriteCache.js'
import { Direction } from '../office/types.js'

interface AgentCreatorProps {
  isOpen: boolean
  onClose: () => void
  onCreated: () => void
}

interface CustomAgent {
  id: string
  name: string
  role: string
  palette: number
  hue_shift: number
}

const ROLES = ['Marketing', 'Tech', 'Design', 'Strategy', 'CEO']
const ROLE_COLORS: Record<string, string> = {
  Marketing: '#e87fcf',
  Tech: '#5a8cff',
  Design: '#c78fff',
  Strategy: '#7ce88f',
  CEO: '#ffb347',
}

const SPRITE_LABELS = [
  'Blue Suit',
  'Orange Hat',
  'Orange Afro',
  'White Hair',
  'Blue Outfit',
  'Red Shirt',
]

const API = window.location.origin

/** Preview component that renders a character sprite */
function CharacterPreview({ palette, hueShift, size = 96 }: { palette: number; hueShift: number; size?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    try {
      const sprites = getCharacterSprites(palette, hueShift)
      // Use DOWN-facing walk frame 0 (standing)
      const sprite = sprites.walk[Direction.DOWN][0]
      if (!sprite || sprite.length === 0) {
        ctx.clearRect(0, 0, size, size)
        return
      }
      const scale = Math.floor(size / Math.max(sprite.length, sprite[0].length)) || 1
      const cached = getCachedSprite(sprite, scale)

      canvas.width = size
      canvas.height = size
      ctx.imageSmoothingEnabled = false
      ctx.clearRect(0, 0, size, size)

      const x = (size - cached.width) / 2
      const y = (size - cached.height) / 2
      ctx.drawImage(cached, x, y)
    } catch (err) {
      console.error('Preview error:', err)
    }
  }, [palette, hueShift, size])

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      style={{
        imageRendering: 'pixelated',
        width: size,
        height: size,
      }}
    />
  )
}

export function AgentCreator({ isOpen, onClose, onCreated }: AgentCreatorProps) {
  const [hovered, setHovered] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [role, setRole] = useState('Marketing')
  const [palette, setPalette] = useState(0)
  const [hueShift, setHueShift] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [list, setList] = useState<CustomAgent[]>([])
  const [view, setView] = useState<'list' | 'create'>('list')

  const loadList = () => {
    const token = localStorage.getItem('pixel-agents-token')
    if (!token) return
    fetch(API + '/api/agents', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => setList(d.agents || []))
  }

  useEffect(() => {
    if (isOpen) {
      loadList()
      setView('list')
      setName(''); setRole('Marketing'); setPalette(0); setHueShift(0); setError('')
    }
  }, [isOpen])

  if (!isOpen) return null

  const canSave = name.trim().length > 0 && !saving

  const handleCreate = async () => {
    if (!canSave) return
    setSaving(true)
    setError('')
    const token = localStorage.getItem('pixel-agents-token')
    try {
      const res = await fetch(API + '/api/agents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: name.trim(), role, palette, hueShift }),
      })
      const data = await res.json()
      if (data.error) {
        setError(data.error)
      } else {
        loadList()
        setName(''); setHueShift(0); setPalette(0)
        setView('list')
        onCreated()
      }
    } catch (err) {
      setError('Failed to create agent')
    }
    setSaving(false)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this agent?')) return
    const token = localStorage.getItem('pixel-agents-token')
    await fetch(API + `/api/agents/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    })
    loadList()
    onCreated() // triggers parent to reload agent list
  }

  return (
    <>
      <div onClick={onClose} style={{
        position: 'fixed', inset: 0, background: 'var(--pixel-backdrop)', zIndex: 200,
      }} />

      <div style={{
        position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
        zIndex: 201, width: 440, maxHeight: '85vh', display: 'flex', flexDirection: 'column',
        background: 'var(--pixel-bg)', border: '3px solid var(--pixel-border)',
        boxShadow: 'var(--pixel-shadow)',
      }}>
        {/* Title */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '10px 14px', background: 'var(--pixel-bg-raised)',
          borderBottom: '2px solid var(--pixel-border)', flexShrink: 0,
        }}>
          <span style={{ fontSize: '22px', color: 'var(--pixel-text)' }}>
            {view === 'create' ? 'Create Character' : 'Your Team'}
          </span>
          <button
            onClick={view === 'create' ? () => setView('list') : onClose}
            style={{
              width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'var(--pixel-btn-bg)', border: '2px solid var(--pixel-border)',
              color: 'var(--pixel-text-dim)', fontSize: '16px', cursor: 'pointer', padding: 0, lineHeight: 1,
            }}
          >
            x
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '14px', overflowY: 'auto', flex: 1 }}>
          {view === 'list' ? (
            <>
              <button
                onClick={() => setView('create')}
                onMouseEnter={() => setHovered('new')}
                onMouseLeave={() => setHovered(null)}
                style={{
                  width: '100%', padding: '12px', fontSize: '22px', fontFamily: 'inherit',
                  color: '#fff',
                  background: hovered === 'new' ? 'var(--pixel-agent-hover-bg)' : 'var(--pixel-agent-bg)',
                  border: '3px solid var(--pixel-agent-border)', cursor: 'pointer',
                  marginBottom: 12,
                }}
              >
                + Create New Agent
              </button>

              {list.length === 0 ? (
                <div style={{ fontSize: '16px', color: 'var(--pixel-text-muted)', textAlign: 'center', padding: '16px 0' }}>
                  No custom agents yet. Create one above!
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {list.map((a) => (
                    <div key={a.id} style={{
                      display: 'flex', alignItems: 'center', gap: 10, padding: 8,
                      background: 'var(--pixel-input-bg)', border: '2px solid var(--pixel-input-border)',
                    }}>
                      <div style={{ width: 48, height: 48, flexShrink: 0 }}>
                        <CharacterPreview palette={a.palette} hueShift={a.hue_shift} size={48} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '20px', color: 'var(--pixel-text)' }}>{a.name}</div>
                        <div style={{ fontSize: '14px', color: ROLE_COLORS[a.role] || 'var(--pixel-text-muted)' }}>
                          {a.role}
                        </div>
                      </div>
                      <button
                        onClick={() => handleDelete(a.id)}
                        onMouseEnter={() => setHovered('del-' + a.id)}
                        onMouseLeave={() => setHovered(null)}
                        style={{
                          padding: '4px 10px', fontSize: '14px', fontFamily: 'inherit',
                          color: hovered === 'del-' + a.id ? '#fff' : '#ff7777',
                          background: hovered === 'del-' + a.id ? 'var(--pixel-danger-bg)' : 'rgba(170,51,51,0.1)',
                          border: '2px solid var(--pixel-danger-bg)', cursor: 'pointer',
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              {/* Preview */}
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                padding: 20, marginBottom: 14,
                background: 'var(--pixel-input-bg)', border: '2px solid var(--pixel-input-border)',
              }}>
                <CharacterPreview palette={palette} hueShift={hueShift} size={128} />
              </div>

              {/* Name */}
              <div style={{ marginBottom: 10 }}>
                <Label>Name</Label>
                <input
                  type="text" value={name} onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Alex"
                  style={inputStyle}
                  autoFocus
                />
              </div>

              {/* Role */}
              <div style={{ marginBottom: 10 }}>
                <Label>Role</Label>
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                  {ROLES.map((r) => (
                    <button
                      key={r}
                      onClick={() => setRole(r)}
                      style={{
                        padding: '4px 10px', fontSize: '16px', fontFamily: 'inherit',
                        color: role === r ? '#fff' : ROLE_COLORS[r],
                        background: role === r ? (ROLE_COLORS[r] || '#555') + '33' : 'var(--pixel-btn-bg)',
                        border: '2px solid ' + (role === r ? ROLE_COLORS[r] : 'transparent'),
                        cursor: 'pointer',
                      }}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sprite picker */}
              <div style={{ marginBottom: 10 }}>
                <Label>Outfit</Label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button
                    onClick={() => setPalette((p) => (p - 1 + 6) % 6)}
                    style={arrowBtnStyle}
                  >
                    &lt;
                  </button>
                  <div style={{
                    flex: 1, textAlign: 'center', fontSize: '18px',
                    color: 'var(--pixel-text)', padding: '8px 12px',
                    background: 'var(--pixel-input-bg)', border: '2px solid var(--pixel-input-border)',
                  }}>
                    {SPRITE_LABELS[palette]}
                  </div>
                  <button
                    onClick={() => setPalette((p) => (p + 1) % 6)}
                    style={arrowBtnStyle}
                  >
                    &gt;
                  </button>
                </div>
              </div>

              {/* Hue slider */}
              <div style={{ marginBottom: 14 }}>
                <Label>Color Shift ({hueShift}°)</Label>
                <input
                  type="range" min={-180} max={180} value={hueShift}
                  onChange={(e) => setHueShift(parseInt(e.target.value, 10))}
                  style={{ width: '100%', accentColor: 'var(--pixel-accent)' }}
                />
              </div>

              {error && (
                <div style={{
                  padding: '8px 12px', marginBottom: 10,
                  background: 'rgba(170, 51, 51, 0.15)', border: '2px solid var(--pixel-danger-bg)',
                  color: 'var(--pixel-reset-text)', fontSize: '16px',
                }}>
                  {error}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        {view === 'create' && (
          <div style={{
            padding: '10px 14px', borderTop: '2px solid var(--pixel-border)', flexShrink: 0,
            display: 'flex', gap: 8,
          }}>
            <button
              onClick={() => setView('list')}
              style={{
                padding: '10px 20px', fontSize: '20px', fontFamily: 'inherit',
                color: 'var(--pixel-text)', background: 'var(--pixel-btn-bg)',
                border: '3px solid var(--pixel-border)', cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              onClick={handleCreate}
              disabled={!canSave}
              style={{
                flex: 1, padding: '10px', fontSize: '22px', fontFamily: 'inherit',
                color: canSave ? '#fff' : 'var(--pixel-text-muted)',
                background: canSave ? 'var(--pixel-agent-bg)' : 'var(--pixel-btn-bg)',
                border: '3px solid ' + (canSave ? 'var(--pixel-agent-border)' : 'var(--pixel-border)'),
                cursor: canSave ? 'pointer' : 'default',
              }}
            >
              {saving ? '~ Creating ~' : '> Create Agent <'}
            </button>
          </div>
        )}
      </div>
    </>
  )
}

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '8px 12px', fontSize: '18px',
  color: 'var(--pixel-text)', background: 'var(--pixel-input-bg)',
  border: '2px solid var(--pixel-input-border)', outline: 'none',
  boxSizing: 'border-box', fontFamily: 'inherit',
}

const arrowBtnStyle: React.CSSProperties = {
  width: 36, height: 36, fontSize: '22px', fontFamily: 'inherit',
  color: 'var(--pixel-text)', background: 'var(--pixel-btn-bg)',
  border: '2px solid var(--pixel-border)', cursor: 'pointer',
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      fontSize: '14px', color: 'var(--pixel-text-muted)', marginBottom: 4,
      textTransform: 'uppercase', letterSpacing: '1px',
    }}>
      {children}
    </div>
  )
}
