import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { lessons, modules, overview } from '@/lib/academy'
import Md from './Md'
import Link from 'next/link'

const C = {
  navy: '#0A2540', cyan: '#5BCBF5', border: '#E4E8EC',
  muted: '#858889', bg: '#F4F6F8', green: '#16a34a', text: '#26303B', white: '#fff',
}

const WEEK_THEME = [
  { accent: '#5BCBF5', bg: 'linear-gradient(135deg,#0A2540 0%,#0F3460 100%)', badge: 'Setup', icon: '🔑' },
  { accent: '#5BCBF5', bg: 'linear-gradient(135deg,#0A2540 0%,#0F3460 100%)', badge: 'Week 1', icon: '🤖' },
  { accent: '#818CF8', bg: 'linear-gradient(135deg,#1E1B4B 0%,#312E81 100%)', badge: 'Week 2', icon: '🗂️' },
  { accent: '#34D399', bg: 'linear-gradient(135deg,#064E3B 0%,#065F46 100%)', badge: 'Week 3', icon: '📈' },
  { accent: '#5BCBF5', bg: 'linear-gradient(135deg,#0A2540 0%,#0F3460 100%)', badge: 'Week 4', icon: '☀️' },
  { accent: '#818CF8', bg: 'linear-gradient(135deg,#1E1B4B 0%,#312E81 100%)', badge: 'Week 5', icon: '🤝' },
  { accent: '#34D399', bg: 'linear-gradient(135deg,#064E3B 0%,#065F46 100%)', badge: 'Week 6', icon: '🚀' },
  { accent: '#818CF8', bg: 'linear-gradient(135deg,#1E1B4B 0%,#312E81 100%)', badge: 'Tinman', icon: '🗂️' },
  { accent: '#FBBF24', bg: 'linear-gradient(135deg,#451A03 0%,#78350F 100%)', badge: 'Bonus', icon: '⭐' },
]

