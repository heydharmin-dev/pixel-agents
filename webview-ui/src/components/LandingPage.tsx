import { useState } from 'react'
import { AuthScreen } from './AuthScreen.js'

interface LandingPageProps {
  onAuth: (token: string) => void
}

export function LandingPage({ onAuth }: LandingPageProps) {
  const [showAuth, setShowAuth] = useState(false)
  const [hovered, setHovered] = useState<string | null>(null)

  if (showAuth) {
    return <AuthScreen onAuth={onAuth} />
  }

  return (
    <div style={{
      width: '100%', height: '100%', overflowY: 'auto',
      background: 'var(--pixel-bg)',
      color: 'var(--pixel-text)',
    }}>
      {/* Nav bar */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '16px 32px', borderBottom: '2px solid var(--pixel-border)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: '28px', color: 'var(--pixel-green)' }}>+</span>
          <span style={{ fontSize: '24px', color: 'var(--pixel-text)' }}>Pixel Agents</span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={() => setShowAuth(true)}
            onMouseEnter={() => setHovered('login')}
            onMouseLeave={() => setHovered(null)}
            style={{
              padding: '8px 20px', fontSize: '20px', fontFamily: 'inherit',
              color: 'var(--pixel-text)',
              background: hovered === 'login' ? 'var(--pixel-btn-hover-bg)' : 'var(--pixel-btn-bg)',
              border: '2px solid var(--pixel-border)', cursor: 'pointer',
            }}
          >
            Login
          </button>
          <button
            onClick={() => setShowAuth(true)}
            onMouseEnter={() => setHovered('signup')}
            onMouseLeave={() => setHovered(null)}
            style={{
              padding: '8px 20px', fontSize: '20px', fontFamily: 'inherit',
              color: '#fff',
              background: hovered === 'signup' ? 'var(--pixel-agent-hover-bg)' : 'var(--pixel-agent-bg)',
              border: '2px solid var(--pixel-agent-border)', cursor: 'pointer',
            }}
          >
            Get Started
          </button>
        </div>
      </div>

      {/* Hero */}
      <div style={{ padding: '80px 32px 60px', textAlign: 'center', maxWidth: 960, margin: '0 auto' }}>
        <div style={{
          fontSize: '16px', color: 'var(--pixel-green)', marginBottom: 16,
          textTransform: 'uppercase', letterSpacing: '2px',
        }}>
          Your AI team in a pixel office
        </div>
        <h1 style={{
          fontSize: '56px', margin: '0 0 24px', lineHeight: 1.2,
          color: 'var(--pixel-text)', fontWeight: 'normal',
        }}>
          Spawn AI agents. Watch them work.
        </h1>
        <p style={{
          fontSize: '24px', color: 'var(--pixel-text-dim)',
          maxWidth: 640, margin: '0 auto 40px', lineHeight: 1.5,
        }}>
          Your team of Marketing, Tech, Design, Strategy, and CEO agents —
          each with specialized skills. Assign tasks, watch them work in a pixel office.
        </p>
        <button
          onClick={() => setShowAuth(true)}
          onMouseEnter={() => setHovered('hero')}
          onMouseLeave={() => setHovered(null)}
          style={{
            padding: '16px 48px', fontSize: '26px', fontFamily: 'inherit',
            color: '#fff',
            background: hovered === 'hero' ? 'var(--pixel-agent-hover-bg)' : 'var(--pixel-agent-bg)',
            border: '3px solid var(--pixel-agent-border)', cursor: 'pointer',
            boxShadow: 'var(--pixel-shadow)',
          }}
        >
          &gt; Start Free &lt;
        </button>
      </div>

      {/* Team grid */}
      <div style={{
        padding: '40px 32px', background: 'var(--pixel-bg-raised)',
        borderTop: '2px solid var(--pixel-border)', borderBottom: '2px solid var(--pixel-border)',
      }}>
        <div style={{ maxWidth: 960, margin: '0 auto' }}>
          <div style={{
            fontSize: '14px', color: 'var(--pixel-text-muted)', marginBottom: 12,
            textTransform: 'uppercase', letterSpacing: '2px', textAlign: 'center',
          }}>
            Meet your team
          </div>
          <h2 style={{ fontSize: '32px', textAlign: 'center', margin: '0 0 32px', color: 'var(--pixel-text)', fontWeight: 'normal' }}>
            5 specialized agents, 13 pre-built skills
          </h2>
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: 12, maxWidth: 880, margin: '0 auto',
          }}>
            {[
              { name: 'Shreya', role: 'Marketing', color: '#e87fcf', skills: 'Blog posts, SEO, social copy' },
              { name: 'Adam', role: 'Tech', color: '#5a8cff', skills: 'Bug fixes, features, reviews, tests' },
              { name: 'Piyush', role: 'CEO', color: '#ffb347', skills: 'Status reports, standups' },
              { name: 'Milind', role: 'Strategy', color: '#7ce88f', skills: 'Market research, business plans' },
              { name: 'Dharmin', role: 'Design', color: '#c78fff', skills: 'Components, UI audits' },
            ].map((m) => (
              <div key={m.name} style={{
                padding: '16px 12px', textAlign: 'center',
                background: 'var(--pixel-bg)',
                border: '2px solid ' + m.color,
              }}>
                <div style={{ fontSize: '22px', color: m.color, marginBottom: 4 }}>{m.name}</div>
                <div style={{ fontSize: '14px', color: 'var(--pixel-text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '1px' }}>{m.role}</div>
                <div style={{ fontSize: '14px', color: 'var(--pixel-text-dim)', lineHeight: 1.4 }}>{m.skills}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* How it works */}
      <div style={{ padding: '60px 32px', maxWidth: 960, margin: '0 auto' }}>
        <h2 style={{ fontSize: '32px', textAlign: 'center', margin: '0 0 40px', color: 'var(--pixel-text)', fontWeight: 'normal' }}>
          How it works
        </h2>
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: 24, maxWidth: 880, margin: '0 auto',
        }}>
          {[
            { num: '1', title: 'Pick an agent', desc: 'Choose from your team based on the task type' },
            { num: '2', title: 'Pick a skill', desc: 'Use pre-built templates or create custom ones' },
            { num: '3', title: 'Watch them work', desc: 'Agents move around the office and show live activity' },
          ].map((s) => (
            <div key={s.num} style={{ textAlign: 'center' }}>
              <div style={{
                fontSize: '36px', color: 'var(--pixel-green)',
                width: 56, height: 56, display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto 12px',
                border: '3px solid var(--pixel-green)',
              }}>
                {s.num}
              </div>
              <div style={{ fontSize: '22px', color: 'var(--pixel-text)', marginBottom: 6 }}>{s.title}</div>
              <div style={{ fontSize: '16px', color: 'var(--pixel-text-dim)', lineHeight: 1.5 }}>{s.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Features */}
      <div style={{
        padding: '60px 32px', background: 'var(--pixel-bg-raised)',
        borderTop: '2px solid var(--pixel-border)', borderBottom: '2px solid var(--pixel-border)',
      }}>
        <div style={{ maxWidth: 880, margin: '0 auto' }}>
          <h2 style={{ fontSize: '32px', textAlign: 'center', margin: '0 0 40px', color: 'var(--pixel-text)', fontWeight: 'normal' }}>
            Features
          </h2>
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 16,
          }}>
            {[
              { icon: '+', title: 'Pre-built skill library', desc: '13 templates across 5 roles. Add custom skills for your workflow.' },
              { icon: '>', title: 'Real-time pixel office', desc: 'Watch your agents walk, sit, work, and collaborate.' },
              { icon: '~', title: 'Standup mode', desc: 'Gather all agents in the meeting room with one click.' },
              { icon: '#', title: 'Customizable office', desc: 'Design your own office layout with walls, floors, and furniture.' },
              { icon: '*', title: 'Parallel agents', desc: 'Spawn multiple agents to work on different tasks at the same time.' },
              { icon: '@', title: 'Private workspace', desc: 'Your agents and tasks are scoped to your account.' },
            ].map((f) => (
              <div key={f.title} style={{
                padding: '16px', background: 'var(--pixel-bg)',
                border: '2px solid var(--pixel-border)',
              }}>
                <div style={{ fontSize: '24px', color: 'var(--pixel-green)', marginBottom: 6 }}>{f.icon}</div>
                <div style={{ fontSize: '20px', color: 'var(--pixel-text)', marginBottom: 6 }}>{f.title}</div>
                <div style={{ fontSize: '16px', color: 'var(--pixel-text-dim)', lineHeight: 1.5 }}>{f.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Final CTA */}
      <div style={{ padding: '80px 32px', textAlign: 'center', maxWidth: 640, margin: '0 auto' }}>
        <h2 style={{ fontSize: '36px', margin: '0 0 24px', color: 'var(--pixel-text)', fontWeight: 'normal' }}>
          Ready to hire your AI team?
        </h2>
        <button
          onClick={() => setShowAuth(true)}
          onMouseEnter={() => setHovered('cta')}
          onMouseLeave={() => setHovered(null)}
          style={{
            padding: '16px 48px', fontSize: '26px', fontFamily: 'inherit',
            color: '#fff',
            background: hovered === 'cta' ? 'var(--pixel-agent-hover-bg)' : 'var(--pixel-agent-bg)',
            border: '3px solid var(--pixel-agent-border)', cursor: 'pointer',
            boxShadow: 'var(--pixel-shadow)',
          }}
        >
          &gt; Get Started &lt;
        </button>
      </div>

      {/* Footer */}
      <div style={{
        padding: '20px 32px', borderTop: '2px solid var(--pixel-border)',
        textAlign: 'center', fontSize: '14px', color: 'var(--pixel-text-muted)',
      }}>
        Pixel Agents — spawn your AI team
      </div>
    </div>
  )
}
