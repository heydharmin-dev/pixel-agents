import { useState } from 'react'

interface BottomToolbarProps {
  isEditMode: boolean
  onOpenTaskModal: () => void
  onToggleEditMode: () => void
  isSettingsOpen: boolean
  onToggleSettings: () => void
  onStandup: () => void
  isInMeeting: boolean
  onOpenAgentCreator: () => void
}

const panelStyle: React.CSSProperties = {
  position: 'absolute',
  bottom: 10,
  left: 10,
  zIndex: 'var(--pixel-controls-z)',
  display: 'flex',
  alignItems: 'center',
  gap: 4,
  background: 'var(--pixel-bg)',
  border: '2px solid var(--pixel-border)',
  borderRadius: 0,
  padding: '4px 6px',
  boxShadow: 'var(--pixel-shadow)',
}

const btnBase: React.CSSProperties = {
  padding: '5px 10px',
  fontSize: '24px',
  color: 'var(--pixel-text)',
  background: 'var(--pixel-btn-bg)',
  border: '2px solid transparent',
  borderRadius: 0,
  cursor: 'pointer',
}

const btnActive: React.CSSProperties = {
  ...btnBase,
  background: 'var(--pixel-active-bg)',
  border: '2px solid var(--pixel-accent)',
}


export function BottomToolbar({
  isEditMode,
  onOpenTaskModal,
  onToggleEditMode,
  isSettingsOpen,
  onToggleSettings,
  onStandup,
  isInMeeting,
  onOpenAgentCreator,
}: BottomToolbarProps) {
  const [hovered, setHovered] = useState<string | null>(null)

  return (
    <div style={panelStyle}>
      <button
        onClick={onOpenTaskModal}
        onMouseEnter={() => setHovered('agent')}
        onMouseLeave={() => setHovered(null)}
        style={{
          ...btnBase,
          padding: '5px 12px',
          background:
            hovered === 'agent'
              ? 'var(--pixel-agent-hover-bg)'
              : 'var(--pixel-agent-bg)',
          border: '2px solid var(--pixel-agent-border)',
          color: 'var(--pixel-agent-text)',
        }}
      >
        + Agent
      </button>
      <button
        onClick={onOpenAgentCreator}
        onMouseEnter={() => setHovered('create')}
        onMouseLeave={() => setHovered(null)}
        style={{
          ...btnBase,
          padding: '5px 12px',
          background: hovered === 'create' ? 'var(--pixel-btn-hover-bg)' : 'var(--pixel-btn-bg)',
          border: '2px solid transparent',
          color: 'var(--pixel-text)',
        }}
        title="Create a custom agent"
      >
        Team
      </button>
      <button
        onClick={onStandup}
        onMouseEnter={() => setHovered('standup')}
        onMouseLeave={() => setHovered(null)}
        style={{
          ...btnBase,
          padding: '5px 12px',
          background: hovered === 'standup'
            ? 'rgba(255, 179, 71, 0.3)'
            : isInMeeting ? 'rgba(255, 179, 71, 0.2)' : 'var(--pixel-btn-bg)',
          border: '2px solid ' + (isInMeeting ? '#ffb347' : 'transparent'),
          color: isInMeeting ? '#ffb347' : 'var(--pixel-text)',
        }}
        title={isInMeeting ? 'End standup — send agents home' : 'Call standup — gather in meeting room'}
      >
        {isInMeeting ? 'End Standup' : 'Standup'}
      </button>
      <button
        onClick={onToggleEditMode}
        onMouseEnter={() => setHovered('edit')}
        onMouseLeave={() => setHovered(null)}
        style={
          isEditMode
            ? { ...btnActive }
            : {
                ...btnBase,
                background: hovered === 'edit' ? 'var(--pixel-btn-hover-bg)' : btnBase.background,
              }
        }
        title="Edit office layout"
      >
        Layout
      </button>
      <button
        onClick={onToggleSettings}
        onMouseEnter={() => setHovered('settings')}
        onMouseLeave={() => setHovered(null)}
        style={
          isSettingsOpen
            ? { ...btnActive }
            : {
                ...btnBase,
                background: hovered === 'settings' ? 'var(--pixel-btn-hover-bg)' : btnBase.background,
              }
        }
        title="Settings"
      >
        Settings
      </button>
    </div>
  )
}
