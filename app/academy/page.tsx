import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { lessons } from '@/lib/academy'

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
  const nextLesson = allSorted.find(l => !completedIds.has(l.id))

  if (nextLesson) {
    redirect(`/academy/${nextLesson.module_slug}/${nextLesson.slug}`)
  }

  // All done
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F4F6F8', fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ textAlign: 'center', maxWidth: 480, padding: 40 }}>
        <div style={{ fontSize: 64, marginBottom: 20 }}>🎉</div>
        <h1 style={{ fontSize: 28, fontWeight: 800, color: '#0A2540', marginBottom: 12 }}>You finished NEO AI Academy</h1>
        <p style={{ fontSize: 16, color: '#858889', lineHeight: 1.6 }}>Your AI operating system is set up. All 43 lessons complete.</p>
      </div>
    </div>
  )
}