export default async function AcademyDashboard() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: progressRows } = await supabase
    .from('academy_progress')
    .select('lesson_id, status')
    .eq('user_id', user.id)

  const completedIds = new Set((progressRows ?? []).filter(r => r.status === 'completed').map(r => r.lesson_id))
  const allSorted = [...lessons].sort((a, b) => a.module !== b.module ? a.module - b.module : a.position - b.position)
  const requiredLessons = allSorted.filter(l => l.required)
  const doneCount = requiredLessons.filter(l => completedIds.has(l.id)).length
  const pct = Math.round((doneCount / requiredLessons.length) * 100)
  const nextLesson = allSorted.find(l => !completedIds.has(l.id))

  const byModule = modules.map((m, i) => ({
    mod: m,
    theme: WEEK_THEME[i] ?? WEEK_THEME[0],
    mLessons: allSorted.filter(l => l.module === m.position),
  }))

  return (
    <div style={{ minHeight: '100vh', background: '#0D1B2A', fontFamily: 'system-ui, -apple-system, sans-serif' }}>

      {/* Top nav */}
      <div style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', padding: '0 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 60 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 32, height: 32, borderRadius: 10, background: C.cyan, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 16, color: C.navy }}>N</div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 800, color: C.white, letterSpacing: '-0.01em' }}>NEO FinFree AI Academy</div>
            <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>6-Week Program</div>
          </div>
        </div>

      </div>

      {/* Hero */}
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '56px 32px 48px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 24, marginBottom: 48 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 800, color: C.cyan, letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: 12 }}>Your AI Operating System</div>
            <h1 style={{ fontSize: 42, fontWeight: 900, color: C.white, margin: '0 0 12px', lineHeight: 1.1, letterSpacing: '-0.02em' }}>
              Build Your AI<br />Mortgage Business
            </h1>
            <p style={{ fontSize: 15, color: 'rgba(255,255,255,0.5)', margin: 0, maxWidth: 420, lineHeight: 1.6 }}>
              Six weeks. 20 core lessons of about 30 minutes each, plus optional Tinman lessons and bonus labs. Week 1 has five lessons. No coding.
            </p>
          </div>

          {/* What you're building */}
          <div style={{ flexBasis: '100%', background: 'rgba(91,203,245,0.08)', border: '1px solid rgba(91,203,245,0.35)', borderRadius: 20, padding: '24px 28px', fontSize: 14, color: 'rgba(255,255,255,0.8)', lineHeight: 1.65 }}>
            <Md text={overview} />
          </div>

          {/* Progress ring area */}
          <div style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 20, padding: '24px 32px', minWidth: 240 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 16 }}>Your Progress</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 14 }}>
              <span style={{ fontSize: 44, fontWeight: 900, color: C.white, lineHeight: 1 }}>{doneCount}</span>
              <span style={{ fontSize: 20, color: 'rgba(255,255,255,0.3)', fontWeight: 600 }}>/ {requiredLessons.length}</span>
              <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', marginLeft: 4 }}>lessons</span>
            </div>
            <div style={{ height: 6, background: 'rgba(255,255,255,0.08)', borderRadius: 99, overflow: 'hidden', marginBottom: 10 }}>
              <div style={{ height: '100%', background: C.cyan, width: `${pct}%`, borderRadius: 99, transition: 'width 0.6s ease' }} />
            </div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)' }}>{pct}% complete</div>

            {nextLesson && (
              <Link href={`/academy/${nextLesson.module_slug}/${nextLesson.slug}`} style={{
                display: 'block', marginTop: 18, textAlign: 'center',
                background: C.cyan, color: C.navy, textDecoration: 'none',
                fontWeight: 800, fontSize: 13, padding: '11px 0', borderRadius: 10,
              }}>
                {doneCount === 0 ? '▶ Start the Course' : '▶ Continue'}
              </Link>
            )}
            {doneCount === requiredLessons.length && (
              <div style={{ marginTop: 18, textAlign: 'center', background: '#16a34a', color: C.white, fontWeight: 800, fontSize: 13, padding: '11px 0', borderRadius: 10 }}>
                🎉 Course Complete!
              </div>
            )}
          </div>
        </div>

        {/* Module cards grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
          {byModule.map(({ mod, theme, mLessons }) => {
            const done = mLessons.filter(l => completedIds.has(l.id)).length
            const total = mLessons.length
            const modPct = total > 0 ? Math.round((done / total) * 100) : 0
            const firstIncomplete = mLessons.find(l => !completedIds.has(l.id)) ?? mLessons[0]
            const isComplete = done === total

            return (
              <div key={mod.slug} style={{ borderRadius: 20, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column' }}>
                {/* Card header with gradient */}
                <div style={{ background: theme.bg, padding: '24px 24px 20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 18 }}>{theme.icon}</span>
                      <span style={{ fontSize: 10, fontWeight: 800, color: theme.accent, letterSpacing: '0.12em', textTransform: 'uppercase' }}>{theme.badge}</span>
                    </div>
                    {isComplete && (
                      <span style={{ fontSize: 10, fontWeight: 800, color: '#16a34a', background: 'rgba(22,163,74,0.2)', padding: '3px 10px', borderRadius: 20 }}>✓ Done</span>
                    )}
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: C.white, lineHeight: 1.3, marginBottom: 8 }}>{mod.title}</div>
                  <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', lineHeight: 1.5 }}>{mod.description}</div>

                  {/* Progress bar */}
                  <div style={{ marginTop: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                      <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)' }}>{done}/{total} complete</span>
                      <span style={{ fontSize: 11, fontWeight: 700, color: theme.accent }}>{modPct}%</span>
                    </div>
                    <div style={{ height: 4, background: 'rgba(255,255,255,0.1)', borderRadius: 99 }}>
                      <div style={{ height: '100%', background: theme.accent, width: `${modPct}%`, borderRadius: 99 }} />
                    </div>
                  </div>
                </div>

                {/* Lesson list */}
                <div style={{ background: '#111827', flex: 1, padding: '14px 0' }}>
                  {mLessons.slice(0, 5).map((l, i) => {
                    const isDone = completedIds.has(l.id)
                    return (
                      <Link key={l.id} href={`/academy/${l.module_slug}/${l.slug}`} style={{
                        display: 'flex', alignItems: 'center', gap: 12, padding: '8px 20px',
                        textDecoration: 'none', background: 'transparent',
                      }}>
                        <div style={{
                          width: 20, height: 20, borderRadius: '50%', flexShrink: 0,
                          background: isDone ? '#16a34a' : 'rgba(255,255,255,0.05)',
                          border: `1.5px solid ${isDone ? '#16a34a' : 'rgba(255,255,255,0.12)'}`,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>
                          {isDone
                            ? <span style={{ color: C.white, fontSize: 10, fontWeight: 900 }}>✓</span>
                            : <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: 9, fontWeight: 700 }}>{l.position}</span>
                          }
                        </div>
                        <span style={{ fontSize: 12.5, color: isDone ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.75)', textDecoration: isDone ? 'line-through' : 'none', lineHeight: 1.4 }}>{l.title}</span>
                      </Link>
                    )
                  })}
                  {mLessons.length > 5 && (
                    <div style={{ padding: '6px 20px 2px 52px', fontSize: 11, color: 'rgba(255,255,255,0.3)' }}>+{mLessons.length - 5} more</div>
                  )}
                </div>

                {/* CTA */}
                <div style={{ background: '#111827', padding: '12px 16px 16px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                  <Link href={`/academy/${firstIncomplete.module_slug}/${firstIncomplete.slug}`} style={{
                    display: 'block', textAlign: 'center',
                    background: isComplete ? 'rgba(255,255,255,0.06)' : theme.accent,
                    color: isComplete ? 'rgba(255,255,255,0.4)' : C.navy,
                    fontWeight: 800, fontSize: 13, padding: '10px 0', borderRadius: 10,
                    textDecoration: 'none',
                  }}>
                    {done === 0 ? 'Start' : isComplete ? 'Review' : 'Continue'}
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
