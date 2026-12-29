import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { lessons, modules } from '@/lib/academy'

const C = { navy: '#0A2540', cyan: '#5BCBF5', border: '#E4E8EC', muted: '#858889', bg: '#F4F6F8', green: '#16a34a', text: '#26303B', white: '#fff' }

export default async function OverviewPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: progressRows } = await supabase
    .from('academy_progress')
    .select('lesson_id, status')
    .eq('user_id', user!.id)

  const completedIds = new Set((progressRows ?? []).filter(r => r.status === 'completed').map(r => r.lesson_id))
  const allSorted = [...lessons].sort((a, b) => a.module !== b.module ? a.module - b.module : a.position - b.position)
  const totalSteps = allSorted.length
  const doneCount = allSorted.filter(l => completedIds.has(l.id)).length
  const pct = Math.round((doneCount / totalSteps) * 100)

  // Group by module
  const byModule = modules.map(m => ({
    mod: m,
    lessons: allSorted.filter(l => l.module === m.position),
  }))

  return (
    <div style={{ minHeight: '100vh', background: C.bg, fontFamily: 'system-ui, sans-serif' }}>
      {/* Header */}
      <div style={{ background: C.navy, padding: '14px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 11, fontWeight: 800, color: C.cyan, letterSpacing: '0.12em', textTransform: 'uppercase' }}>NEO AI Academy</span>
        <span style={{ fontSize: 12, color: '#7E9AB5' }}>{doneCount}/{totalSteps} complete</span>
      </div>
      <div style={{ height: 3, background: 'rgba(10,37,64,0.08)' }}>
        <div style={{ height: '100%', background: C.cyan, width: `${pct}%` }} />
      </div>

      <div style={{ maxWidth: 720, margin: '0 auto', padding: '48px 32px', boxSizing: 'border-box' as const }}>
        <h1 style={{ fontSize: 26, fontWeight: 800, color: C.navy, marginBottom: 6 }}>All Steps</h1>
        <p style={{ fontSize: 14, color: C.muted, marginBottom: 36 }}>{doneCount} of {totalSteps} complete · {pct}%</p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
          {byModule.map(({ mod, lessons: mLessons }) => {
            const mDone = mLessons.filter(l => completedIds.has(l.id)).length
            return (
              <div key={mod.slug}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                  <div style={{ fontSize: 10, fontWeight: 800, color: C.cyan, background: C.navy, padding: '3px 10px', borderRadius: 20, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                    {mod.position === 0 ? 'Start' : mod.position === 8 ? 'Bonus' : mod.position === 7 ? 'Tinman' : `Week ${mod.position}`}
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: C.navy }}>{mod.title}</div>
                  <div style={{ marginLeft: 'auto', fontSize: 11, color: C.muted }}>{mDone}/{mLessons.length}</div>
                </div>
                <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 12, overflow: 'hidden' }}>
                  {mLessons.map((l, i) => {
                    const done = completedIds.has(l.id)
                    const stepNum = allSorted.findIndex(x => x.id === l.id) + 1
                    return (
                      <Link key={l.id} href={`/academy/${l.module_slug}/${l.slug}`} style={{
                        display: 'flex', alignItems: 'center', gap: 14, padding: '13px 18px',
                        borderBottom: i < mLessons.length - 1 ? `1px solid ${C.bg}` : 'none',
                        textDecoration: 'none', background: C.white,
                      }}>
                        <div style={{
                          width: 26, height: 26, borderRadius: '50%', flexShrink: 0,
                          background: done ? C.green : C.bg,
                          border: `2px solid ${done ? C.green : C.border}`,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 10, fontWeight: 800, color: done ? C.white : C.muted,
                        }}>
                          {done ? '✓' : stepNum}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 14, fontWeight: 600, color: done ? C.muted : C.navy, textDecoration: done ? 'line-through' : 'none' }}>{l.title}</div>
                          <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>{l.summary ? `${l.summary} · ` : ''}{l.estimated_minutes} min</div>
                        </div>
                        <span style={{ fontSize: 13, color: C.muted }}>→</span>
                      </Link>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
