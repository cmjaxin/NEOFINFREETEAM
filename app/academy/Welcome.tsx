'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Md from './Md'

// One-time welcome. "Enter" is remembered on the user's account, so it stays closed on every device.
export default function Welcome({ overview }: { overview: string }) {
  const [open, setOpen] = useState(true)
  if (!open) return null

  function enter() {
    setOpen(false)
    createClient().auth.updateUser({ data: { academy_welcomed: true } })
  }

  return (
    <div role="dialog" aria-modal="true" aria-label="Welcome to the academy" style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(3,10,18,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ width: '100%', maxWidth: 680, maxHeight: '100%', display: 'flex', flexDirection: 'column', background: '#0D1B2A', border: '1px solid rgba(91,203,245,0.35)', borderRadius: 20, overflow: 'hidden', color: 'rgba(255,255,255,0.8)', fontSize: 14, lineHeight: 1.65 }}>
        <div style={{ overflowY: 'auto', padding: '28px 28px 20px' }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: '#5BCBF5', letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: 10 }}>Your AI Operating System</div>
          <div style={{ fontSize: 30, fontWeight: 900, color: '#fff', lineHeight: 1.15, marginBottom: 10 }}>Build Your AI Mortgage Business</div>
          <p style={{ margin: '0 0 24px', color: 'rgba(255,255,255,0.5)' }}>Six weeks. 20 core lessons of about 30 minutes each, plus optional Tinman lessons and bonus labs. Week 1 has five lessons. No coding.</p>
          <Md text={overview} />
        </div>
        <div style={{ padding: '16px 28px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
          <button autoFocus onClick={enter} style={{ width: '100%', background: '#5BCBF5', color: '#0A2540', border: 'none', borderRadius: 12, padding: '14px 0', fontSize: 15, fontWeight: 900, cursor: 'pointer' }}>Enter</button>
        </div>
      </div>
    </div>
  )
}
