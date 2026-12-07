'use client'
import { useState, useRef, useEffect } from 'react'
import { useApp } from '@/lib/appContext'

const C = {
  navy: '#0A2540', accent: '#5BCBF5', white: '#fff',
  bg: '#F4F6F8', border: '#E4E8EC', muted: '#6B7280',
  dim: '#374151', text: '#1F2937', green: '#16a34a',
}

interface Assistant {
  id: string
  label: string
  icon: string
  description: string
  starters: string[]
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
]

interface Message {
  role: 'user' | 'assistant'
  content: string
}

function TypingDots() {
  return (
    <div style={{ display: 'flex', gap: 4, alignItems: 'center', padding: '4px 0' }}>
      {[0, 1, 2].map(i => (
        <div key={i} style={{
          width: 7, height: 7, borderRadius: '50%', background: C.muted,
          animation: 'bounce 1.2s infinite',
          animationDelay: `${i * 0.2}s`,
        }} />
      ))}
      <style>{`@keyframes bounce { 0%,80%,100%{transform:scale(0.6);opacity:0.4} 40%{transform:scale(1);opacity:1} }`}</style>
    </div>
  )
}

function MessageBubble({ msg }: { msg: Message }) {
  const isUser = msg.role === 'user'
  return (
    <div style={{ display: 'flex', justifyContent: isUser ? 'flex-end' : 'flex-start', marginBottom: 12 }}>
      {!isUser && (
        <div style={{ width: 32, height: 32, borderRadius: '50%', background: C.navy, color: C.accent, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 800, flexShrink: 0, marginRight: 10, marginTop: 2 }}>
          AI
        </div>
      )}
      <div style={{
        maxWidth: '75%',
        padding: '12px 16px',
        borderRadius: isUser ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
        background: isUser ? C.navy : C.white,
        color: isUser ? '#fff' : C.text,
        fontSize: 14,
        lineHeight: 1.65,
        border: isUser ? 'none' : `1px solid ${C.border}`,
        whiteSpace: 'pre-wrap',
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
      }}>
        {msg.content}
      </div>
    </div>
  )
}

