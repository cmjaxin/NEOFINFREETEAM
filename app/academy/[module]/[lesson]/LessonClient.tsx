'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { APPS, PLUGINS, PLUGIN_HOWTO, TINMAN_PLUGIN, overview } from '@/lib/academy'
import type { AcademyLesson, AcademyModule, StepBlock } from '@/lib/academy'
import Link from 'next/link'
import HelpChat from './HelpChat'
import Md from '../../Md'

const C = {
  navy: '#0A2540', cyan: '#5BCBF5', border: 'rgba(255,255,255,0.08)',
  muted: 'rgba(255,255,255,0.4)', bg: '#0D1B2A', green: '#16a34a',
  text: '#E2E8F0', white: '#fff', card: '#111827', cardBorder: '#1F2937',
}

const WEEK_ACCENT: Record<number, string> = {
  0: '#5BCBF5',
  1: '#5BCBF5',
  2: '#818CF8',
  3: '#34D399',
  4: '#5BCBF5',
  5: '#818CF8',
  6: '#34D399',
  7: '#818CF8',
  8: '#FBBF24',
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      onClick={async () => {
        await navigator.clipboard.writeText(text)
        setCopied(true)
        setTimeout(() => setCopied(false), 2500)
      }}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 8,
        background: copied ? C.green : C.cyan,
        color: copied ? C.white : C.navy,
        border: 'none', borderRadius: 8, padding: '10px 22px',
        fontSize: 13, fontWeight: 800, cursor: 'pointer', transition: 'background 0.2s',
      }}
    >
      {copied ? '✓ Copied' : '⎘ Copy Prompt'}
    </button>
  )
}

