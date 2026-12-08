'use client'
import { useState, useRef, useEffect, useCallback } from 'react'
import { useApp } from '@/lib/appContext'

const C = {
  navy: '#0A2540', accent: '#5BCBF5', white: '#fff',
  bg: '#F4F6F8', border: '#E4E8EC', muted: '#6B7280',
  dim: '#374151', text: '#1F2937', green: '#16a34a',
}

interface Assistant {
  id: string; label: string; icon: string; description: string; starters: string[]
}

const ASSISTANTS: Assistant[] = [
  {
    id: 'la-sales-coach',
    label: 'LA Sales Coach',
    icon: '🎯',
    description: 'Sales call coaching using Phil M. Jones "Exactly What to Say" principles. Analyze transcripts, roleplay objections, sharpen your language.',
    starters: [
      'Coach me on handling rate objections',
      'What should I say when a client asks for my best rate?',
      "Let's roleplay a first call with a new lead",
      'Give me feedback on this sales call transcript',
    ],
  },
  {
    id: 'deal-desk',
    label: 'Better Jumbo & Non-Delegated Deal Desk',
    icon: '📋',
    description: 'Jumbo, Non-QM & non-delegated underwriting. Guideline-based eligibility answers with direct citations from uploaded investor guidelines.',
    starters: [
      'Compare Jumbo guidelines for a loan scenario',
      'What are the reserve requirements for Chase Jumbo?',
      'Review this scenario for guideline eligibility',
      'What are the DSCR requirements for a Non-QM loan?',
    ],
  },
  {
    id: 'appraisal-guru',
    label: 'Appraisal GURU',
    icon: '🏠',
    description: 'Certified appraisal strategy for challenging low valuations. Upload an appraisal and get a professional ROV rebuttal with FNMA/FHLMC compliance.',
    starters: [
      'Review this appraisal for missed value opportunities',
      'Help me write a Reconsideration of Value letter',
      'What comps should I challenge in this appraisal?',
      'Explain FNMA guidelines on comparable selection',
    ],
  },
]

interface Message { role: 'user' | 'assistant'; content: string }
interface ConvSummary { id: string; title: string; assistant_id: string; updated_at: string }

function TypingDots() {
  return (
    <div style={{ display: 'flex', gap: 4, alignItems: 'center', padding: '4px 0' }}>
      {[0, 1, 2].map(i => (
        <div key={i} style={{ width: 7, height: 7, borderRadius: '50%', background: C.muted, animation: 'bounce 1.2s infinite', animationDelay: `${i * 0.2}s` }} />
      ))}
      <style>{`@keyframes bounce{0%,80%,100%{transform:scale(0.6);opacity:0.4}40%{transform:scale(1);opacity:1}}`}</style>
    </div>
  )
}

