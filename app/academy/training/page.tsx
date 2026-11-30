import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { modules, getLessonsForModule } from '@/lib/academy'

const C = { navy: '#0A2540', cyan: '#5BCBF5', border: '#E4E8EC', muted: '#858889', bg: '#F4F6F8', green: '#16a34a' }

export default async function TrainingPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: progressRows } = await supabase
    .from('academy_progress')
    .select('lesson_id, status')
    .eq('user_id', user!.id)

  const completedIds = new Set((progressRows ?? []).filter(r => r.status === 'completed').map(r => r.lesson_id))

  return (
    <div style={{ maxWidth: 820 }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: C.navy, margin: 0 }}>Training</h1>
        <p style={{ fontSize: 14, color: C.muted, marginTop: 6 }}>7 modules · 43 lessons · Self-paced</p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {modules.map(m => {
          const mLessons = getLessonsForModule(m.slug)
          const mCompleted = mLessons.filter(l => completedIds.has(l.id)).length
          const mPct = mLessons.length > 0 ? Math.round((mCompleted / mLessons.length) * 100) : 0

          return (
            <div key={m.slug} style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 14, overflow: 'hidden' }}>
              <div style={{ padding: '18px 22px', borderBottom: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 700, color: C.cyan, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 4 }}>Module {m.position}</div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: C.navy }}>{m.title}</div>
                  <div style={{ fontSize: 12.5, color: C.muted, marginTop: 3 }}>{m.description}</div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0, marginLeft: 20 }}>
                  <div style={{ fontSize: 20, fontWeight: 800, color: mPct === 100 ? C.green : C.navy }}>{mPct}%</div>
                  <div style={{ fontSize: 11, color: C.muted }}>{mCompleted}/{mLessons.length}</div>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {mLessons.map((l, i) => {
                  const done = completedIds.has(l.id)
                  return (
                    <Link key={l.id} href={`/academy/${m.slug}/${l.slug}`} style={{
                      display: 'flex', alignItems: 'center', gap: 14, padding: '12px 22px',
                      borderBottom: i < mLessons.length - 1 ? `1px solid ${C.bg}` : 'none',
                      textDecoration: 'none', background: 'transparent',
                    }}>
                      <div style={{
                        width: 24, height: 24, borderRadius: '50%', flexShrink: 0,
                        background: done ? C.green : C.bg, border: `1.5px solid ${done ? C.green : C.border}`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 10, color: done ? '#fff' : C.muted, fontWeight: 700,
                      }}>
                        {done ? '✓' : l.position}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 13.5, fontWeight: done ? 600 : 500, color: done ? C.green : C.navy }}>{l.title}</div>
                        <div style={{ fontSize: 11, color: C.muted, marginTop: 1 }}>{l.estimated_minutes} min</div>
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
  )
}
