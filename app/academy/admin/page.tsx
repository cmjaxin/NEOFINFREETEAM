import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import AdminClient from './AdminClient'
import { lessons } from '@/lib/academy'

export default async function AdminPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: membership } = await supabase
    .from('academy_memberships')
    .select('role')
    .eq('user_id', user.id)
    .single()

  if (membership?.role !== 'admin') redirect('/academy')

  const { data: members } = await supabase
    .from('academy_memberships')
    .select('user_id, role, status, enrolled_at')
    .order('enrolled_at', { ascending: false })

  const { data: progressSummary } = await supabase
    .from('academy_progress')
    .select('user_id, lesson_id, status')

  const completedByUser: Record<string, number> = {}
  const requiredIds = new Set(lessons.filter(l => l.required).map(l => l.id))
  for (const row of progressSummary ?? []) {
    if (row.status === 'completed' && requiredIds.has(row.lesson_id)) {
      completedByUser[row.user_id] = (completedByUser[row.user_id] ?? 0) + 1
    }
  }

  const { data: questions, error: questionsError } = await supabase
    .from('academy_help_questions')
    .select('id, user_email, lesson_id, question, answer, created_at')
    .order('created_at', { ascending: false })
    .limit(100)

  const titles = new Map(lessons.map(l => [l.id, l.title]))

  return (
    <>
      <AdminClient members={members ?? []} completedByUser={completedByUser} currentUserId={user.id} />
      <div style={{ maxWidth: 820, marginTop: 24, background: '#fff', border: '1px solid #E4E8EC', borderRadius: 14, overflow: 'hidden', color: '#26303B' }}>
        <div style={{ padding: '16px 22px', borderBottom: '1px solid #E4E8EC', fontSize: 14, fontWeight: 700, color: '#0A2540' }}>Help questions (latest 100)</div>
        {questionsError && <div style={{ padding: '16px 22px', fontSize: 13, color: '#dc2626' }}>Question log isn’t set up yet: {questionsError.message}</div>}
        {!questionsError && !questions?.length && <div style={{ padding: '16px 22px', fontSize: 13, color: '#858889' }}>No questions yet.</div>}
        {questions?.map(q => (
          <details key={q.id} style={{ padding: '12px 22px', borderTop: '1px solid #F4F6F8' }}>
            <summary style={{ cursor: 'pointer', fontSize: 13 }}>
              <strong>{q.question}</strong>
              <div style={{ fontSize: 11, color: '#858889', marginTop: 3 }}>{q.user_email} · {titles.get(q.lesson_id) ?? q.lesson_id} · {new Date(q.created_at).toLocaleDateString('en-US', { timeZone: 'America/Denver' })}</div>
            </summary>
            <div style={{ fontSize: 13, whiteSpace: 'pre-wrap', marginTop: 10 }}>{q.answer ?? 'No answer was returned.'}</div>
          </details>
        ))}
      </div>
    </>
  )
}
