'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { totalRequired } from '@/lib/academy'

const C = { navy: '#0A2540', cyan: '#5BCBF5', border: '#E4E8EC', muted: '#858889', bg: '#F4F6F8', green: '#16a34a', red: '#dc2626', text: '#26303B' }

interface Member { user_id: string; role: string; status: string; enrolled_at: string }

export default function AdminClient({ members, completedByUser, currentUserId }: {
  members: Member[]; completedByUser: Record<string, number>; currentUserId: string
}) {
  const [email, setEmail] = useState('')
  const [newRole, setNewRole] = useState<'learner' | 'admin'>('learner')
  const [adding, setAdding] = useState(false)
  const [msg, setMsg] = useState('')

  const total = totalRequired()

  async function addMember() {
    if (!email.trim()) return
    setAdding(true); setMsg('')
    const res = await fetch('/api/admin/enroll-academy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim(), role: newRole }),
    })
    const data = await res.json()
    if (!res.ok) setMsg(`Error: ${data.error}`)
    else { setMsg(`${data.email} enrolled. Reload to see updated list.`); setEmail('') }
    setAdding(false)
  }

  async function toggleStatus(userId: string, currentStatus: string) {
    const sb = createClient()
    await sb.from('academy_memberships').update({ status: currentStatus === 'active' ? 'inactive' : 'active' }).eq('user_id', userId)
    window.location.reload()
  }

  return (
    <div style={{ maxWidth: 820 }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: C.navy, margin: 0 }}>Academy Admin</h1>
        <p style={{ fontSize: 14, color: C.muted, marginTop: 6 }}>Manage members and access</p>
      </div>

      {/* Add member */}
      <div style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 14, padding: '20px 22px', marginBottom: 24 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: C.navy, marginBottom: 14 }}>Add Member</div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div style={{ flex: 1, minWidth: 220 }}>
            <label style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 5 }}>Email Address</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addMember()}
              placeholder="user@example.com"
              style={{ width: '100%', padding: '9px 12px', border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 13, outline: 'none', boxSizing: 'border-box' }}
            />
          </div>
          <div>
            <label style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 5 }}>Role</label>
            <select value={newRole} onChange={e => setNewRole(e.target.value as 'learner' | 'admin')}
              style={{ padding: '9px 12px', border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 13, outline: 'none', background: '#fff' }}>
              <option value="learner">Learner</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <button onClick={addMember} disabled={adding || !email.trim()}
            style={{ padding: '9px 20px', background: C.navy, color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, fontSize: 13, cursor: 'pointer', opacity: adding ? 0.6 : 1 }}>
            {adding ? 'Adding…' : 'Add'}
          </button>
        </div>
        {msg && <div style={{ marginTop: 10, fontSize: 12.5, color: msg.startsWith('Error') ? C.red : C.green }}>{msg}</div>}
        <div style={{ marginTop: 10, fontSize: 11.5, color: C.muted }}>
          The person must already have a neofinfree.com account. Enter their email and hit Add.
        </div>
      </div>

      {/* Member list */}
      <div style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 14, overflow: 'hidden' }}>
        <div style={{ padding: '16px 22px', borderBottom: `1px solid ${C.border}` }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: C.navy }}>{members.length} Member{members.length !== 1 ? 's' : ''}</div>
        </div>
        {members.map((m, i) => (
          <div key={m.user_id} style={{
            display: 'flex', alignItems: 'center', gap: 14, padding: '14px 22px',
            borderBottom: i < members.length - 1 ? `1px solid ${C.bg}` : 'none',
            opacity: m.status === 'inactive' ? 0.5 : 1,
          }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 12, fontFamily: 'monospace', color: C.text, marginBottom: 3, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {m.user_id} {m.user_id === currentUserId && <span style={{ fontSize: 10, color: C.cyan, fontFamily: 'system-ui', fontWeight: 700 }}>(you)</span>}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: m.role === 'admin' ? C.cyan : C.muted, background: C.bg, padding: '1px 7px', borderRadius: 10 }}>{m.role}</span>
                <span style={{ fontSize: 11, color: C.muted }}>{completedByUser[m.user_id] ?? 0}/{total} lessons</span>
                <span style={{ fontSize: 11, color: C.muted }}>Enrolled {new Date(m.enrolled_at).toLocaleDateString()}</span>
              </div>
            </div>
            {m.user_id !== currentUserId && (
              <button onClick={() => toggleStatus(m.user_id, m.status)}
                style={{ fontSize: 11, fontWeight: 700, padding: '5px 12px', border: `1px solid ${C.border}`, borderRadius: 7, background: '#fff', color: m.status === 'active' ? C.red : C.green, cursor: 'pointer' }}>
                {m.status === 'active' ? 'Deactivate' : 'Reactivate'}
              </button>
            )}
          </div>
        ))}
        {members.length === 0 && (
          <div style={{ padding: '24px 22px', color: C.muted, fontSize: 13, textAlign: 'center' }}>No members yet. Add yourself above to get started.</div>
        )}
      </div>
    </div>
  )
}
