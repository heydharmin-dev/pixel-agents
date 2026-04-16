import { useState, useEffect } from 'react'

interface SkillParam {
  name: string
  label: string
  placeholder: string
}

export interface Skill {
  id: string
  role: string
  name: string
  description: string
  task_template: string
  parameters_json: string
}

interface SkillPickerProps {
  onSelect: (task: string, role: string, skillName: string) => void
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

export function SkillPicker({ onSelect }: SkillPickerProps) {
  const [skills, setSkills] = useState<Skill[]>([])
  const [activeRole, setActiveRole] = useState('Marketing')
  const [selectedSkill, setSelectedSkill] = useState<Skill | null>(null)
  const [params, setParams] = useState<Record<string, string>>({})
  const [hovered, setHovered] = useState<string | null>(null)

  useEffect(() => {
    const token = localStorage.getItem('pixel-agents-token')
    if (!token) return
    fetch(API + '/api/skills', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d) => setSkills(d.skills || []))
      .catch(() => {})
  }, [])

  const filtered = skills.filter((s) => s.role === activeRole)

  const handleUseSkill = () => {
    if (!selectedSkill) return
    let task = selectedSkill.task_template
    for (const [key, value] of Object.entries(params)) {
      task = task.replace(new RegExp(`\\{${key}\\}`, 'g'), value || `{${key}}`)
    }
    onSelect(task, selectedSkill.role, selectedSkill.name)
  }

  const skillParams: SkillParam[] = selectedSkill
    ? (() => { try { return JSON.parse(selectedSkill.parameters_json) } catch { return [] } })()
    : []

  const allFilled = skillParams.every((p) => (params[p.name] || '').trim().length > 0)

  return (
    <div>
      {/* Role tabs */}
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 10 }}>
        {ROLES.map((role) => (
          <button
            key={role}
            onClick={() => { setActiveRole(role); setSelectedSkill(null); setParams({}) }}
            style={{
              padding: '3px 8px', fontSize: '16px', fontFamily: 'inherit',
              color: activeRole === role ? '#fff' : ROLE_COLORS[role] || 'var(--pixel-text-dim)',
              background: activeRole === role ? (ROLE_COLORS[role] || '#555') + '33' : 'var(--pixel-btn-bg)',
              border: '2px solid ' + (activeRole === role ? ROLE_COLORS[role] || '#555' : 'transparent'),
              cursor: 'pointer',
            }}
          >
            {role}
          </button>
        ))}
      </div>

      {/* Skill list or param form */}
      {!selectedSkill ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {filtered.map((skill) => (
            <button
              key={skill.id}
              onClick={() => { setSelectedSkill(skill); setParams({}) }}
              onMouseEnter={() => setHovered(skill.id)}
              onMouseLeave={() => setHovered(null)}
              style={{
                padding: '8px 10px', textAlign: 'left', fontFamily: 'inherit',
                color: 'var(--pixel-text)',
                background: hovered === skill.id ? 'var(--pixel-btn-hover-bg)' : 'var(--pixel-input-bg)',
                border: '2px solid var(--pixel-input-border)',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontSize: '20px' }}>{skill.name}</div>
              <div style={{ fontSize: '16px', color: 'var(--pixel-text-muted)', marginTop: 2 }}>{skill.description}</div>
            </button>
          ))}
          {filtered.length === 0 && (
            <div style={{ fontSize: '18px', color: 'var(--pixel-text-muted)', padding: '8px 0' }}>
              No skills for {activeRole}
            </div>
          )}
        </div>
      ) : (
        <div>
          {/* Back button + skill name */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <button
              onClick={() => { setSelectedSkill(null); setParams({}) }}
              style={{
                padding: '2px 8px', fontSize: '18px', fontFamily: 'inherit',
                color: 'var(--pixel-text-dim)', background: 'var(--pixel-btn-bg)',
                border: '2px solid var(--pixel-border)', cursor: 'pointer',
              }}
            >
              Back
            </button>
            <span style={{ fontSize: '20px', color: ROLE_COLORS[activeRole] || 'var(--pixel-text)' }}>
              {selectedSkill.name}
            </span>
          </div>

          {/* Param inputs */}
          {skillParams.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {skillParams.map((p) => (
                <div key={p.name}>
                  <div style={{ fontSize: '14px', color: 'var(--pixel-text-muted)', marginBottom: 2, textTransform: 'uppercase', letterSpacing: '1px' }}>
                    {p.label}
                  </div>
                  <input
                    type="text"
                    value={params[p.name] || ''}
                    onChange={(e) => setParams({ ...params, [p.name]: e.target.value })}
                    placeholder={p.placeholder}
                    style={{
                      width: '100%', padding: '8px 10px', fontSize: '18px',
                      color: 'var(--pixel-text)', background: 'var(--pixel-input-bg)',
                      border: '2px solid var(--pixel-input-border)', outline: 'none',
                      boxSizing: 'border-box', fontFamily: 'inherit',
                    }}
                    onFocus={(e) => { e.target.style.borderColor = 'var(--pixel-input-focus)' }}
                    onBlur={(e) => { e.target.style.borderColor = 'var(--pixel-input-border)' }}
                    onKeyDown={(e) => { if (e.key === 'Enter' && allFilled) handleUseSkill() }}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div style={{ fontSize: '18px', color: 'var(--pixel-text-muted)', marginBottom: 8 }}>
              No parameters needed — ready to go
            </div>
          )}

          {/* Use button */}
          <button
            onClick={handleUseSkill}
            onMouseEnter={() => setHovered('use')}
            onMouseLeave={() => setHovered(null)}
            style={{
              width: '100%', marginTop: 10, padding: '8px 12px', fontSize: '20px', fontFamily: 'inherit',
              color: allFilled || skillParams.length === 0 ? '#fff' : 'var(--pixel-text-muted)',
              background: allFilled || skillParams.length === 0
                ? hovered === 'use' ? 'var(--pixel-agent-hover-bg)' : 'var(--pixel-agent-bg)'
                : 'var(--pixel-btn-bg)',
              border: '2px solid ' + (allFilled || skillParams.length === 0 ? 'var(--pixel-agent-border)' : 'var(--pixel-border)'),
              cursor: allFilled || skillParams.length === 0 ? 'pointer' : 'default',
            }}
          >
            Use This Skill
          </button>
        </div>
      )}
    </div>
  )
}
