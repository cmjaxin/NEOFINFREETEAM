'use client'
import { useEffect, useRef, useState } from 'react'

type Msg = { role: 'user' | 'assistant'; content: string }

export default function HelpChat({ lessonId, lessonTitle }: { lessonId: string; lessonTitle: string }) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [messages, busy, error, open])

  async function send(history: Msg[]) {
    setMessages(history); setBusy(true); setError('')
    try {
      const res = await fetch('/api/academy/help', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lessonId, messages: history }),
        signal: AbortSignal.timeout(65_000),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.answer) setError(data.error ?? 'Something went wrong. Please try again.')
      else setMessages([...history, { role: 'assistant', content: data.answer }])
    } catch {
      setError('Couldn’t reach the helper. Check your internet and try again.')
    }
    setBusy(false)
  }

  function submit() {
    const text = input.trim()
    if (!text || busy) return
    setInput('')
    // Drop an unanswered question so the history stays in turn order.
    const base = messages[messages.length - 1]?.role === 'user' ? messages.slice(0, -1) : messages
    send([...base, { role: 'user', content: text }])
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} style={{ position: 'fixed', right: 20, bottom: 20, zIndex: 50, background: '#5BCBF5', color: '#0A2540', border: 'none', borderRadius: 999, padding: '13px 22px', fontSize: 14, fontWeight: 800, cursor: 'pointer', boxShadow: '0 8px 24px rgba(0,0,0,0.4)' }}>
        💬 Need help?
      </button>
    )
  }

  const bubble = (mine: boolean): React.CSSProperties => ({
    alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '88%', padding: '10px 13px', borderRadius: 12,
    background: mine ? '#5BCBF5' : '#1F2937', color: mine ? '#0A2540' : '#E2E8F0',
    fontSize: 14, lineHeight: 1.55, whiteSpace: 'pre-wrap', wordBreak: 'break-word', flexShrink: 0,
  })

  return (
    <div role="dialog" aria-label="Lesson help" style={{ position: 'fixed', right: 12, bottom: 12, zIndex: 50, width: 'min(380px, calc(100vw - 24px))', height: 'min(540px, calc(100dvh - 24px))', background: '#0A1626', border: '1px solid #1F2937', borderRadius: 16, display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 16px 48px rgba(0,0,0,0.55)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '12px 14px', borderBottom: '1px solid #1F2937' }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ color: '#fff', fontWeight: 800, fontSize: 14 }}>Lesson helper</div>
          <div style={{ color: 'rgba(255,255,255,0.45)', fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{lessonTitle}</div>
        </div>
        <button onClick={() => setOpen(false)} aria-label="Close help" style={{ background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.6)', fontSize: 18, cursor: 'pointer' }}>✕</button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={bubble(false)}>Stuck? Tell me the step number and what you see on your screen.</div>
        {messages.map((m, i) => <div key={i} style={bubble(m.role === 'user')}>{m.content}</div>)}
        {busy && <div style={bubble(false)}>Thinking…</div>}
        {error && (
          <div style={{ ...bubble(false), background: 'rgba(220,38,38,0.15)', color: '#FCA5A5' }}>
            {error}
            {messages[messages.length - 1]?.role === 'user' && (
              <button onClick={() => send(messages)} style={{ display: 'block', marginTop: 8, background: '#FCA5A5', color: '#450A0A', border: 'none', borderRadius: 7, padding: '6px 14px', fontWeight: 800, fontSize: 12, cursor: 'pointer' }}>Try again</button>
            )}
          </div>
        )}
        <div ref={end} />
      </div>

      <div style={{ padding: 10, borderTop: '1px solid #1F2937' }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <textarea
            autoFocus
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit() } }}
            placeholder="Type your question"
            aria-label="Your question"
            maxLength={2000}
            rows={2}
            style={{ flex: 1, resize: 'none', background: '#111827', color: '#fff', border: '1px solid #1F2937', borderRadius: 10, padding: '9px 11px', fontSize: 16, fontFamily: 'inherit' }}
          />
          <button onClick={submit} disabled={busy || !input.trim()} style={{ background: '#5BCBF5', color: '#0A2540', border: 'none', borderRadius: 10, padding: '0 16px', fontWeight: 800, cursor: 'pointer', opacity: busy || !input.trim() ? 0.45 : 1 }}>Send</button>
        </div>
        <div style={{ marginTop: 6, fontSize: 10.5, color: 'rgba(255,255,255,0.4)' }}>Questions are saved so we can improve lessons. No borrower info or passwords.</div>
      </div>
    </div>
  )
}
