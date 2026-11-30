import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import AdminClient from './AdminClient'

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
    .select('user_id, status')

  const completedByUser: Record<string, number> = {}
  for (const row of progressSummary ?? []) {
    if (row.status === 'completed') {
      completedByUser[row.user_id] = (completedByUser[row.user_id] ?? 0) + 1
    }
  }

  return <AdminClient members={members ?? []} completedByUser={completedByUser} currentUserId={user.id} />
}
