import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export default async function AcademyLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: membership } = await supabase
    .from('academy_memberships')
    .select('role, status')
    .eq('user_id', user.id)
    .single()

  if (!membership || membership.status !== 'active') {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0A2540', fontFamily: 'system-ui, sans-serif' }}>
        <div style={{ textAlign: 'center', color: '#7E9AB5' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🔒</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#fff', marginBottom: 8 }}>Access Restricted</div>
          <div style={{ fontSize: 14 }}>Contact your administrator to get access to NEO AI Academy.</div>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