function ExampleBox({ title, text }: { title: string; text: string }) {
  return (
    <div style={{ border: '1px dashed rgba(255,255,255,0.3)', borderRadius: 12, padding: '16px 20px', margin: '14px 0 28px' }}>
      <div style={{ fontSize: 11, fontWeight: 800, color: '#FBBF24', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>Fictional example, not real data</div>
      <div style={{ fontSize: 13, fontWeight: 700, color: C.text, marginBottom: 6 }}>{title}</div>
      <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.65)', lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>{text}</div>
    </div>
  )
}

const SETUP_LINK = '/academy/week-1-foundation/build-your-ai-email-assistant#set-up-routine'

// Turns web addresses and the name of the routine setup block into links.
function Linked({ text, accent }: { text: string; accent: string }) {
  return (
    <>
      {text.split(/(https:\/\/[^\s"')]*[^\s"').,]|"If Dot says it can't, do this: set up a routine by hand")/g).map((part, i) =>
        part.startsWith('https://') ? <a key={i} href={part} target="_blank" rel="noopener noreferrer" style={{ color: accent }}>{part}</a>
          : part === `"If Dot says it can't, do this: set up a routine by hand"` ? <a key={i} href={SETUP_LINK} style={{ color: accent }}>{part}</a>
          : part
      )}
    </>
  )
}

function LessonSection({ section, accent }: { section: NonNullable<AcademyLesson['sections']>[number]; accent: string }) {
  const body = { fontSize: 14.5, color: C.text, lineHeight: 1.75, whiteSpace: 'pre-line' as const, margin: 0 }
  return (
    <div id={section.anchor} style={{ border: `1px solid ${C.cardBorder}`, background: C.card, borderRadius: 14, padding: '20px 22px', margin: '0 0 32px', scrollMarginTop: 90 }}>
      <h2 style={{ fontSize: 18, fontWeight: 800, color: C.white, margin: '0 0 12px' }}>{section.title}</h2>
      <p style={body}><Linked text={section.text} accent={accent} /></p>
      {section.table && (
        <div style={{ overflowX: 'auto', margin: '14px 0' }}>
          <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 13, color: C.text }}>
            <tbody>
              {section.table.map((row, r) => (
                <tr key={r}>{row.map((cell, c) => (
                  <td key={c} style={{ border: `1px solid ${C.cardBorder}`, padding: '8px 10px', verticalAlign: 'top', fontWeight: r === 0 ? 800 : 400 }}>{cell}</td>
                ))}</tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {section.after && <p style={body}><Linked text={section.after} accent={accent} /></p>}
    </div>
  )
}

function Bulleted({ text }: { text: string }) {
  const style = { fontSize: 15, color: C.text, lineHeight: 1.75, margin: 0 }
  const groups: { bullet: boolean; lines: string[] }[] = []
  for (const line of text.split('\n').filter(l => l.trim())) {
    const bullet = line.trim().startsWith('•')
    const clean = bullet ? line.trim().slice(1).trim() : line
    const last = groups[groups.length - 1]
    if (last && last.bullet === bullet) last.lines.push(clean)
    else groups.push({ bullet, lines: [clean] })
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {groups.map((g, i) => g.bullet
        ? <ul key={i} style={{ ...style, paddingLeft: 22, listStyle: 'disc' }}>{g.lines.map(l => <li key={l} style={{ marginBottom: 6 }}>{l}</li>)}</ul>
        : <p key={i} style={{ ...style, whiteSpace: 'pre-line' }}>{g.lines.join('\n')}</p>)}
    </div>
  )
}

function PluginList({ accent }: { accent: string }) {
  return (
    <details style={{ border: `1px solid ${C.cardBorder}`, background: C.card, borderRadius: 12, padding: '14px 18px', margin: '14px 0 24px' }}>
      <summary style={{ cursor: 'pointer', fontSize: 14, fontWeight: 800, color: accent }}>Plugins: links and how to install</summary>
      <div style={{ fontSize: 14, color: C.text, lineHeight: 1.7, marginTop: 12 }}>
        <strong>How to install and use</strong>
        <ol style={{ margin: '6px 0 16px', paddingLeft: 20 }}>{PLUGIN_HOWTO.map(s => <li key={s}>{s}</li>)}</ol>
        <strong>The 8 plugins</strong>
        <ul style={{ margin: '6px 0 16px', paddingLeft: 20 }}>
          {PLUGINS.map(p => <li key={p.url}><a href={p.url} target="_blank" rel="noopener noreferrer" style={{ color: accent }}>{p.name}</a></li>)}
        </ul>
        <strong>Loan file tool</strong>
        <ul style={{ margin: '6px 0 0', paddingLeft: 20 }}>
          <li><a href={TINMAN_PLUGIN.url} target="_blank" rel="noopener noreferrer" style={{ color: accent }}>{TINMAN_PLUGIN.name}</a></li>
        </ul>
      </div>
    </details>
  )
}

function AppList({ accent }: { accent: string }) {
  return (
    <div style={{ margin: '14px 0' }}>
      {APPS.map(a => (
        <details key={a.name} style={{ border: `1px solid ${C.cardBorder}`, background: C.card, borderRadius: 10, padding: '10px 16px', marginBottom: 8 }}>
          <summary style={{ cursor: 'pointer', fontSize: 14, fontWeight: 800, color: accent }}>{a.name}</summary>
          <div style={{ fontSize: 14, color: C.text, lineHeight: 1.7, marginTop: 10 }}>
            <strong>Why connect it:</strong> {a.why}
            <ol style={{ margin: '8px 0 12px', paddingLeft: 20 }}>
              <li>In ChatGPT, go to Settings &gt; Plugins (or Apps) and search for {a.find}.</li>
              <li>Click Install plugin or + Connect, then sign in with your work account.</li>
              <li>Open your Dot and paste the test below.</li>
            </ol>
            <CopyButton text={`Use ${a.find} and list my 3 most recent items. Only read. Do not change, send, share or delete anything.`} />
          </div>
        </details>
      ))}
    </div>
  )
}

function StepExtra({ block, accent }: { block: StepBlock; accent: string }) {
  if (block.type === 'image') return (
    <a href={block.src} target="_blank" rel="noopener noreferrer" style={{ display: 'block', marginTop: 14 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={block.src} alt={block.alt} loading="lazy" style={{ width: '100%', borderRadius: 8, border: '1px solid rgba(255,255,255,0.08)', cursor: 'zoom-in', display: 'block' }} />
    </a>
  )
  if (block.type === 'plugins') return <PluginList accent={accent} />
  if (block.type === 'apps') return <AppList accent={accent} />
  if (block.type === 'text') return <p style={{ fontSize: 14.5, lineHeight: 1.7, color: C.text, whiteSpace: 'pre-line' }}>{block.text}</p>
  if (block.type === 'example') return <ExampleBox title={block.title} text={block.text} />
  if (block.type === 'note') return (
    <div style={{ borderLeft: `3px solid ${accent}`, padding: '4px 14px', margin: '14px 0', fontSize: 13.5, color: C.text, lineHeight: 1.6 }}>
      <strong>{block.title}</strong><br />{block.text}
    </div>
  )
  return (
    <div style={{ background: '#060F1A', border: `1px solid ${C.border}`, borderRadius: 16, padding: 20, margin: '14px 0' }}>
      <div style={{ fontSize: 14, fontWeight: 800, color: C.white, marginBottom: 12 }}>{block.title}</div>
      <div style={{ fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace', fontSize: 13, color: '#A5B4FC', lineHeight: 1.75, whiteSpace: 'pre-wrap', wordBreak: 'break-word', marginBottom: 16 }}>{block.text}</div>
      <CopyButton text={block.text} />
    </div>
  )
}

interface Props {
  lesson: AcademyLesson
  mod: AcademyModule
  moduleLessons: AcademyLesson[]
  completedIds: string[]
  next: AcademyLesson | null
  prev: AcademyLesson | null
  stepNumber: number
  totalSteps: number
  initialProgress: { status: string; checklist: Record<string, boolean> } | null
  userId: string
}

export default function LessonClient({ lesson, mod, moduleLessons, completedIds: initialCompleted, next, prev, stepNumber, totalSteps, initialProgress, userId }: Props) {
  const router = useRouter()
  const [checklist, setChecklist] = useState<Record<string, boolean>>(initialProgress?.checklist ?? {})
  const [status, setStatus] = useState(initialProgress?.status ?? 'not_started')
  const [saving, setSaving] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const [completedSteps, setCompletedSteps] = useState<Record<number, boolean>>({})
  const completedSet = new Set(initialCompleted)
  const accent = WEEK_ACCENT[mod.position] ?? C.cyan
  const allRequired = lesson.checklist.filter(c => c.required)
  const allChecked = allRequired.every(c => checklist[c.key])
  const isCompleted = status === 'completed'
  const pct = Math.round((stepNumber / totalSteps) * 100)

  async function saveProgress(newChecklist: Record<string, boolean>, newStatus?: string) {
    setSaving(true)
    const sb = createClient()
    const finalStatus = newStatus ?? (Object.values(newChecklist).some(Boolean) ? 'started' : 'not_started')
    await sb.from('academy_progress').upsert({
      user_id: userId,
      lesson_id: lesson.id,
      status: finalStatus,
      checklist: newChecklist,
      ...(finalStatus === 'completed' ? { completed_at: new Date().toISOString() } : {}),
    }, { onConflict: 'user_id,lesson_id' })
    setStatus(finalStatus)
    setSaving(false)
  }

  async function toggleCheck(key: string) {
    const updated = { ...checklist, [key]: !checklist[key] }
    setChecklist(updated)
    await saveProgress(updated)
  }

  async function markCompleteAndNext() {
    if (!allChecked) return
    await saveProgress({ ...checklist }, 'completed')
    if (next) router.push(`/academy/${next.module_slug}/${next.slug}`)
    else router.push('/academy')
  }

  // Each prompt card sits under the step that uses it (lesson.prompt_steps).
  const placed = (key: string) => lesson.prompt_steps?.[key] !== undefined

  function leadCard() {
    return lesson.lead_prompt ? <StepExtra block={{ type: 'prompt', ...lesson.lead_prompt }} accent={accent} /> : null
  }

  function mainCard() {
    if (!lesson.prompt_template) return null
    return (
      <div style={{ background: '#060F1A', border: `1px solid ${C.border}`, borderRadius: 16, overflow: 'hidden', margin: '14px 0' }}>
        <div style={{ padding: '16px 20px', borderBottom: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: accent, textTransform: 'uppercase', letterSpacing: '0.1em' }}>Your Prompt</div>
          <span style={{ fontSize: 14, fontWeight: 700, color: C.white, textAlign: 'right' }}>{lesson.prompt_label ?? 'Paste into Dot'}</span>
        </div>
        <div style={{ padding: '20px', fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace', fontSize: 13, color: '#A5B4FC', lineHeight: 1.75, whiteSpace: 'pre-wrap', wordBreak: 'break-word', maxHeight: 320, overflowY: 'auto' }}>
          {lesson.prompt_template}
        </div>
        <div style={{ padding: '0 20px 20px' }}>
          <CopyButton text={lesson.prompt_template} />
        </div>
      </div>
    )
  }

  function extraCard(p: NonNullable<AcademyLesson['extra_prompts']>[number]) {
    const card = (
      <div style={{ background: '#060F1A', border: `1px solid ${C.border}`, borderRadius: 16, overflow: 'hidden', margin: '14px 0' }}>
        <div style={{ padding: '16px 20px', borderBottom: `1px solid ${C.border}`, fontSize: 14, fontWeight: 800, color: C.white }}>{p.title}</div>
        <div style={{ padding: 20, fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace', fontSize: 13, color: '#A5B4FC', lineHeight: 1.75, whiteSpace: 'pre-wrap', wordBreak: 'break-word', maxHeight: 320, overflowY: 'auto' }}>
          {p.text}
        </div>
        <div style={{ padding: '0 20px 20px' }}>
          <CopyButton text={p.text} />
        </div>
      </div>
    )
    return p.optional || p.by_hand ? (
      <details key={p.title} style={{ margin: '14px 0' }}>
        <summary style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)', cursor: 'pointer' }}>{p.by_hand ? "Only if Dot can't set it up: " : 'Optional: '}{p.title}</summary>
        {card}
      </details>
    ) : <div key={p.title}>{card}</div>
  }

  return (
    <div style={{ minHeight: '100vh', background: C.bg, fontFamily: 'system-ui, -apple-system, sans-serif', display: 'flex', flexDirection: 'column' }}>

      {/* Top bar */}
      <div style={{ background: '#060F1A', borderBottom: `1px solid ${C.border}`, flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', height: 56 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <Link href="/academy" style={{ display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none' }}>
              <div style={{ width: 28, height: 28, borderRadius: 8, background: C.cyan, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 14, color: C.navy }}>N</div>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'rgba(255,255,255,0.6)' }}>Academy</span>
            </Link>
            <span style={{ color: 'rgba(255,255,255,0.2)', fontSize: 14 }}>›</span>
            <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)' }}>{mod.title}</span>
            <span style={{ color: 'rgba(255,255,255,0.2)', fontSize: 14 }}>›</span>
            <span style={{ fontSize: 12, color: C.white, fontWeight: 600 }}>{lesson.title}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)' }}>Lesson {stepNumber} of {totalSteps}</span>
            <button
              onClick={() => setSidebarOpen(o => !o)}
              style={{ background: 'rgba(255,255,255,0.06)', border: `1px solid ${C.border}`, color: 'rgba(255,255,255,0.6)', borderRadius: 7, padding: '5px 12px', fontSize: 11, cursor: 'pointer', fontWeight: 600 }}
            >
              {sidebarOpen ? '✕ Menu' : '☰ Menu'}
            </button>
          </div>
        </div>
        {/* Global progress bar */}
        <div style={{ height: 2, background: 'rgba(255,255,255,0.05)' }}>
          <div style={{ height: '100%', background: accent, width: `${pct}%`, transition: 'width 0.4s ease' }} />
        </div>
      </div>

      {/* Body: sidebar + content */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>

        {/* Sidebar */}
        <div style={{
          width: sidebarOpen ? 280 : 0,
          minWidth: sidebarOpen ? 280 : 0,
          background: '#060F1A',
          borderRight: `1px solid ${C.border}`,
          overflow: 'hidden',
          transition: 'width 0.25s ease, min-width 0.25s ease',
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
        }}>
          <div style={{ width: 280, overflowY: 'auto', flex: 1 }}>
            {/* Sidebar header */}
            <div style={{ padding: '20px 20px 12px', borderBottom: `1px solid ${C.border}` }}>
              <div style={{ fontSize: 10, fontWeight: 800, color: accent, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 4 }}>{mod.title}</div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)' }}>{moduleLessons.length} lessons</div>
            </div>

            {/* Lesson list */}
            <div style={{ padding: '8px 0' }}>
              {moduleLessons.map((l) => {
                const isCurrent = l.id === lesson.id
                const isDone = completedSet.has(l.id)
                return (
                  <Link
                    key={l.id}
                    href={`/academy/${l.module_slug}/${l.slug}`}
                    style={{
                      display: 'flex', alignItems: 'flex-start', gap: 12, padding: '10px 20px',
                      textDecoration: 'none',
                      background: isCurrent ? `rgba(${accent === C.cyan ? '91,203,245' : accent === '#818CF8' ? '129,140,248' : accent === '#34D399' ? '52,211,153' : '251,191,36'},0.08)` : 'transparent',
                      borderLeft: `2px solid ${isCurrent ? accent : 'transparent'}`,
                    }}
                  >
                    <div style={{
                      width: 20, height: 20, borderRadius: '50%', flexShrink: 0, marginTop: 1,
                      background: isDone ? C.green : isCurrent ? accent : 'rgba(255,255,255,0.05)',
                      border: `1.5px solid ${isDone ? C.green : isCurrent ? accent : 'rgba(255,255,255,0.1)'}`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      {isDone
                        ? <span style={{ color: C.white, fontSize: 9, fontWeight: 900 }}>✓</span>
                        : <span style={{ fontSize: 9, fontWeight: 700, color: isCurrent ? C.navy : 'rgba(255,255,255,0.3)' }}>{l.position}</span>
                      }
                    </div>
                    <div>
                      <div style={{ fontSize: 12.5, fontWeight: isCurrent ? 700 : 400, color: isCurrent ? C.white : isDone ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.65)', lineHeight: 1.4, textDecoration: isDone && !isCurrent ? 'line-through' : 'none' }}>
                        {l.title}
                      </div>
                      <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.25)', marginTop: 2 }}>{l.estimated_minutes} min</div>
                    </div>
                  </Link>
                )
              })}
            </div>

            {/* Back to dashboard */}
            <div style={{ padding: '12px 20px', borderTop: `1px solid ${C.border}` }}>
              <Link href="/academy" style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 6 }}>
                ← Back to Dashboard
              </Link>
            </div>
          </div>
        </div>

        {/* Main content */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          <div style={{ maxWidth: 720, margin: '0 auto', padding: '48px 32px 100px' }}>

            {/* Day badge + title */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <div style={{ background: accent, color: C.navy, fontSize: 10, fontWeight: 900, padding: '4px 12px', borderRadius: 20, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                {lesson.module === 0 ? 'Setup' : lesson.module === 8 ? `Lab ${lesson.position}` : lesson.module === 7 ? `Tinman · Lesson ${lesson.position}` : `Week ${lesson.module} · Lesson ${lesson.position}`}
              </div>
              {lesson.module === 8 && (
                <div style={{ background: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.4)', fontSize: 10, fontWeight: 700, padding: '4px 10px', borderRadius: 20 }}>Bonus</div>
              )}
              {isCompleted && (
                <div style={{ marginLeft: 'auto', fontSize: 11, fontWeight: 700, color: C.green, background: 'rgba(22,163,74,0.15)', padding: '3px 10px', borderRadius: 20 }}>✓ Complete</div>
              )}
            </div>

            <h1 style={{ fontSize: 32, fontWeight: 900, color: C.white, margin: '0 0 6px', lineHeight: 1.15, letterSpacing: '-0.02em' }}>{lesson.title}</h1>
            <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.35)', marginBottom: 40 }}>~{lesson.estimated_minutes} min · {mod.title}</div>

            {lesson.intro && (
              <div style={{ background: C.card, border: `1px solid ${accent}`, borderRadius: 12, padding: '14px 20px', marginBottom: 24, fontSize: 14.5, color: C.text, lineHeight: 1.65 }}>
                <Md text={lesson.intro} />
              </div>
            )}
            {lesson.caution && (
              <div style={{ background: 'rgba(251,191,36,0.08)', border: '1px solid rgba(251,191,36,0.45)', borderRadius: 12, padding: '10px 20px', marginBottom: 24, fontSize: 14.5, color: C.text, lineHeight: 1.65 }}>
                <Md text={`⚠ ${lesson.caution}`} />
              </div>
            )}
            {lesson.id === 'SETUP' && (
              <div style={{ background: C.card, border: `1px solid ${accent}`, borderRadius: 12, padding: '18px 22px', marginBottom: 32, fontSize: 14.5, color: C.text, lineHeight: 1.65 }}>
                <Md text={overview} />
              </div>
            )}

            {/* Objective */}
            <div style={{ background: `rgba(${accent === C.cyan ? '91,203,245' : accent === '#818CF8' ? '129,140,248' : accent === '#34D399' ? '52,211,153' : '251,191,36'},0.08)`, borderLeft: `3px solid ${accent}`, borderRadius: '0 10px 10px 0', padding: '16px 20px', marginBottom: 32 }}>
              <div style={{ fontSize: 10, fontWeight: 800, color: accent, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }}>What You'll Accomplish</div>
              <p style={{ margin: 0, fontSize: 14.5, color: C.text, lineHeight: 1.65 }}>{lesson.objective}</p>
            </div>

            {lesson.done_when && (
              <div style={{ background: 'rgba(22,163,74,0.08)', border: '1px solid rgba(22,163,74,0.3)', borderRadius: 10, padding: '14px 18px', marginBottom: 32, fontSize: 14.5, fontWeight: 700, color: C.text, lineHeight: 1.6 }}>
                ✓ {lesson.done_when}
              </div>
            )}

            {lesson.video_url && (
              <video src={lesson.video_url} controls preload="metadata" style={{ width: '100%', borderRadius: 12, marginBottom: 32 }} />
            )}

            {/* Why it matters */}
            <div style={{ background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 12, padding: '18px 20px', marginBottom: 32 }}>
              <div style={{ fontSize: 10, fontWeight: 800, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>Why This Matters</div>
              <p style={{ margin: 0, fontSize: 14.5, color: C.text, lineHeight: 1.65 }}>{lesson.why}</p>
            </div>

            {/* Concept */}
            <div style={{ marginBottom: 36 }}>
              <h2 style={{ fontSize: 11, fontWeight: 800, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 14 }}>The Concept</h2>
              <Bulleted text={lesson.concept} />
            </div>

            {/* Steps */}
            <div style={{ marginBottom: 40 }}>
              <h2 style={{ fontSize: 11, fontWeight: 800, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 20 }}>Do This</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {lesson.steps.map((step, i) => {
                  const done = !!completedSteps[i]
                  const imgs: string[] = lesson.step_images?.[String(i)] ?? []
                  const blocks = lesson.step_blocks?.[String(i)] ?? []
                  const hasCard = Object.values(lesson.prompt_steps ?? {}).includes(i)
                  return (
                    <div key={i} style={{
                      background: done ? 'rgba(22,163,74,0.06)' : 'transparent',
                      border: `1px solid ${done ? 'rgba(22,163,74,0.2)' : 'transparent'}`,
                      borderRadius: 10, padding: done || imgs.length || blocks.length || hasCard ? '12px 14px' : '4px 0',
                      transition: 'all 0.2s',
                    }}>
                      <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
                        <button
                          onClick={() => setCompletedSteps(prev => ({ ...prev, [i]: !prev[i] }))}
                          title={done ? 'Mark undone' : 'Mark done'}
                          style={{
                            flexShrink: 0, width: 30, height: 30, borderRadius: '50%', marginTop: 1,
                            background: done ? C.green : accent,
                            color: C.navy,
                            fontSize: done ? 14 : 13, fontWeight: 900,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            border: 'none', cursor: 'pointer',
                            transition: 'background 0.2s',
                          }}
                        >
                          {done ? '✓' : i + 1}
                        </button>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p style={{
                            margin: 0, fontSize: 14.5, lineHeight: 1.7, whiteSpace: 'pre-line',
                            color: done ? 'rgba(255,255,255,0.3)' : C.text,
                            textDecoration: done ? 'line-through' : 'none',
                            transition: 'color 0.2s',
                          }}><Linked text={step} accent={accent} /></p>
                        </div>
                      </div>
                      {lesson.prompt_steps?.lead === i && leadCard()}
                      {lesson.prompt_steps?.main === i && mainCard()}
                      {lesson.extra_prompts?.filter(p => lesson.prompt_steps?.[p.title] === i).map(extraCard)}
                      {lesson.id === 'SETUP' && i === 3 && <PluginList accent={accent} />}
                      {imgs.length > 0 && (
                        <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                          {imgs.map((src, j) => (
                            <a key={j} href={src} target="_blank" rel="noopener noreferrer" style={{ display: 'block' }}>
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={src}
                                alt={lesson.step_image_alts?.[src] ?? `Step ${i + 1} screenshot ${j + 1}`}
                                loading="lazy"
                                style={{
                                  width: '100%', borderRadius: 8,
                                  border: '1px solid rgba(255,255,255,0.08)',
                                  cursor: 'zoom-in', display: 'block',
                                }}
                              />
                            </a>
                          ))}
                        </div>
                      )}
                      {blocks.map((b, j) => <StepExtra key={j} block={b} accent={accent} />)}
                    </div>
                  )
                })}
              </div>
            </div>

            {lesson.id === 'W1D1' && (
              <a href="/academy/neo-starter-file.md" download style={{ display: 'inline-block', marginBottom: 24, color: accent, fontWeight: 800, fontSize: 14 }}>⬇ Download the NEO starter file</a>
            )}

            {lesson.sections?.filter(s => s.place === 'steps').map(s => <LessonSection key={s.anchor} section={s} accent={accent} />)}

            {/* Prompts that do not belong to a step */}
            {!placed('lead') && leadCard()}
            {!placed('main') && mainCard()}
            {lesson.extra_prompts?.filter(p => !placed(p.title)).map(extraCard)}

            {lesson.example_output && <ExampleBox title={lesson.example_output.title} text={lesson.example_output.text} />}

            {/* Exercise */}
            {lesson.exercise && (
              <div style={{ background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 12, padding: '18px 20px', marginBottom: 28 }}>
                <div style={{ fontSize: 10, fontWeight: 800, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>Your Task</div>
                <p style={{ margin: 0, fontSize: 14.5, color: C.text, lineHeight: 1.65, whiteSpace: 'pre-line' }}>{lesson.exercise}</p>
              </div>
            )}

            {/* Safety */}
            {lesson.safety && (
              <div style={{ background: 'rgba(251,191,36,0.06)', border: '1px solid rgba(251,191,36,0.2)', borderRadius: 10, padding: '14px 18px', marginBottom: 28 }}>
                <div style={{ fontSize: 10, fontWeight: 800, color: '#FBBF24', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }}>⚠ Safety Note</div>
                <p style={{ margin: 0, fontSize: 13.5, color: 'rgba(255,255,255,0.65)', lineHeight: 1.6, whiteSpace: 'pre-line' }}>{lesson.safety}</p>
              </div>
            )}

            {/* Checklist */}
            <div style={{ background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 14, padding: '22px 24px', marginBottom: 24 }}>
              <div style={{ fontSize: 13, fontWeight: 800, color: C.white, marginBottom: 18 }}>Before you continue:</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {lesson.checklist.map(item => (
                  <label key={item.key} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, cursor: 'pointer' }}>
                    <div
                      onClick={() => toggleCheck(item.key)}
                      style={{
                        flexShrink: 0, width: 22, height: 22, borderRadius: 6, marginTop: 1,
                        background: checklist[item.key] ? accent : 'transparent',
                        border: `2px solid ${checklist[item.key] ? accent : 'rgba(255,255,255,0.2)'}`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        cursor: 'pointer', transition: 'all 0.15s',
                      }}
                    >
                      {checklist[item.key] && <span style={{ color: C.navy, fontSize: 12, fontWeight: 900 }}>✓</span>}
                    </div>
                    <span
                      onClick={() => toggleCheck(item.key)}
                      style={{ fontSize: 14, color: checklist[item.key] ? 'rgba(255,255,255,0.3)' : C.text, lineHeight: 1.5, textDecoration: checklist[item.key] ? 'line-through' : 'none', cursor: 'pointer' }}
                    >
                      {item.label}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {lesson.sections?.filter(s => s.place === 'checklist').map(s => <LessonSection key={s.anchor} section={s} accent={accent} />)}

            {/* Nav buttons */}
            <div style={{ display: 'flex', gap: 12 }}>
              {prev && (
                <button
                  onClick={() => router.push(`/academy/${prev.module_slug}/${prev.slug}`)}
                  style={{
                    flex: '0 0 auto', padding: '14px 20px', borderRadius: 12,
                    background: 'transparent', border: `1px solid ${C.border}`,
                    color: 'rgba(255,255,255,0.5)', fontSize: 13, fontWeight: 700, cursor: 'pointer',
                  }}
                >
                  ← Back
                </button>
              )}
              <button
                onClick={markCompleteAndNext}
                disabled={!allChecked || saving}
                style={{
                  flex: 1, padding: '14px 0', borderRadius: 12, border: 'none',
                  background: allChecked ? accent : 'rgba(255,255,255,0.06)',
                  color: allChecked ? C.navy : 'rgba(255,255,255,0.25)',
                  fontSize: 15, fontWeight: 900, cursor: allChecked ? 'pointer' : 'not-allowed',
                  transition: 'background 0.2s',
                }}
              >
                {saving ? 'Saving…' : isCompleted
                  ? (next ? `Next: ${next.title} →` : 'Finish Course')
                  : allChecked
                    ? (next ? 'Complete & Continue →' : 'Complete Course')
                    : 'Check everything off to continue'}
              </button>
            </div>

            {lesson.troubleshooting && (
              <details style={{ marginTop: 28 }}>
                <summary style={{ fontSize: 13, color: 'rgba(255,255,255,0.3)', cursor: 'pointer', userSelect: 'none' }}>Having trouble?</summary>
                <p style={{ marginTop: 10, fontSize: 13.5, color: 'rgba(255,255,255,0.4)', lineHeight: 1.6, whiteSpace: 'pre-line' }}>{lesson.troubleshooting}</p>
              </details>
            )}

            {/* Footer nav */}
            <div style={{ marginTop: 48, paddingTop: 28, borderTop: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 24 }}>
              <Link href="/academy" style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', textDecoration: 'none', fontWeight: 600 }}>
                ← Academy Dashboard
              </Link>
              <span style={{ color: 'rgba(255,255,255,0.1)' }}>·</span>
              <a href="https://neofinfree.com" style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', textDecoration: 'none', fontWeight: 600 }}>
                🏠 NEO FinFree Home
              </a>
            </div>
          </div>
        </div>
      </div>

      <HelpChat key={lesson.id} lessonId={lesson.id} lessonTitle={lesson.title} />
      <div style={{ height: 70, flexShrink: 0 }} />
    </div>
  )
}
