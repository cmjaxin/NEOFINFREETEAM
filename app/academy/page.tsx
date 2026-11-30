import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { modules, lessons, getLessonsForModule, totalRequired } from '@/lib/academy'

const C = { navy: '#0A2540', cyan: '#5BCBF5', border: '#E4E8EC', muted: '#858889', bg: '#F4F6F8', green: '#16a34a' }

export default async function AcademyDashboard() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: progressRows } = await supabase
    .from('academy_progress')
    .select('lesson_id, status, checklist')
    .eq('user_id', user!.id)

  const completedIds = new Set((progressRows ?? []).filter(r => r.status === 'completed').map(r => r.lesson_id))
  const totalReq = totalRequired()
  const completedReq = lessons.filter(l => l.required && completedIds.has(l.id)).length
  const pct = totalReq > 0 ? Math.round((completedReq / totalReq) * 100) : 0

  // Find the next incomplete lesson
  const allSorted = [...lessons].sort((a, b) => a.module !== b.module ? a.module - b.module : a.position - b.position)
  const nextLesson = allSorted.find(l => !completedIds.has(l.id))
  const nextModule = nextLesson ? modules.find(m => m.position === nextLesson.module) : null

  return (
    <div style={{ maxWidth: 900 }}>
      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 28, fontWeight: 800, color: C.navy, margin: 0 }}>NEO AI Academy</h1>
        <p style={{ fontSize: 14, color: C.muted, marginTop: 6 }}>Build your Loan Officer AI Operating System</p>
      </div>

      {/* Progress banner */}
      <div style={{ background: C.navy, borderRadius: 16, padding: '24px 28px', marginBottom: 28, display: 'flex', alignItems: 'center', gap: 28 }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#7E9AB5', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>Overall Progress</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 10 }}>
            <div style={{ fontSize: 36, fontWeight: 900, color: C.cyan }}>{pct}%</div>
            <div style={{ fontSize: 13, color: '#9EB4C8' }}>{completedReq} of {totalReq} required lessons complete</div>
          </div>
          <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: 100, height: 8, overflow: 'hidden' }}>
            <div style={{ background: C.cyan, height: '100%', width: `${pct}%`, borderRadius: 100, transition: 'width 0.5s' }} />
          </div>
        </div>
        {nextLesson && nextModule && (
          <Link href={`/academy/${nextModule.slug}/${nextLesson.slug}`} style={{
            flexShrink: 0, background: C.cyan, color: C.navy, padding: '12px 20px', borderRadius: 10,
            fontWeight: 800, fontSize: 13, textDecoration: 'none', textAlign: 'center', maxWidth: 180,
          }}>
            <div style={{ fontSize: 10, fontWeight: 700, marginBottom: 4, opacity: 0.7, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Continue</div>
            {nextLesson.title}
          </Link>
        )}
        {!nextLesson && (
          <div style={{ flexShrink: 0, background: '#16a34a', color: '#fff', padding: '12px 20px', borderRadius: 10, fontWeight: 800, fontSize: 14, textAlign: 'center' }}>
            🎉 All Done!
          </div>
        )}
      </div>

      {/* Module cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
        {modules.map(m => {
          const mLessons = getLessonsForModule(m.slug)
          const mCompleted = mLessons.filter(l => completedIds.has(l.id)).length
          const mPct = mLessons.length > 0 ? Math.round((mCompleted / mLessons.length) * 100) : 0
          const firstIncomplete = mLessons.find(l => !completedIds.has(l.id))
          const href = firstIncomplete
            ? `/academy/${m.slug}/${firstIncomplete.slug}`
            : `/academy/${m.slug}/${mLessons[0]?.slug}`

          return (
            <Link key={m.slug} href={href} style={{ textDecoration: 'none' }}>
              <div style={{
                background: '#fff', border: `1px solid ${C.border}`, borderRadius: 14, padding: '20px 20px 16px',
                transition: 'box-shadow 0.15s', cursor: 'pointer',
              }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 10 }}>
                  <div style={{ fontSize: 10, fontWeight: 800, color: C.cyan, letterSpacing: '0.1em', textTransform: 'uppercase' }}>Module {m.position}</div>
                  {mPct === 100 && <span style={{ fontSize: 11, background: '#dcfce7', color: C.green, fontWeight: 700, padding: '2px 8px', borderRadius: 20 }}>✓ Done</span>}
                  {mPct > 0 && mPct < 100 && <span style={{ fontSize: 11, background: '#EBF8FF', color: C.navy, fontWeight: 700, padding: '2px 8px', borderRadius: 20 }}>{mPct}%</span>}
                </div>
                <div style={{ fontSize: 15, fontWeight: 700, color: C.navy, marginBottom: 6, lineHeight: 1.3 }}>{m.title}</div>
                <div style={{ fontSize: 12, color: C.muted, marginBottom: 14, lineHeight: 1.5 }}>{m.description}</div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 11, color: C.muted }}>{mCompleted}/{mLessons.length} lessons</span>
                  <div style={{ flex: 1, margin: '0 10px', background: C.border, borderRadius: 100, height: 4, overflow: 'hidden' }}>
                    <div style={{ background: mPct === 100 ? C.green : C.cyan, height: '100%', width: `${mPct}%`, borderRadius: 100 }} />
                  </div>
                </div>
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
