'use client'
import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import type { AcademyLesson, AcademyModule } from '@/lib/academy'

const C = {
  navy: '#0A2540', cyan: '#5BCBF5', border: '#E4E8EC',
  muted: '#858889', bg: '#F4F6F8', green: '#16a34a', text: '#26303B',
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      onClick={async () => {
        await navigator.clipboard.writeText(text)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      }}
      style={{
        background: copied ? C.green : C.navy, color: '#fff', border: 'none',
        borderRadius: 7, padding: '7px 16px', fontSize: 12, fontWeight: 700, cursor: 'pointer',
      }}
    >
      {copied ? '✓ Copied' : 'Copy Prompt'}
    </button>
  )
}

interface Props {
  lesson: AcademyLesson
  mod: AcademyModule
  moduleLessons: AcademyLesson[]
  prev: AcademyLesson | null
  next: AcademyLesson | null
  initialProgress: { status: string; checklist: Record<string, boolean> } | null
  completedIds: string[]
  userId: string
}

export default function LessonClient({ lesson, mod, moduleLessons, prev, next, initialProgress, completedIds, userId }: Props) {
  const [checklist, setChecklist] = useState<Record<string, boolean>>(initialProgress?.checklist ?? {})
  const [status, setStatus] = useState<string>(initialProgress?.status ?? 'not_started')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const allRequired = lesson.checklist.filter(c => c.required)
  const allChecked = allRequired.every(c => checklist[c.key])
  const isCompleted = status === 'completed'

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
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  async function toggleCheck(key: string) {
    const updated = { ...checklist, [key]: !checklist[key] }
    setChecklist(updated)
    await saveProgress(updated)
  }

  async function markComplete() {
    if (!allChecked) return
    const updated = { ...checklist }
    lesson.checklist.forEach(c => { updated[c.key] = true })
    setChecklist(updated)
    await saveProgress(updated, 'completed')
  }

  return (
    <div style={{ maxWidth: 820, display: 'flex', gap: 28, alignItems: 'flex-start' }}>
      {/* Main content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        {/* Breadcrumb */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: C.muted, marginBottom: 20 }}>
          <Link href="/academy" style={{ color: C.muted, textDecoration: 'none' }}>Academy</Link>
          <span>›</span>
          <span>Module {mod.position}: {mod.title}</span>
          <span>›</span>
          <span style={{ color: C.text }}>L{String(lesson.position).padStart(2, '0')}: {lesson.title}</span>
        </div>

        {/* Lesson header */}
        <div style={{ marginBottom: 28 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: C.cyan, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              L{String(lesson.position).padStart(2, '0')} · {lesson.estimated_minutes} min
            </span>
            {isCompleted && (
              <span style={{ fontSize: 11, background: '#dcfce7', color: C.green, fontWeight: 700, padding: '2px 8px', borderRadius: 20 }}>✓ Complete</span>
            )}
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 800, color: C.navy, margin: 0, lineHeight: 1.2 }}>{lesson.title}</h1>
          <p style={{ fontSize: 14, color: C.muted, marginTop: 8 }}><strong>Objective:</strong> {lesson.objective}</p>
        </div>

        {/* Why it matters */}
        <section style={{ background: 'rgba(91,203,245,0.08)', border: `1px solid rgba(91,203,245,0.2)`, borderRadius: 12, padding: '16px 20px', marginBottom: 24 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: C.cyan, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>Why it matters</div>
          <p style={{ margin: 0, fontSize: 14, color: C.text, lineHeight: 1.6 }}>{lesson.why}</p>
        </section>

        {/* Concept */}
        <section style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: C.navy, marginBottom: 10 }}>Concept</h2>
          <p style={{ fontSize: 14, color: C.text, lineHeight: 1.7, margin: 0 }}>{lesson.concept}</p>
        </section>

        {/* Steps */}
        <section style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: C.navy, marginBottom: 12 }}>Do this</h2>
          <ol style={{ margin: 0, padding: '0 0 0 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {lesson.steps.map((step, i) => (
              <li key={i} style={{ fontSize: 14, color: C.text, lineHeight: 1.6 }}>{step}</li>
            ))}
          </ol>
        </section>

        {/* Prompt */}
        <section style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: C.navy, margin: 0 }}>Copy complete prompt</h2>
            <CopyButton text={lesson.prompt_template} />
          </div>
          <div style={{
            background: C.navy, borderRadius: 10, padding: '16px 18px',
            fontFamily: 'ui-monospace, monospace', fontSize: 12.5, color: '#E2E8F0', lineHeight: 1.7,
            whiteSpace: 'pre-wrap', wordBreak: 'break-word',
          }}>
            {lesson.prompt_template}
          </div>
          <p style={{ fontSize: 11.5, color: C.muted, marginTop: 8 }}>
            Copy into Claude Code in VS Code — never paste credentials or borrower data into this prompt.
          </p>
        </section>

        {/* Exercise */}
        {lesson.exercise && (
          <section style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 12, padding: '16px 20px', marginBottom: 24 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: C.navy, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>Exercise</div>
            <p style={{ margin: 0, fontSize: 14, color: C.text, lineHeight: 1.6 }}>{lesson.exercise}</p>
          </section>
        )}

        {/* Expected files */}
        {lesson.expected_files.length > 0 && (
          <section style={{ marginBottom: 24 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: C.navy, marginBottom: 10 }}>Expected files</h2>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {lesson.expected_files.map((f, i) => (
                <code key={i} style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: 6, padding: '3px 8px', fontSize: 12, color: C.text }}>{f}</code>
              ))}
            </div>
          </section>
        )}

        {/* Safety */}
        {lesson.safety && (
          <section style={{ background: '#FFF7ED', border: '1px solid #FED7AA', borderRadius: 12, padding: '14px 18px', marginBottom: 24 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#C2410C', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>⚠ Safety</div>
            <p style={{ margin: 0, fontSize: 13.5, color: '#7C2D12', lineHeight: 1.6 }}>{lesson.safety}</p>
          </section>
        )}

        {/* Troubleshooting */}
        {lesson.troubleshooting && (
          <section style={{ marginBottom: 24 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: C.navy, marginBottom: 8 }}>Troubleshooting</h2>
            <p style={{ margin: 0, fontSize: 13.5, color: C.muted, lineHeight: 1.6 }}>{lesson.troubleshooting}</p>
          </section>
        )}

        {/* Nav */}
        <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 24, borderTop: `1px solid ${C.border}`, marginTop: 8 }}>
          {prev ? (
            <Link href={`/academy/${prev.module_slug}/${prev.slug}`} style={{ fontSize: 13, color: C.navy, textDecoration: 'none', fontWeight: 600 }}>
              ← {prev.title}
            </Link>
          ) : <div />}
          {next && (
            <Link href={`/academy/${next.module_slug}/${next.slug}`} style={{ background: C.navy, color: '#fff', padding: '10px 20px', borderRadius: 9, fontWeight: 700, fontSize: 13, textDecoration: 'none' }}>
              Next: {next.title} →
            </Link>
          )}
        </div>
      </div>

      {/* Sidebar — checklist + module lessons */}
      <div style={{ width: 240, flexShrink: 0, position: 'sticky', top: 32 }}>
        {/* Checklist */}
        <div style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 14, padding: '18px 16px', marginBottom: 16 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: C.navy, marginBottom: 14 }}>
            Completion Checklist
            {saving && <span style={{ fontSize: 10, fontWeight: 400, color: C.muted, marginLeft: 8 }}>Saving…</span>}
            {saved && <span style={{ fontSize: 10, fontWeight: 400, color: C.green, marginLeft: 8 }}>Saved</span>}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {lesson.checklist.map(item => (
              <label key={item.key} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={!!checklist[item.key]}
                  onChange={() => toggleCheck(item.key)}
                  style={{ marginTop: 2, flexShrink: 0, accentColor: C.navy, width: 15, height: 15 }}
                />
                <span style={{ fontSize: 12.5, color: checklist[item.key] ? C.green : C.text, lineHeight: 1.4, fontWeight: checklist[item.key] ? 600 : 400 }}>
                  {item.label}
                </span>
              </label>
            ))}
          </div>
          {!isCompleted && (
            <button
              onClick={markComplete}
              disabled={!allChecked}
              style={{
                marginTop: 14, width: '100%', padding: '9px 0', borderRadius: 8, border: 'none',
                background: allChecked ? C.navy : C.border,
                color: allChecked ? '#fff' : C.muted,
                fontWeight: 700, fontSize: 13, cursor: allChecked ? 'pointer' : 'not-allowed',
              }}
            >
              Mark Complete
            </button>
          )}
          {isCompleted && (
            <div style={{ marginTop: 14, textAlign: 'center', fontSize: 13, fontWeight: 700, color: C.green }}>✓ Lesson Complete</div>
          )}
        </div>

        {/* Module lesson list */}
        <div style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 14, padding: '16px', overflow: 'hidden' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10 }}>
            Module {mod.position} Lessons
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {moduleLessons.map(l => {
              const done = completedIds.includes(l.id)
              const isCurrent = l.id === lesson.id
              return (
                <Link key={l.id} href={`/academy/${mod.slug}/${l.slug}`} style={{
                  display: 'flex', alignItems: 'center', gap: 8, padding: '7px 8px', borderRadius: 7,
                  background: isCurrent ? 'rgba(10,37,64,0.06)' : 'transparent',
                  textDecoration: 'none', fontSize: 12,
                  color: isCurrent ? C.navy : done ? C.green : C.muted,
                  fontWeight: isCurrent ? 700 : 400,
                }}>
                  <span style={{ fontSize: 10, flexShrink: 0 }}>{done ? '✓' : '○'}</span>
                  L{String(l.position).padStart(2, '0')} {l.title}
                </Link>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
