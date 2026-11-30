'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { modules } from '@/lib/academy'

const C = {
  navy: '#0A2540',
  cyan: '#5BCBF5',
  muted: '#7E9AB5',
  border: 'rgba(255,255,255,0.1)',
}

const NAV = [
  { label: 'Dashboard', href: '/academy', icon: '⌂' },
  { label: 'Training', href: '/academy/training', icon: '📚' },
  { label: 'Starter Kit', href: '/academy/starter-kit', icon: '📦' },
]

export default function AcademySidebar({ role }: { role: string }) {
  const path = usePathname()

  return (
    <aside style={{
      width: 240, flexShrink: 0, background: C.navy, display: 'flex', flexDirection: 'column',
      minHeight: '100vh', position: 'sticky', top: 0, maxHeight: '100vh', overflowY: 'auto',
    }}>
      {/* Logo */}
      <div style={{ padding: '24px 20px 16px', borderBottom: `1px solid ${C.border}` }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: C.cyan, letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 4 }}>NEO AI Academy</div>
        <div style={{ fontSize: 13, color: C.muted }}>Loan Officer OS</div>
      </div>

      {/* Main nav */}
      <nav style={{ padding: '12px 10px', borderBottom: `1px solid ${C.border}` }}>
        {NAV.map(n => {
          const active = n.href === '/academy' ? path === '/academy' : path.startsWith(n.href)
          return (
            <Link key={n.href} href={n.href} style={{
              display: 'flex', alignItems: 'center', gap: 10, padding: '9px 10px', borderRadius: 8,
              background: active ? 'rgba(91,203,245,0.15)' : 'transparent',
              color: active ? C.cyan : C.muted,
              fontWeight: active ? 700 : 400, fontSize: 13, textDecoration: 'none', marginBottom: 2,
            }}>
              <span style={{ fontSize: 14 }}>{n.icon}</span>
              {n.label}
            </Link>
          )
        })}
        {role === 'admin' && (
          <Link href="/academy/admin" style={{
            display: 'flex', alignItems: 'center', gap: 10, padding: '9px 10px', borderRadius: 8,
            background: path.startsWith('/academy/admin') ? 'rgba(91,203,245,0.15)' : 'transparent',
            color: path.startsWith('/academy/admin') ? C.cyan : C.muted,
            fontWeight: path.startsWith('/academy/admin') ? 700 : 400, fontSize: 13, textDecoration: 'none', marginBottom: 2,
          }}>
            <span style={{ fontSize: 14 }}>⚙️</span>
            Admin
          </Link>
        )}
      </nav>

      {/* Module list */}
      <div style={{ padding: '12px 10px', flex: 1 }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: C.muted, letterSpacing: '0.1em', textTransform: 'uppercase', padding: '4px 10px', marginBottom: 6 }}>Modules</div>
        {modules.map(m => {
          const href = `/academy/training?module=${m.slug}`
          const active = path.includes(`/academy/${m.slug}`) || (path === '/academy/training' && false)
          return (
            <Link key={m.slug} href={href} style={{
              display: 'flex', alignItems: 'flex-start', gap: 8, padding: '8px 10px', borderRadius: 8,
              background: active ? 'rgba(91,203,245,0.1)' : 'transparent',
              color: active ? '#fff' : C.muted, fontSize: 12, textDecoration: 'none', marginBottom: 1,
              lineHeight: 1.35,
            }}>
              <span style={{ flexShrink: 0, marginTop: 1, fontSize: 10, fontWeight: 800, color: C.cyan, minWidth: 16 }}>M{m.position}</span>
              {m.title}
            </Link>
          )
        })}
      </div>

      {/* Footer */}
      <div style={{ padding: '12px 20px', borderTop: `1px solid ${C.border}` }}>
        <Link href="/" style={{ fontSize: 11, color: C.muted, textDecoration: 'none' }}>← Back to Hub</Link>
      </div>
    </aside>
  )
}