export default function AiAssistant() {
  const { supabase, profile } = useApp()
  const [activeTab, setActiveTab] = useState(ASSISTANTS[0].id)
  const [messages, setMessages] = useState<Record<string, Message[]>>({})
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
  const bottomRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const docFileRef = useRef<HTMLInputElement>(null)

  const assistant = ASSISTANTS.find(a => a.id === activeTab)!
  const threadMessages = messages[activeTab] ?? []

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function loadDocs() {
    const res = await fetch(`/api/ai-documents?assistantId=${activeTab}`)
    if (res.ok) setDocs(await res.json())
  }

  useEffect(() => { if (showDocs) loadDocs() }, [showDocs, activeTab])

  async function send(text?: string) {
    const content = (text ?? input).trim()
    if (!content || loading) return
    setInput('')

    const userMsg: Message = { role: 'user', content }
    const prevMsgs = messages[activeTab] ?? []
    const nextMsgs = [...prevMsgs, userMsg]
    setMessages(m => ({ ...m, [activeTab]: nextMsgs }))
    setLoading(true)

    try {
      const res = await fetch('/api/ai-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assistantId: activeTab,
          messages: nextMsgs,
          transcript,
        }),
      })
      const data = await res.json()
      if (data.reply) {
        setMessages(m => ({ ...m, [activeTab]: [...nextMsgs, { role: 'assistant', content: data.reply }] }))
        // Clear transcript after first use
        setTranscript(null)
        setTranscriptName(null)
      } else {
        setMessages(m => ({ ...m, [activeTab]: [...nextMsgs, { role: 'assistant', content: `Error: ${data.error ?? 'Something went wrong'}` }] }))
      }
    } catch (e: any) {
      setMessages(m => ({ ...m, [activeTab]: [...nextMsgs, { role: 'assistant', content: 'Connection error. Please try again.' }] }))
    }
    setLoading(false)
  }

  async function handleTranscriptFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const text = await file.text()
    setTranscript(text)
    setTranscriptName(file.name)
    e.currentTarget.value = ''
  }

  async function handleDocFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const text = await file.text()
    setDocContent(text)
    setDocTitle(file.name.replace(/\.[^.]+$/, ''))
    e.currentTarget.value = ''
  }

  async function uploadDoc() {
    if (!docTitle.trim() || !docContent.trim()) return
    setUploadingDoc(true)
    setDocMsg('')
    const res = await fetch('/api/ai-documents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: docTitle, content: docContent, assistantId: activeTab }),
    })
    if (res.ok) {
      setDocMsg('Document added!')
      setDocTitle('')
      setDocContent('')
      loadDocs()
      setTimeout(() => setDocMsg(''), 3000)
    } else {
      const d = await res.json()
      setDocMsg('Error: ' + d.error)
    }
    setUploadingDoc(false)
  }

  async function deleteDoc(id: string) {
    await fetch(`/api/ai-documents?id=${id}`, { method: 'DELETE' })
    loadDocs()
  }

  function clearChat() {
    setMessages(m => ({ ...m, [activeTab]: [] }))
    setTranscript(null)
    setTranscriptName(null)
  }

  return (
    <div style={{ display: 'flex', height: '100vh', background: C.bg, fontFamily: "'Montserrat', system-ui, sans-serif", overflow: 'hidden' }}>

      {/* Left sidebar — tabs */}
      <div style={{ width: 220, background: C.navy, display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
        <div style={{ padding: '24px 16px 16px' }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: C.accent, letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 16 }}>
            AI Assistants
          </div>
          {ASSISTANTS.map(a => (
            <button
              key={a.id}
              onClick={() => { setActiveTab(a.id); setShowDocs(false) }}
              style={{
                width: '100%', textAlign: 'left', padding: '10px 12px', borderRadius: 8,
                background: activeTab === a.id && !showDocs ? 'rgba(91,203,245,0.15)' : 'transparent',
                border: activeTab === a.id && !showDocs ? '1px solid rgba(91,203,245,0.3)' : '1px solid transparent',
                cursor: 'pointer', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 10,
              }}>
              <span style={{ fontSize: 18 }}>{a.icon}</span>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>{a.label}</div>
              </div>
            </button>
          ))}
        </div>

        <div style={{ marginTop: 'auto', padding: '12px 16px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          <button
            onClick={() => setShowDocs(v => !v)}
            style={{ width: '100%', padding: '8px 12px', borderRadius: 8, background: showDocs ? 'rgba(91,203,245,0.15)' : 'transparent', border: '1px solid rgba(255,255,255,0.15)', color: 'rgba(255,255,255,0.7)', fontSize: 12, fontWeight: 700, cursor: 'pointer', textAlign: 'left' }}>
            📁 Manage Docs
          </button>
        </div>
      </div>

      {/* Main area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

        {showDocs ? (
          /* Doc management panel */
          <div style={{ flex: 1, overflow: 'auto', padding: 32, maxWidth: 760 }}>
            <div style={{ fontWeight: 800, fontSize: 20, color: C.navy, marginBottom: 4 }}>Knowledge Base — {assistant.label}</div>
            <div style={{ fontSize: 13, color: C.muted, marginBottom: 24 }}>Upload documents, guidelines, or reference material for this assistant to use when answering questions.</div>

            {/* Upload form */}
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
                <textarea value={docContent} onChange={e => setDocContent(e.target.value)} rows={5} placeholder="Paste document text or upload a file above..."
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

            {/* Doc list */}
            {docs.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {docs.map((d: any) => (
                  <div key={d.id} style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 10, padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14, color: C.navy }}>{d.title}</div>
                      <div style={{ fontSize: 12, color: C.muted }}>{new Date(d.created_at).toLocaleDateString()}</div>
                    </div>
                    <button onClick={() => deleteDoc(d.id)}
                      style={{ background: 'none', border: `1px solid #FCA5A5`, color: '#dc2626', borderRadius: 6, padding: '5px 12px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '32px 0', color: C.muted, fontSize: 14 }}>No documents yet — add one above.</div>
            )}
          </div>
        ) : (
          <>
            {/* Chat header */}
            <div style={{ background: C.white, borderBottom: `1px solid ${C.border}`, padding: '16px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 24 }}>{assistant.icon}</span>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 17, color: C.navy }}>{assistant.label}</div>
                  <div style={{ fontSize: 12, color: C.muted }}>{assistant.description}</div>
                </div>
              </div>
              {threadMessages.length > 0 && (
                <button onClick={clearChat} style={{ fontSize: 12, color: C.muted, background: 'none', border: `1px solid ${C.border}`, borderRadius: 6, padding: '5px 12px', cursor: 'pointer', fontWeight: 600 }}>
                  Clear chat
                </button>
              )}
            </div>

            {/* Messages */}
            <div style={{ flex: 1, overflow: 'auto', padding: '24px 24px 8px' }}>
              {threadMessages.length === 0 ? (
                <div style={{ maxWidth: 560, margin: '32px auto 0' }}>
                  <div style={{ textAlign: 'center', marginBottom: 28 }}>
                    <div style={{ fontSize: 48, marginBottom: 8 }}>{assistant.icon}</div>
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
                  {threadMessages.map((m, i) => <MessageBubble key={i} msg={m} />)}
                  {loading && (
                    <div style={{ display: 'flex', alignItems: 'flex-start', marginBottom: 12 }}>
                      <div style={{ width: 32, height: 32, borderRadius: '50%', background: C.navy, color: C.accent, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 800, flexShrink: 0, marginRight: 10, marginTop: 2 }}>AI</div>
                      <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: '18px 18px 18px 4px', padding: '12px 16px' }}>
                        <TypingDots />
                      </div>
                    </div>
                  )}
                  <div ref={bottomRef} />
                </>
              )}
            </div>

            {/* Input area */}
            <div style={{ padding: '12px 24px 20px', background: C.white, borderTop: `1px solid ${C.border}`, flexShrink: 0 }}>
              {/* Transcript attachment indicator */}
              {transcriptName && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, padding: '8px 12px', background: 'rgba(91,203,245,0.1)', borderRadius: 8, border: `1px solid rgba(91,203,245,0.3)` }}>
                  <span style={{ fontSize: 14 }}>📄</span>
                  <span style={{ fontSize: 13, color: C.navy, fontWeight: 600 }}>{transcriptName}</span>
                  <button onClick={() => { setTranscript(null); setTranscriptName(null) }}
                    style={{ marginLeft: 'auto', background: 'none', border: 'none', color: C.muted, cursor: 'pointer', fontSize: 16, lineHeight: 1 }}>×</button>
                </div>
              )}

              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
                {/* Transcript upload */}
                <label title="Upload call transcript" style={{ flexShrink: 0, width: 40, height: 40, borderRadius: 10, border: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 18, background: C.bg }}>
                  📎
                  <input ref={fileRef} type="file" accept=".txt,.doc,.docx,.pdf" style={{ display: 'none' }} onChange={handleTranscriptFile} />
                </label>

                <textarea
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
                  placeholder={transcriptName ? 'Ask for feedback on the transcript, or type your message…' : 'Ask a question or upload a call transcript…'}
                  rows={1}
                  style={{
                    flex: 1, padding: '10px 14px', border: `1.5px solid ${C.border}`, borderRadius: 12,
                    fontSize: 14, fontFamily: 'inherit', outline: 'none', resize: 'none',
                    maxHeight: 120, overflowY: 'auto', lineHeight: 1.5, color: C.text,
                  }}
                  onInput={e => {
                    const t = e.currentTarget
                    t.style.height = 'auto'
                    t.style.height = Math.min(t.scrollHeight, 120) + 'px'
                  }}
                />

                <button
                  onClick={() => send()}
                  disabled={!input.trim() || loading}
                  style={{
                    flexShrink: 0, width: 40, height: 40, borderRadius: 10,
                    background: input.trim() && !loading ? C.navy : C.border,
                    border: 'none', color: '#fff', fontSize: 18, cursor: input.trim() && !loading ? 'pointer' : 'default',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                  ↑
                </button>
              </div>
              <div style={{ fontSize: 11, color: C.muted, marginTop: 8, textAlign: 'center' }}>
                Answers are based on NEO's internal knowledge base only · Enter to send, Shift+Enter for new line
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