function renderMarkdown(text: string): string {
  return text
    // Horizontal rules
    .replace(/^---+$/gm, '<hr style="border:none;border-top:1px solid #E4E8EC;margin:12px 0">')
    // H2/H3 headings
    .replace(/^### (.+)$/gm, '<h3 style="font-size:14px;font-weight:800;margin:14px 0 4px">$1</h3>')
    .replace(/^## (.+)$/gm, '<h2 style="font-size:15px;font-weight:800;margin:16px 0 6px">$1</h2>')
    // Bold+italic, bold, italic
    .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    // Checkmarks and bullets
    .replace(/^✓ (.+)$/gm, '<div style="display:flex;gap:8px;margin:3px 0"><span style="color:#16a34a;font-weight:700">✓</span><span>$1</span></div>')
    .replace(/^[•\-] (.+)$/gm, '<div style="display:flex;gap:8px;margin:3px 0"><span style="color:#6B7280">•</span><span>$1</span></div>')
    .replace(/^\d+\. (.+)$/gm, '<div style="margin:4px 0 4px 4px">$1</div>')
    // Blank lines to spacing
    .replace(/\n\n/g, '<div style="height:8px"></div>')
    .replace(/\n/g, '<br>')
}

function MessageBubble({ msg }: { msg: Message }) {
  const isUser = msg.role === 'user'
  return (
    <div style={{ display: 'flex', justifyContent: isUser ? 'flex-end' : 'flex-start', marginBottom: 12 }}>
      {!isUser && (
        <div style={{ width: 32, height: 32, borderRadius: '50%', background: C.navy, color: C.accent, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 800, flexShrink: 0, marginRight: 10, marginTop: 2 }}>AI</div>
      )}
      <div style={{
        maxWidth: '75%', padding: '12px 16px',
        borderRadius: isUser ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
        background: isUser ? C.navy : C.white,
        color: isUser ? '#fff' : C.text,
        fontSize: 14, lineHeight: 1.65,
        border: isUser ? 'none' : `1px solid ${C.border}`,
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
      }}
        {...(!isUser ? { dangerouslySetInnerHTML: { __html: renderMarkdown(msg.content) } } : {})}
      >
        {isUser ? msg.content : null}
      </div>
    </div>
  )
}

function groupByDate(convs: ConvSummary[]) {
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const yesterday = new Date(today); yesterday.setDate(yesterday.getDate() - 1)
  const weekAgo = new Date(today); weekAgo.setDate(weekAgo.getDate() - 7)
  const groups: { label: string; items: ConvSummary[] }[] = [
    { label: 'Today', items: [] },
    { label: 'Yesterday', items: [] },
    { label: 'Last 7 days', items: [] },
    { label: 'Older', items: [] },
  ]
  for (const c of convs) {
    const d = new Date(c.updated_at); d.setHours(0, 0, 0, 0)
    if (d >= today) groups[0].items.push(c)
    else if (d >= yesterday) groups[1].items.push(c)
    else if (d >= weekAgo) groups[2].items.push(c)
    else groups[3].items.push(c)
  }
  return groups.filter(g => g.items.length > 0)
}

export default function AiAssistant() {
  const { supabase, profile } = useApp()
  const isAdmin = profile?.role === 'admin'
  const [activeTab, setActiveTab] = useState(ASSISTANTS[0].id)
  const [messages, setMessages] = useState<Message[]>([])
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [transcript, setTranscript] = useState<string | null>(null)
  const [transcriptName, setTranscriptName] = useState<string | null>(null)
  const [showDocs, setShowDocs] = useState(false)
  const [docs, setDocs] = useState<any[]>([])
  const [docTitle, setDocTitle] = useState('')
  const [docContent, setDocContent] = useState('')
  const [uploadingDoc, setUploadingDoc] = useState(false)
  const [docMsg, setDocMsg] = useState('')
  const [seeding, setSeeding] = useState(false)
  const [seedMsg, setSeedMsg] = useState('')
  const [conversations, setConversations] = useState<ConvSummary[]>([])
  const [convLoading, setConvLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const docFileRef = useRef<HTMLInputElement>(null)

  const assistant = ASSISTANTS.find(a => a.id === activeTab)!

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, loading])

  const loadConversations = useCallback(async () => {
    setConvLoading(true)
    const res = await fetch(`/api/ai-conversations?assistantId=${activeTab}`)
    if (res.ok) setConversations(await res.json())
    setConvLoading(false)
  }, [activeTab])

  useEffect(() => { loadConversations() }, [loadConversations])

  async function loadConversation(id: string) {
    const res = await fetch(`/api/ai-conversations?id=${id}`)
    if (!res.ok) return
    const data = await res.json()
    setMessages((data.messages as Message[]) ?? [])
    setConversationId(id)
    setShowDocs(false)
  }

  function newChat() {
    setMessages([])
    setConversationId(null)
    setTranscript(null)
    setTranscriptName(null)
    setShowDocs(false)
  }

  async function deleteConversation(id: string, e: React.MouseEvent) {
    e.stopPropagation()
    await fetch(`/api/ai-conversations?id=${id}`, { method: 'DELETE' })
    if (conversationId === id) newChat()
    loadConversations()
  }

  async function loadDocs() {
    const res = await fetch(`/api/ai-documents?assistantId=${activeTab}`)
    if (res.ok) setDocs(await res.json())
  }

  useEffect(() => { if (showDocs) loadDocs() }, [showDocs, activeTab])

  async function seedKnowledgeBase() {
    setSeeding(true)
    setSeedMsg('Loading knowledge base files...')
    try {
      const dataRes = await fetch('/kb-seed-data.json')
      const allDocs: any[] = await dataRes.json()
      const toSeed = allDocs.filter(d => d.assistant_id === activeTab)
      setSeedMsg(`Uploading ${toSeed.length} documents in batches...`)
      const batchSize = 20
      let inserted = 0
      // First batch sends assistantId so the server clears old docs before inserting
      let isFirst = true
      for (let i = 0; i < toSeed.length; i += batchSize) {
        const batch = toSeed.slice(i, i + batchSize)
        const res = await fetch('/api/admin/seed-kb', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ docs: batch, assistantId: isFirst ? activeTab : undefined }),
        })
        isFirst = false
        const data = await res.json()
        if (!res.ok) { setSeedMsg(`Error: ${data.error}`); setSeeding(false); return }
        inserted += data.inserted
        setSeedMsg(`Uploaded ${inserted} of ${toSeed.length} documents...`)
      }
      setSeedMsg(`✓ Done! ${inserted} documents loaded.`)
      loadDocs()
    } catch (e: any) {
      setSeedMsg(`Error: ${e.message}`)
    }
    setSeeding(false)
  }

  async function send(text?: string) {
    const content = (text ?? input).trim()
    if (!content || loading) return
    setInput('')

    const userMsg: Message = { role: 'user', content }
    const nextMsgs = [...messages, userMsg]
    setMessages(nextMsgs)
    setLoading(true)

    try {
      const res = await fetch('/api/ai-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assistantId: activeTab, messages: nextMsgs, transcript, conversationId }),
      })
      const data = await res.json()
      if (data.reply) {
        setMessages([...nextMsgs, { role: 'assistant', content: data.reply }])
        if (data.conversationId && !conversationId) {
          setConversationId(data.conversationId)
          loadConversations()
        } else if (conversationId) {
          loadConversations()
        }
        setTranscript(null)
        setTranscriptName(null)
      } else {
        setMessages([...nextMsgs, { role: 'assistant', content: `Error: ${data.error || `HTTP ${res.status} — no reply returned`}` }])
      }
    } catch (err: any) {
      setMessages([...nextMsgs, { role: 'assistant', content: `Error: ${err?.message ?? 'Connection failed — check API key in Vercel env vars'}` }])
    }
    setLoading(false)
  }

  async function handleTranscriptFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setTranscriptName(file.name)

    if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
      setTranscript('__loading__')
      const form = new FormData()
      form.append('file', file)
      const res = await fetch('/api/extract-pdf', { method: 'POST', body: form })
      const data = await res.json()
      if (data.text) {
        setTranscript(data.text)
      } else {
        setTranscript(null)
        setTranscriptName(null)
        alert(`Could not read PDF: ${data.error}`)
      }
    } else {
      setTranscript(await file.text())
    }
    e.currentTarget.value = ''
  }

  function exportROV(content: string) {
    const html = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>Reconsideration of Value</title>
<style>
  body { font-family: Arial, sans-serif; max-width: 800px; margin: 40px auto; padding: 0 20px; color: #1F2937; line-height: 1.6; }
  h1 { color: #0A2540; border-bottom: 2px solid #5BCBF5; padding-bottom: 8px; }
  h2 { color: #0A2540; margin-top: 24px; }
  h3 { color: #374151; }
  strong { color: #0A2540; }
  pre { background: #F4F6F8; padding: 16px; border-radius: 8px; white-space: pre-wrap; }
  hr { border: none; border-top: 1px solid #E4E8EC; margin: 24px 0; }
  .footer { margin-top: 40px; font-size: 12px; color: #6B7280; }
</style>
</head>
<body>
<h1>Reconsideration of Value</h1>
<div>${content.replace(/\n/g, '<br>').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/## (.+)/g, '<h2>$1</h2>').replace(/### (.+)/g, '<h3>$1</h3>').replace(/---/g, '<hr>')}</div>
<div class="footer">Generated by NEO FinFree Appraisal GURU · ${new Date().toLocaleDateString()}</div>
</body>
</html>`
    const blob = new Blob([html], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ROV-${new Date().toISOString().slice(0, 10)}.html`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function handleDocFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setDocContent(await file.text())
    setDocTitle(file.name.replace(/\.[^.]+$/, ''))
    e.currentTarget.value = ''
  }

  async function uploadDoc() {
    if (!docTitle.trim() || !docContent.trim()) return
    setUploadingDoc(true); setDocMsg('')
    const res = await fetch('/api/ai-documents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: docTitle, content: docContent, assistantId: activeTab }),
    })
    if (res.ok) { setDocMsg('Document added!'); setDocTitle(''); setDocContent(''); loadDocs(); setTimeout(() => setDocMsg(''), 3000) }
    else { const d = await res.json(); setDocMsg('Error: ' + d.error) }
    setUploadingDoc(false)
  }

  async function deleteDoc(id: string) {
    await fetch(`/api/ai-documents?id=${id}`, { method: 'DELETE' })
    loadDocs()
  }

  const grouped = groupByDate(conversations)

  return (
    <div style={{ display: 'flex', height: '100vh', background: C.bg, fontFamily: "'Montserrat', system-ui, sans-serif", overflow: 'hidden' }}>

      {/* Left nav — assistant tabs */}
      <div style={{ width: 200, background: C.navy, display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
        <div style={{ padding: '20px 14px 12px' }}>
          <div style={{ fontSize: 10, fontWeight: 800, color: C.accent, letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 12 }}>Assistants</div>
          {ASSISTANTS.map(a => (
            <button key={a.id} onClick={() => { setActiveTab(a.id); newChat(); setShowDocs(false) }}
              style={{ width: '100%', textAlign: 'left', padding: '9px 10px', borderRadius: 8, background: activeTab === a.id && !showDocs ? 'rgba(91,203,245,0.15)' : 'transparent', border: activeTab === a.id && !showDocs ? '1px solid rgba(91,203,245,0.3)' : '1px solid transparent', cursor: 'pointer', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 16 }}>{a.icon}</span>
              <span style={{ fontSize: 12, fontWeight: 700, color: '#fff' }}>{a.label}</span>
            </button>
          ))}
        </div>
        {isAdmin && (
          <div style={{ padding: '0 14px', marginTop: 4 }}>
            <button onClick={() => setShowDocs(v => !v)}
              style={{ width: '100%', padding: '8px 10px', borderRadius: 8, background: showDocs ? 'rgba(91,203,245,0.15)' : 'transparent', border: '1px solid rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.6)', fontSize: 11, fontWeight: 700, cursor: 'pointer', textAlign: 'left' }}>
              📁 Manage Docs
            </button>
          </div>
        )}
        <div style={{ flex: 1 }} />
      </div>

      {/* Chat history panel */}
      <div style={{ width: 220, background: '#0d2d4a', display: 'flex', flexDirection: 'column', flexShrink: 0, borderRight: '1px solid rgba(255,255,255,0.08)' }}>
        <div style={{ padding: '20px 14px 10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 10, fontWeight: 800, color: 'rgba(255,255,255,0.4)', letterSpacing: '0.12em', textTransform: 'uppercase' }}>History</div>
          <button onClick={newChat}
            style={{ fontSize: 11, fontWeight: 700, color: C.accent, background: 'rgba(91,203,245,0.12)', border: '1px solid rgba(91,203,245,0.25)', borderRadius: 6, padding: '4px 10px', cursor: 'pointer' }}>
            + New
          </button>
        </div>
        <div style={{ flex: 1, overflow: 'auto', padding: '0 8px 16px' }}>
          {convLoading ? (
            <div style={{ padding: '20px 8px', fontSize: 12, color: 'rgba(255,255,255,0.3)', textAlign: 'center' }}>Loading…</div>
          ) : grouped.length === 0 ? (
            <div style={{ padding: '20px 8px', fontSize: 12, color: 'rgba(255,255,255,0.3)', textAlign: 'center', lineHeight: 1.5 }}>No conversations yet. Start chatting!</div>
          ) : (
            grouped.map(group => (
              <div key={group.label} style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: 'rgba(255,255,255,0.3)', letterSpacing: '0.08em', textTransform: 'uppercase', padding: '6px 8px 4px' }}>{group.label}</div>
                {group.items.map(c => (
                  <div key={c.id}
                    onClick={() => loadConversation(c.id)}
                    style={{ padding: '8px 10px', borderRadius: 8, cursor: 'pointer', background: conversationId === c.id ? 'rgba(91,203,245,0.15)' : 'transparent', border: conversationId === c.id ? '1px solid rgba(91,203,245,0.25)' : '1px solid transparent', marginBottom: 2, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 4 }}
                    onMouseEnter={e => { if (conversationId !== c.id) (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.05)' }}
                    onMouseLeave={e => { if (conversationId !== c.id) (e.currentTarget as HTMLElement).style.background = 'transparent' }}>
                    <div style={{ fontSize: 12, color: conversationId === c.id ? '#fff' : 'rgba(255,255,255,0.65)', lineHeight: 1.4, flex: 1, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' as any }}>
                      {c.title}
                    </div>
                    <button
                      onClick={e => deleteConversation(c.id, e)}
                      style={{ flexShrink: 0, background: 'none', border: 'none', color: 'rgba(255,255,255,0.25)', cursor: 'pointer', fontSize: 14, lineHeight: 1, padding: '1px 2px', marginTop: 1 }}
                      title="Delete">×</button>
                  </div>
                ))}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Main area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {showDocs && isAdmin ? (
          <div style={{ flex: 1, overflow: 'auto', padding: 32, maxWidth: 760 }}>
            <div style={{ fontWeight: 800, fontSize: 20, color: C.navy, marginBottom: 4 }}>Knowledge Base — {assistant.label}</div>
            <div style={{ fontSize: 13, color: C.muted, marginBottom: 24 }}>Upload documents, guidelines, or reference material for this assistant to use when answering questions.</div>
            <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 12, padding: 20, marginBottom: 20 }}>
              <div style={{ fontWeight: 700, fontSize: 14, color: C.navy, marginBottom: 14 }}>Add Document</div>
              <div style={{ marginBottom: 12 }}>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: C.dim, marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Title</label>
                <input value={docTitle} onChange={e => setDocTitle(e.target.value)} placeholder="e.g. Phil Jones Magic Words"
                  style={{ width: '100%', padding: '9px 12px', border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, outline: 'none', boxSizing: 'border-box' as const }} />
              </div>
              <div style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                  <label style={{ fontSize: 11, fontWeight: 700, color: C.dim, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Content</label>
                  <label style={{ fontSize: 12, color: C.accent, fontWeight: 700, cursor: 'pointer' }}>
                    ⬆ Upload file
                    <input ref={docFileRef} type="file" accept=".txt,.md,.docx" style={{ display: 'none' }} onChange={handleDocFile} />
                  </label>
                </div>
                <textarea value={docContent} onChange={e => setDocContent(e.target.value)} rows={5} placeholder="Paste document text or upload a file above…"
                  style={{ width: '100%', padding: '9px 12px', border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 13, resize: 'vertical', fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box' as const }} />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <button onClick={uploadDoc} disabled={uploadingDoc || !docTitle.trim() || !docContent.trim()}
                  style={{ background: C.navy, color: '#fff', border: 'none', borderRadius: 8, padding: '10px 22px', fontSize: 14, fontWeight: 700, cursor: 'pointer', opacity: uploadingDoc ? 0.6 : 1 }}>
                  {uploadingDoc ? 'Adding…' : 'Add to Knowledge Base'}
                </button>
                {docMsg && <span style={{ fontSize: 13, color: docMsg.startsWith('Error') ? '#dc2626' : C.green, fontWeight: 600 }}>{docMsg}</span>}
              </div>
            </div>
            {(activeTab === 'la-sales-coach' || activeTab === 'deal-desk') && isAdmin && !seeding && (
            <div style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: 12, padding: 20, marginBottom: 20 }}>
              <div style={{ fontWeight: 800, fontSize: 15, color: C.navy, marginBottom: 6 }}>
                {docs.length === 0 ? 'Load Knowledge Base' : `Reload Knowledge Base (${docs.length} docs loaded)`}
              </div>
              <div style={{ fontSize: 13, color: C.dim, marginBottom: 16, lineHeight: 1.6 }}>
                {activeTab === 'deal-desk'
                  ? `${docs.length === 0 ? '238' : 'All'} investor guideline chunks — Chase, Citi, PennyMac, Truist, Onslow Bay, MAXEX, TheLoanStore DSCR/NQM, and more. Replaces existing docs.`
                  : '200 documents — Discipline 1–5 transcripts, podcast episodes, success scripts, and Exactly What to Say. Replaces existing docs.'}
              </div>
              <button onClick={seedKnowledgeBase}
                style={{ background: C.navy, color: '#fff', border: 'none', borderRadius: 8, padding: '10px 24px', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>
                {docs.length === 0 ? 'Load Knowledge Base' : 'Reload Knowledge Base'}
              </button>
            </div>
          )}
          {seeding && (
            <div style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: 12, padding: 20, marginBottom: 20 }}>
              <div style={{ fontSize: 14, color: C.navy, fontWeight: 600 }}>{seedMsg}</div>
              <div style={{ marginTop: 10, height: 4, background: '#BFDBFE', borderRadius: 2 }}>
                <div style={{ height: '100%', background: C.navy, borderRadius: 2, width: seedMsg.includes('of') ? `${Math.round(parseInt(seedMsg) / 200 * 100)}%` : '10%', transition: 'width 0.3s' }} />
              </div>
            </div>
          )}
          {seedMsg && !seeding && seedMsg.startsWith('✓') && (
            <div style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: 10, padding: '12px 16px', marginBottom: 16, fontSize: 14, color: C.green, fontWeight: 600 }}>{seedMsg}</div>
          )}
          {docs.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {docs.map((d: any) => (
                  <div key={d.id} style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 10, padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14, color: C.navy }}>{d.title}</div>
                      <div style={{ fontSize: 12, color: C.muted }}>{new Date(d.created_at).toLocaleDateString()}</div>
                    </div>
                    <button onClick={() => deleteDoc(d.id)} style={{ background: 'none', border: `1px solid #FCA5A5`, color: '#dc2626', borderRadius: 6, padding: '5px 12px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>Remove</button>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '32px 0', color: C.muted, fontSize: 14 }}>No documents yet — add one above.</div>
            )}
          </div>
        ) : (
          <>
            {/* Header */}
            <div style={{ background: C.white, borderBottom: `1px solid ${C.border}`, padding: '14px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 22 }}>{assistant.icon}</span>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 16, color: C.navy }}>{assistant.label}</div>
                  <div style={{ fontSize: 12, color: C.muted }}>{assistant.description}</div>
                </div>
              </div>
              {messages.length > 0 && (
                <button onClick={newChat} style={{ fontSize: 12, color: C.muted, background: 'none', border: `1px solid ${C.border}`, borderRadius: 6, padding: '5px 12px', cursor: 'pointer', fontWeight: 600 }}>
                  + New chat
                </button>
              )}
            </div>

            {/* Messages */}
            <div style={{ flex: 1, overflow: 'auto', padding: '24px 24px 8px' }}>
              {messages.length === 0 ? (
                <div style={{ maxWidth: 520, margin: '32px auto 0' }}>
                  <div style={{ textAlign: 'center', marginBottom: 24 }}>
                    <div style={{ fontSize: 44, marginBottom: 8 }}>{assistant.icon}</div>
                    <div style={{ fontWeight: 800, fontSize: 18, color: C.navy, marginBottom: 6 }}>{assistant.label}</div>
                    <div style={{ fontSize: 14, color: C.muted, lineHeight: 1.6 }}>{assistant.description}</div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    {assistant.starters.map((s, i) => (
                      <button key={i} onClick={() => send(s)}
                        style={{ padding: '12px 14px', background: C.white, border: `1px solid ${C.border}`, borderRadius: 10, textAlign: 'left', fontSize: 13, color: C.dim, cursor: 'pointer', lineHeight: 1.4, fontFamily: 'inherit' }}>
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  {messages.map((m, i) => (
                    <div key={i}>
                      <MessageBubble msg={m} />
                      {m.role === 'assistant' && activeTab === 'appraisal-guru' && i === messages.length - 1 && (
                        <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: 8, paddingLeft: 42 }}>
                          <button onClick={() => exportROV(m.content)}
                            style={{ fontSize: 12, fontWeight: 700, color: C.navy, background: 'none', border: `1px solid ${C.border}`, borderRadius: 6, padding: '5px 12px', cursor: 'pointer' }}>
                            ⬇ Export as ROV Document
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                  {loading && (
                    <div style={{ display: 'flex', alignItems: 'flex-start', marginBottom: 12 }}>
                      <div style={{ width: 32, height: 32, borderRadius: '50%', background: C.navy, color: C.accent, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 800, flexShrink: 0, marginRight: 10, marginTop: 2 }}>AI</div>
                      <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: '18px 18px 18px 4px', padding: '12px 16px' }}><TypingDots /></div>
                    </div>
                  )}
                  <div ref={bottomRef} />
                </>
              )}
            </div>

            {/* Input */}
            <div style={{ padding: '12px 24px 20px', background: C.white, borderTop: `1px solid ${C.border}`, flexShrink: 0 }}>
              {transcriptName && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, padding: '8px 12px', background: 'rgba(91,203,245,0.1)', borderRadius: 8, border: '1px solid rgba(91,203,245,0.3)' }}>
                  <span style={{ fontSize: 14 }}>📄</span>
                  <span style={{ fontSize: 13, color: C.navy, fontWeight: 600 }}>
                    {transcript === '__loading__' ? `Extracting ${transcriptName}…` : transcriptName}
                  </span>
                  {transcript !== '__loading__' && (
                    <button onClick={() => { setTranscript(null); setTranscriptName(null) }} style={{ marginLeft: 'auto', background: 'none', border: 'none', color: C.muted, cursor: 'pointer', fontSize: 16, lineHeight: 1 }}>×</button>
                  )}
                </div>
              )}
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
                <label title="Upload call transcript" style={{ flexShrink: 0, width: 40, height: 40, borderRadius: 10, border: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 18, background: C.bg }}>
                  📎
                  <input ref={fileRef} type="file" accept=".txt,.doc,.docx,.pdf" style={{ display: 'none' }} onChange={handleTranscriptFile} />
                </label>
                <textarea value={input} onChange={e => setInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
                  placeholder={transcriptName ? 'Ask for feedback on the transcript…' : 'Ask a question or upload a call transcript…'}
                  rows={1}
                  style={{ flex: 1, padding: '10px 14px', border: `1.5px solid ${C.border}`, borderRadius: 12, fontSize: 14, fontFamily: 'inherit', outline: 'none', resize: 'none', maxHeight: 120, overflowY: 'auto', lineHeight: 1.5, color: C.text }}
                  onInput={e => { const t = e.currentTarget; t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 120) + 'px' }} />
                <button onClick={() => send()} disabled={!input.trim() || loading || transcript === '__loading__'}
                  style={{ flexShrink: 0, width: 40, height: 40, borderRadius: 10, background: input.trim() && !loading && transcript !== '__loading__' ? C.navy : C.border, border: 'none', color: '#fff', fontSize: 18, cursor: input.trim() && !loading && transcript !== '__loading__' ? 'pointer' : 'default', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  ↑
                </button>
              </div>
              <div style={{ fontSize: 11, color: C.muted, marginTop: 8, textAlign: 'center' }}>
                Answers based on NEO's internal knowledge base only · Enter to send, Shift+Enter for new line
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
