import { useState, useEffect, useRef } from 'react'
import { vscode } from '../vscodeApi.js'
import { SkillPicker } from './SkillPicker.js'

export interface ProjectDirectory {
  path: string
  name: string
}

interface TaskDispatchModalProps {
  isOpen: boolean
  onClose: () => void
  directories: ProjectDirectory[]
  spawnStatus: { pending: boolean; error?: string }
  onSpawnStatusReset: () => void
  onSpawnPending: () => void
  agentCount: number
}

export function TaskDispatchModal({
  isOpen,
  onClose,
  directories,
  spawnStatus,
  onSpawnStatusReset,
  onSpawnPending,
  agentCount,
}: TaskDispatchModalProps) {
  const [hovered, setHovered] = useState<string | null>(null)
  const [mode, setMode] = useState<'skill' | 'free'>('skill')
  const [name, setName] = useState('')
  const [task, setTask] = useState('')
  const [role, setRole] = useState('')
  const [selectedDir, setSelectedDir] = useState('')
  const [customDir, setCustomDir] = useState('')
  const [useCustomDir, setUseCustomDir] = useState(false)
  const [spawnedThisSession, setSpawnedThisSession] = useState(0)
  const didSubmitRef = useRef(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (isOpen) {
      vscode.postMessage({ type: 'listDirectories' })
      onSpawnStatusReset()
      didSubmitRef.current = false
      setSpawnedThisSession(0)
    }
  }, [isOpen])

  useEffect(() => {
    if (directories.length > 0 && !selectedDir) {
      setSelectedDir(directories[0].path)
    }
  }, [directories])

  useEffect(() => {
    if (didSubmitRef.current && !spawnStatus.pending && !spawnStatus.error) {
      setSpawnedThisSession((n) => n + 1)
      setTask('')
      setName('')
      setRole('')
      didSubmitRef.current = false
      setMode('skill')
    }
  }, [spawnStatus])

  if (!isOpen) return null

  const workingDir = useCustomDir ? customDir : selectedDir
  const canSpawn = task.trim().length > 0 && workingDir.trim().length > 0 && !spawnStatus.pending

  const handleSpawn = () => {
    if (!canSpawn) return
    didSubmitRef.current = true
    onSpawnPending()
    vscode.postMessage({
      type: 'spawnAgent',
      task: task.trim(),
      workingDir: workingDir.trim(),
      name: name.trim() || undefined,
      role: role || undefined,
    })
  }

  const handleSkillSelect = (generatedTask: string, skillRole: string, skillName: string) => {
    setTask(generatedTask)
    setRole(skillRole)
    setName(skillName)
    setMode('free') // Switch to free text so user can review/edit before spawning
    setTimeout(() => textareaRef.current?.focus(), 50)
  }

  const handleClose = () => {
    setTask('')
    setName('')
    setRole('')
    setCustomDir('')
    setUseCustomDir(false)
    didSubmitRef.current = false
    onClose()
  }

  return (
    <>
      <div
        onClick={handleClose}
        style={{ position: 'fixed', inset: 0, background: 'var(--pixel-backdrop)', zIndex: 200 }}
      />

      <div style={{
        position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
        zIndex: 201, width: 480, maxHeight: '85vh', display: 'flex', flexDirection: 'column',
        background: 'var(--pixel-bg)', border: '3px solid var(--pixel-border)', boxShadow: 'var(--pixel-shadow)',
      }}>
        {/* Title bar */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '10px 14px', background: 'var(--pixel-bg-raised)',
          borderBottom: '2px solid var(--pixel-border)', flexShrink: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: '20px', color: 'var(--pixel-green)' }}>+</span>
            <span style={{ fontSize: '22px', color: 'var(--pixel-text)' }}>Spawn Agent</span>
            {agentCount > 0 && (
              <span style={{
                fontSize: '16px', color: 'var(--pixel-green)',
                background: 'rgba(90, 200, 140, 0.15)', padding: '1px 6px',
                border: '1px solid var(--pixel-green)',
              }}>
                {agentCount} running
              </span>
            )}
          </div>
          <button
            onClick={handleClose}
            onMouseEnter={() => setHovered('close')}
            onMouseLeave={() => setHovered(null)}
            style={{
              width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: hovered === 'close' ? 'var(--pixel-close-hover)' : 'var(--pixel-btn-bg)',
              border: '2px solid ' + (hovered === 'close' ? 'var(--pixel-close-hover)' : 'var(--pixel-border)'),
              color: hovered === 'close' ? '#fff' : 'var(--pixel-text-dim)',
              fontSize: '16px', cursor: 'pointer', lineHeight: 1, padding: 0,
            }}
          >
            x
          </button>
        </div>

        {/* Mode tabs */}
        <div style={{ display: 'flex', borderBottom: '2px solid var(--pixel-border)', flexShrink: 0 }}>
          {([['skill', 'Skills'], ['free', 'Free Text']] as const).map(([m, label]) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              style={{
                flex: 1, padding: '6px', fontSize: '20px', fontFamily: 'inherit',
                color: mode === m ? 'var(--pixel-text)' : 'var(--pixel-text-muted)',
                background: mode === m ? 'var(--pixel-bg)' : 'var(--pixel-bg-raised)',
                border: 'none', borderBottom: mode === m ? '2px solid var(--pixel-accent)' : '2px solid transparent',
                cursor: 'pointer',
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Success banner */}
        {spawnedThisSession > 0 && (
          <div style={{
            padding: '6px 14px', background: 'rgba(90, 200, 140, 0.1)',
            borderBottom: '1px solid var(--pixel-border)', flexShrink: 0,
            fontSize: '18px', color: 'var(--pixel-green)',
          }}>
            {spawnedThisSession} agent{spawnedThisSession > 1 ? 's' : ''} spawned
          </div>
        )}

        {/* Scrollable body */}
        <div style={{ padding: '12px 14px 8px', overflowY: 'auto', flex: 1 }}>
          {mode === 'skill' ? (
            <SkillPicker onSelect={handleSkillSelect} />
          ) : (
            <>
              {/* Name */}
              <div style={{ marginBottom: 10 }}>
                <div style={{ fontSize: '16px', color: 'var(--pixel-text-muted)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '1px' }}>
                  Agent Name
                </div>
                <input
                  type="text" value={name} onChange={(e) => setName(e.target.value)}
                  placeholder="Optional"
                  style={{
                    width: '100%', padding: '8px 12px', fontSize: '20px',
                    color: 'var(--pixel-text)', background: 'var(--pixel-input-bg)',
                    border: '2px solid var(--pixel-input-border)', outline: 'none',
                    boxSizing: 'border-box', fontFamily: 'inherit',
                  }}
                />
              </div>

              {/* Task */}
              <div style={{ marginBottom: 10 }}>
                <div style={{ fontSize: '16px', color: 'var(--pixel-text-muted)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '1px' }}>
                  Task {role && <span style={{ color: 'var(--pixel-accent)' }}>({role})</span>}
                </div>
                <textarea
                  ref={textareaRef}
                  value={task} onChange={(e) => setTask(e.target.value)}
                  placeholder="What should they work on?"
                  rows={3}
                  style={{
                    width: '100%', padding: '8px 12px', fontSize: '20px',
                    color: 'var(--pixel-text)', background: 'var(--pixel-input-bg)',
                    border: '2px solid ' + (task ? 'var(--pixel-green)' : 'var(--pixel-input-border)'),
                    outline: 'none', resize: 'vertical', fontFamily: 'inherit', boxSizing: 'border-box',
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSpawn()
                  }}
                  autoFocus
                />
              </div>

              {/* Directory */}
              <div style={{ marginBottom: 10 }}>
                <div style={{ fontSize: '16px', color: 'var(--pixel-text-muted)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '1px' }}>
                  Directory
                </div>
                {!useCustomDir ? (
                  <div>
                    <select
                      value={selectedDir} onChange={(e) => setSelectedDir(e.target.value)}
                      style={{
                        width: '100%', padding: '8px 12px', fontSize: '18px',
                        color: 'var(--pixel-text)', background: 'var(--pixel-input-bg)',
                        border: '2px solid var(--pixel-input-border)', outline: 'none',
                        boxSizing: 'border-box', cursor: 'pointer', appearance: 'none', fontFamily: 'inherit',
                      }}
                    >
                      {directories.length === 0 && <option value="">Loading...</option>}
                      {directories.map((d) => (
                        <option key={d.path} value={d.path}>{d.name}  ~  {d.path}</option>
                      ))}
                    </select>
                    <button onClick={() => setUseCustomDir(true)} style={{
                      display: 'block', background: 'none', border: 'none', padding: '4px 0',
                      fontSize: '14px', fontFamily: 'inherit', cursor: 'pointer',
                      color: 'var(--pixel-text-muted)',
                    }}>custom path...</button>
                  </div>
                ) : (
                  <div>
                    <input type="text" value={customDir} onChange={(e) => setCustomDir(e.target.value)}
                      placeholder="/path/to/project"
                      style={{
                        width: '100%', padding: '8px 12px', fontSize: '18px',
                        color: 'var(--pixel-text)', background: 'var(--pixel-input-bg)',
                        border: '2px solid var(--pixel-input-border)', outline: 'none',
                        boxSizing: 'border-box', fontFamily: 'inherit',
                      }}
                    />
                    <button onClick={() => setUseCustomDir(false)} style={{
                      display: 'block', background: 'none', border: 'none', padding: '4px 0',
                      fontSize: '14px', fontFamily: 'inherit', cursor: 'pointer',
                      color: 'var(--pixel-text-muted)',
                    }}>pick from projects...</button>
                  </div>
                )}
              </div>

              {spawnStatus.error && (
                <div style={{
                  padding: '8px 12px', marginBottom: 8,
                  background: 'rgba(170, 51, 51, 0.15)', border: '2px solid var(--pixel-danger-bg)',
                  color: 'var(--pixel-reset-text)', fontSize: '18px',
                }}>
                  {spawnStatus.error}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer — only show in free text mode */}
        {mode === 'free' && (
          <div style={{
            padding: '8px 14px 12px', borderTop: '2px solid var(--pixel-border)', flexShrink: 0,
            display: 'flex', gap: 8,
          }}>
            <button
              onClick={handleSpawn}
              onMouseEnter={() => setHovered('spawn')}
              onMouseLeave={() => setHovered(null)}
              style={{
                flex: 1, padding: '10px 16px', fontSize: '22px', fontFamily: 'inherit',
                color: canSpawn ? '#fff' : 'var(--pixel-text-muted)',
                background: !canSpawn ? 'var(--pixel-btn-bg)' : hovered === 'spawn' ? 'var(--pixel-agent-hover-bg)' : 'var(--pixel-agent-bg)',
                border: `3px solid ${canSpawn ? 'var(--pixel-agent-border)' : 'var(--pixel-border)'}`,
                cursor: canSpawn ? 'pointer' : 'default',
                boxShadow: canSpawn ? 'var(--pixel-shadow)' : 'none',
              }}
            >
              {spawnStatus.pending ? '~ Spawning ~' : '> Spawn <'}
            </button>
            {spawnedThisSession > 0 && (
              <button onClick={handleClose} style={{
                padding: '10px 20px', fontSize: '22px', fontFamily: 'inherit',
                color: 'var(--pixel-text)', background: 'var(--pixel-btn-bg)',
                border: '3px solid var(--pixel-border)', cursor: 'pointer',
              }}>Done</button>
            )}
          </div>
        )}
      </div>
    </>
  )
}
