import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import AcademySidebar from '@/components/academy/Sidebar'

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
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F4F6F8', fontFamily: 'system-ui, sans-serif' }}>
        <div style={{ textAlign: 'center', color: '#858889' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🔒</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#0A2540', marginBottom: 8 }}>Access Restricted</div>
          <div style={{ fontSize: 14 }}>Contact your administrator to get access to NEO AI Academy.</div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#F4F6F8', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <AcademySidebar role={membership.role} />
      <main style={{ flex: 1, minWidth: 0, padding: '32px 40px', overflowY: 'auto' }}>
        {children}
      </main>
    </div>
  )
}
