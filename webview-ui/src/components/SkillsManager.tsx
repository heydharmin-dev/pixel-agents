import { useState, useEffect } from 'react'

interface SkillsManagerProps {
  isOpen: boolean
  onClose: () => void
}

interface SkillParam {
  name: string
  label: string
  placeholder: string
}

interface Skill {
  id: string
  role: string
  name: string
  description: string
  task_template: string
  parameters_json: string
  is_default: number
}

const ROLES = ['Marketing', 'Tech', 'Design', 'Strategy', 'CEO']
const ROLE_COLORS: Record<string, string> = {
  Marketing: '#e87fcf',
  Tech: '#5a8cff',
  Design: '#c78fff',
  Strategy: '#7ce88f',
  CEO: '#ffb347',
}

const API = window.location.origin

export function SkillsManager({ isOpen, onClose }: SkillsManagerProps) {
  const [skills, setSkills] = useState<Skill[]>([])
  const [editing, setEditing] = useState<Partial<Skill> | null>(null)
  const [params, setParams] = useState<SkillParam[]>([])
  const [hovered, setHovered] = useState<string | null>(null)
  const [activeRole, setActiveRole] = useState('Marketing')

  const loadSkills = () => {
    const token = localStorage.getItem('pixel-agents-token')
    if (!token) return
    fetch(API + '/api/skills', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => setSkills(d.skills || []))
  }

  useEffect(() => {
    if (isOpen) loadSkills()
  }, [isOpen])

  if (!isOpen) return null

  const startNew = () => {
    setEditing({ role: activeRole, name: '', description: '', task_template: '' })
    setParams([])
  }

  const startEdit = (s: Skill) => {
    setEditing(s)
    try { setParams(JSON.parse(s.parameters_json)) } catch { setParams([]) }
  }

  const addParam = () => {
    setParams([...params, { name: '', label: '', placeholder: '' }])
  }

  const updateParam = (i: number, key: keyof SkillParam, value: string) => {
    const next = [...params]
    next[i] = { ...next[i], [key]: value }
    setParams(next)
  }

  const removeParam = (i: number) => {
    setParams(params.filter((_, j) => j !== i))
  }

  const handleSave = async () => {
    if (!editing || !editing.name || !editing.task_template) return
    const token = localStorage.getItem('pixel-agents-token')
    if (!token) return

    const body = {
      role: editing.role,
      name: editing.name,
      description: editing.description,
      taskTemplate: editing.task_template,
      parameters: params.filter((p) => p.name.trim()),
    }

    if (editing.id) {
      // Update
      await fetch(API + `/api/skills/${editing.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      })
    } else {
      // Create
      await fetch(API + '/api/skills', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      })
    }

    setEditing(null)
    setParams([])
    loadSkills()
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this skill?')) return
    const token = localStorage.getItem('pixel-agents-token')
    await fetch(API + `/api/skills/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    })
    loadSkills()
  }

  const filteredSkills = skills.filter((s) => s.role === activeRole)

  return (
    <>
      <div
        onClick={onClose}
        style={{ position: 'fixed', inset: 0, background: 'var(--pixel-backdrop)', zIndex: 200 }}
      />
      <div style={{
        position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
        zIndex: 201, width: 560, maxHeight: '85vh', display: 'flex', flexDirection: 'column',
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
            {editing ? (editing.id ? 'Edit Skill' : 'New Skill') : 'Manage Skills'}
          </span>
          <button
            onClick={editing ? () => { setEditing(null); setParams([]) } : onClose}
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
        <div style={{ padding: '12px 14px', overflowY: 'auto', flex: 1 }}>
          {!editing ? (
            <>
              {/* Role tabs + new button */}
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 10 }}>
                {ROLES.map((role) => (
                  <button
                    key={role}
                    onClick={() => setActiveRole(role)}
                    style={{
                      padding: '4px 10px', fontSize: '18px', fontFamily: 'inherit',
                      color: activeRole === role ? '#fff' : ROLE_COLORS[role],
                      background: activeRole === role ? (ROLE_COLORS[role] || '#555') + '33' : 'var(--pixel-btn-bg)',
                      border: '2px solid ' + (activeRole === role ? ROLE_COLORS[role] : 'transparent'),
                      cursor: 'pointer',
                    }}
                  >
                    {role}
                  </button>
                ))}
                <div style={{ flex: 1 }} />
                <button
                  onClick={startNew}
                  style={{
                    padding: '4px 10px', fontSize: '18px', fontFamily: 'inherit',
                    color: '#fff', background: 'var(--pixel-agent-bg)',
                    border: '2px solid var(--pixel-agent-border)', cursor: 'pointer',
                  }}
                >
                  + New Skill
                </button>
              </div>

              {/* Skills list */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {filteredSkills.map((s) => (
                  <div key={s.id} style={{
                    padding: '8px 10px', display: 'flex', alignItems: 'center', gap: 8,
                    background: 'var(--pixel-input-bg)', border: '2px solid var(--pixel-input-border)',
                  }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '20px', color: 'var(--pixel-text)' }}>
                        {s.name}
                        {s.is_default === 1 && (
                          <span style={{ marginLeft: 6, fontSize: '12px', color: 'var(--pixel-text-muted)' }}>
                            DEFAULT
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '14px', color: 'var(--pixel-text-muted)', marginTop: 2 }}>
                        {s.description}
                      </div>
                    </div>
                    <button
                      onClick={() => startEdit(s)}
                      onMouseEnter={() => setHovered('edit-' + s.id)}
                      onMouseLeave={() => setHovered(null)}
                      style={{
                        padding: '4px 10px', fontSize: '16px', fontFamily: 'inherit',
                        color: 'var(--pixel-text)',
                        background: hovered === 'edit-' + s.id ? 'var(--pixel-btn-hover-bg)' : 'var(--pixel-btn-bg)',
                        border: '2px solid var(--pixel-border)', cursor: 'pointer',
                      }}
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(s.id)}
                      onMouseEnter={() => setHovered('del-' + s.id)}
                      onMouseLeave={() => setHovered(null)}
                      style={{
                        padding: '4px 10px', fontSize: '16px', fontFamily: 'inherit',
                        color: hovered === 'del-' + s.id ? '#fff' : '#ff7777',
                        background: hovered === 'del-' + s.id ? 'var(--pixel-danger-bg)' : 'rgba(170,51,51,0.1)',
                        border: '2px solid var(--pixel-danger-bg)', cursor: 'pointer',
                      }}
                    >
                      Delete
                    </button>
                  </div>
                ))}
                {filteredSkills.length === 0 && (
                  <div style={{ fontSize: '16px', color: 'var(--pixel-text-muted)', padding: 8 }}>
                    No skills in {activeRole}. Click + New Skill to add one.
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              {/* Edit form */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {/* Role */}
                <div>
                  <Label>Role</Label>
                  <select
                    value={editing.role}
                    onChange={(e) => setEditing({ ...editing, role: e.target.value })}
                    style={inputStyle}
                  >
                    {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>

                {/* Name */}
                <div>
                  <Label>Name</Label>
                  <input
                    type="text" value={editing.name || ''}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    placeholder="e.g. Draft Press Release"
                    style={inputStyle}
                  />
                </div>

                {/* Description */}
                <div>
                  <Label>Description</Label>
                  <input
                    type="text" value={editing.description || ''}
                    onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                    placeholder="Short description"
                    style={inputStyle}
                  />
                </div>

                {/* Task template */}
                <div>
                  <Label>Task Template (use {'{'}param{'}'} for placeholders)</Label>
                  <textarea
                    value={editing.task_template || ''}
                    onChange={(e) => setEditing({ ...editing, task_template: e.target.value })}
                    placeholder="e.g. Write a press release about {topic} in a {tone} tone"
                    rows={4}
                    style={{ ...inputStyle, resize: 'vertical' }}
                  />
                </div>

                {/* Parameters */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', marginBottom: 4 }}>
                    <Label>Parameters</Label>
                    <div style={{ flex: 1 }} />
                    <button
                      onClick={addParam}
                      style={{
                        padding: '2px 8px', fontSize: '14px', fontFamily: 'inherit',
                        color: 'var(--pixel-text)', background: 'var(--pixel-btn-bg)',
                        border: '2px solid var(--pixel-border)', cursor: 'pointer',
                      }}
                    >
                      + Add Param
                    </button>
                  </div>
                  {params.map((p, i) => (
                    <div key={i} style={{ display: 'flex', gap: 4, marginBottom: 4 }}>
                      <input type="text" value={p.name} onChange={(e) => updateParam(i, 'name', e.target.value)}
                        placeholder="name" style={{ ...inputStyle, fontSize: '16px', padding: '6px 8px', flex: 1 }} />
                      <input type="text" value={p.label} onChange={(e) => updateParam(i, 'label', e.target.value)}
                        placeholder="label" style={{ ...inputStyle, fontSize: '16px', padding: '6px 8px', flex: 1 }} />
                      <input type="text" value={p.placeholder} onChange={(e) => updateParam(i, 'placeholder', e.target.value)}
                        placeholder="placeholder" style={{ ...inputStyle, fontSize: '16px', padding: '6px 8px', flex: 1 }} />
                      <button onClick={() => removeParam(i)}
                        style={{
                          padding: '4px 8px', color: '#ff7777', background: 'rgba(170,51,51,0.1)',
                          border: '2px solid var(--pixel-danger-bg)', cursor: 'pointer', fontFamily: 'inherit',
                        }}>x</button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        {editing && (
          <div style={{
            padding: '10px 14px', borderTop: '2px solid var(--pixel-border)', flexShrink: 0,
            display: 'flex', gap: 8,
          }}>
            <button
              onClick={handleSave}
              disabled={!editing.name || !editing.task_template}
              style={{
                flex: 1, padding: '10px', fontSize: '20px', fontFamily: 'inherit',
                color: '#fff', background: 'var(--pixel-agent-bg)',
                border: '3px solid var(--pixel-agent-border)',
                cursor: editing.name && editing.task_template ? 'pointer' : 'default',
                opacity: editing.name && editing.task_template ? 1 : 0.5,
              }}
            >
              {editing.id ? 'Save Changes' : 'Create Skill'}
            </button>
            <button
              onClick={() => { setEditing(null); setParams([]) }}
              style={{
                padding: '10px 20px', fontSize: '20px', fontFamily: 'inherit',
                color: 'var(--pixel-text)', background: 'var(--pixel-btn-bg)',
                border: '3px solid var(--pixel-border)', cursor: 'pointer',
              }}
            >
              Cancel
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

function Label({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      fontSize: '14px', color: 'var(--pixel-text-muted)', marginBottom: 3,
      textTransform: 'uppercase', letterSpacing: '1px',
    }}>
      {children}
    </div>
  )
}
