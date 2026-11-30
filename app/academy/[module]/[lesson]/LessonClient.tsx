'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { AcademyLesson, AcademyModule } from '@/lib/academy'

const C = {
  navy: '#0A2540', cyan: '#5BCBF5', border: '#E4E8EC',
  muted: '#858889', bg: '#F4F6F8', green: '#16a34a', text: '#26303B', white: '#fff',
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
        border: 'none', borderRadius: 10, padding: '12px 28px',
        fontSize: 15, fontWeight: 800, cursor: 'pointer', transition: 'background 0.2s',
      }}
    >
      {copied ? '✓ Copied to clipboard' : '⎘ Copy Prompt'}
    </button>
  )
}

interface Props {
  lesson: AcademyLesson
  mod: AcademyModule
  next: AcademyLesson | null
  prev: AcademyLesson | null
  stepNumber: number
  totalSteps: number
  initialProgress: { status: string; checklist: Record<string, boolean> } | null
  userId: string
}

export default function LessonClient({ lesson, mod, next, prev, stepNumber, totalSteps, initialProgress, userId }: Props) {
  const router = useRouter()
  const [checklist, setChecklist] = useState<Record<string, boolean>>(initialProgress?.checklist ?? {})
  const [status, setStatus] = useState(initialProgress?.status ?? 'not_started')
  const [saving, setSaving] = useState(false)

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

  return (
    <div style={{ minHeight: '100vh', background: C.bg, fontFamily: 'system-ui, -apple-system, sans-serif' }}>

      {/* Top bar */}
      <div style={{ background: C.navy, padding: '0 0 0 0' }}>
        <div style={{ maxWidth: 720, margin: '0 auto', padding: '14px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <span style={{ fontSize: 11, fontWeight: 800, color: C.cyan, letterSpacing: '0.12em', textTransform: 'uppercase' }}>NEO AI Academy</span>
            <span style={{ fontSize: 11, color: '#7E9AB5' }}>Step {stepNumber} of {totalSteps}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {prev && (
              <button onClick={() => router.push(`/academy/${prev.module_slug}/${prev.slug}`)}
                style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.15)', color: '#7E9AB5', borderRadius: 7, padding: '5px 14px', fontSize: 12, cursor: 'pointer', fontWeight: 600 }}>
                ← Back
              </button>
            )}
            <a href="/academy/overview" style={{ fontSize: 11, color: '#7E9AB5', textDecoration: 'none' }}>All Steps</a>
          </div>
        </div>
        {/* Progress bar */}
        <div style={{ height: 3, background: 'rgba(255,255,255,0.08)' }}>
          <div style={{ height: '100%', background: C.cyan, width: `${pct}%`, transition: 'width 0.4s ease' }} />
        </div>
      </div>

      {/* Content */}
      <div style={{ maxWidth: 680, margin: '0 auto', padding: '48px 24px 80px' }}>

        {/* Step label + module */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <div style={{ background: C.navy, color: C.cyan, fontSize: 11, fontWeight: 800, padding: '4px 12px', borderRadius: 20, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
            Step {stepNumber}
          </div>
          <div style={{ fontSize: 12, color: C.muted }}>Module {mod.position}: {mod.title}</div>
          {isCompleted && (
            <div style={{ marginLeft: 'auto', fontSize: 11, fontWeight: 700, color: C.green, background: '#dcfce7', padding: '3px 10px', borderRadius: 20 }}>✓ Complete</div>
          )}
        </div>

        {/* Title */}
        <h1 style={{ fontSize: 30, fontWeight: 800, color: C.navy, margin: '0 0 8px', lineHeight: 1.2 }}>{lesson.title}</h1>
        <div style={{ fontSize: 13, color: C.muted, marginBottom: stepNumber === 1 ? 20 : 36 }}>~{lesson.estimated_minutes} min</div>

        {/* Step 1 special notice */}
        {stepNumber === 1 && (
          <div style={{ marginBottom: 28, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ background: '#EFF6FF', border: '1.5px solid #BFDBFE', borderRadius: 10, padding: '14px 18px', display: 'flex', alignItems: 'flex-start', gap: 12 }}>
              <span style={{ fontSize: 20, flexShrink: 0 }}>👋</span>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#1D4ED8', marginBottom: 3 }}>Colin will walk you through this step</div>
                <div style={{ fontSize: 13, color: '#1E40AF', lineHeight: 1.5 }}>Setup is done together. Reach out to Colin before getting started — he'll guide you through the install and make sure everything is configured correctly.</div>
              </div>
            </div>
            <div style={{ background: '#FFF7ED', border: '1.5px solid #FED7AA', borderRadius: 10, padding: '14px 18px', display: 'flex', alignItems: 'flex-start', gap: 12 }}>
              <span style={{ fontSize: 20, flexShrink: 0 }}>💻</span>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#C2410C', marginBottom: 3 }}>Use a non-company computer</div>
                <div style={{ fontSize: 13, color: '#7C2D12', lineHeight: 1.5 }}>This must be installed on a personal or approved non-company device — not your work laptop. Colin will provide one if needed.</div>
              </div>
            </div>
          </div>
        )}

        {/* Why it matters */}
        <div style={{ background: C.white, border: `1px solid ${C.border}`, borderLeft: `4px solid ${C.cyan}`, borderRadius: '0 10px 10px 0', padding: '16px 20px', marginBottom: 32 }}>
          <div style={{ fontSize: 10, fontWeight: 800, color: C.cyan, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }}>Why this matters</div>
          <p style={{ margin: 0, fontSize: 14.5, color: C.text, lineHeight: 1.65 }}>{lesson.why}</p>
        </div>

        {/* Concept */}
        <div style={{ marginBottom: 32 }}>
          <h2 style={{ fontSize: 13, fontWeight: 800, color: C.navy, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12 }}>What it is</h2>
          <p style={{ fontSize: 15, color: C.text, lineHeight: 1.7, margin: 0 }}>{lesson.concept}</p>
        </div>

        {/* Steps */}
        <div style={{ marginBottom: 36 }}>
          <h2 style={{ fontSize: 13, fontWeight: 800, color: C.navy, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 16 }}>Do this</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {lesson.steps.map((step, i) => (
              <div key={i} style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                <div style={{
                  flexShrink: 0, width: 28, height: 28, borderRadius: '50%',
                  background: C.navy, color: C.white, fontSize: 12, fontWeight: 800,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 2,
                }}>
                  {i + 1}
                </div>
                <p style={{ margin: 0, fontSize: 14.5, color: C.text, lineHeight: 1.65 }}>{step}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Prompt block */}
        <div style={{ background: C.navy, borderRadius: 14, padding: '24px 24px 20px', marginBottom: 36 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: C.cyan, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Your Prompt</div>
            <span style={{ fontSize: 11, color: '#7E9AB5' }}>Paste into Claude Code in VS Code</span>
          </div>
          <div style={{
            background: 'rgba(255,255,255,0.05)', borderRadius: 8, padding: '16px',
            fontFamily: 'ui-monospace, monospace', fontSize: 13, color: '#E2E8F0',
            lineHeight: 1.7, whiteSpace: 'pre-wrap', wordBreak: 'break-word', marginBottom: 16,
          }}>
            {lesson.prompt_template}
          </div>
          <CopyButton text={lesson.prompt_template} />
        </div>

        {/* Exercise */}
        {lesson.exercise && (
          <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 12, padding: '18px 20px', marginBottom: 32 }}>
            <div style={{ fontSize: 10, fontWeight: 800, color: C.navy, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>Practice</div>
            <p style={{ margin: 0, fontSize: 14.5, color: C.text, lineHeight: 1.65 }}>{lesson.exercise}</p>
          </div>
        )}

        {/* Safety */}
        {lesson.safety && (
          <div style={{ background: '#FFF7ED', border: '1px solid #FED7AA', borderRadius: 10, padding: '14px 18px', marginBottom: 32 }}>
            <div style={{ fontSize: 10, fontWeight: 800, color: '#C2410C', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }}>⚠ Safety note</div>
            <p style={{ margin: 0, fontSize: 13.5, color: '#7C2D12', lineHeight: 1.6 }}>{lesson.safety}</p>
          </div>
        )}

        {/* Checklist */}
        <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 14, padding: '22px 24px', marginBottom: 28 }}>
          <div style={{ fontSize: 13, fontWeight: 800, color: C.navy, marginBottom: 18 }}>Before you continue, confirm:</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {lesson.checklist.map(item => (
              <label key={item.key} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, cursor: 'pointer' }}>
                <div
                  onClick={() => toggleCheck(item.key)}
                  style={{
                    flexShrink: 0, width: 22, height: 22, borderRadius: 6, marginTop: 1,
                    background: checklist[item.key] ? C.navy : C.white,
                    border: `2px solid ${checklist[item.key] ? C.navy : C.border}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: 'pointer', transition: 'all 0.15s',
                  }}
                >
                  {checklist[item.key] && <span style={{ color: C.white, fontSize: 13, fontWeight: 800 }}>✓</span>}
                </div>
                <span
                  onClick={() => toggleCheck(item.key)}
                  style={{ fontSize: 14.5, color: checklist[item.key] ? C.muted : C.text, lineHeight: 1.5, textDecoration: checklist[item.key] ? 'line-through' : 'none' }}
                >
                  {item.label}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Next button */}
        <button
          onClick={markCompleteAndNext}
          disabled={!allChecked || saving}
          style={{
            width: '100%', padding: '16px 0', borderRadius: 12, border: 'none',
            background: allChecked ? C.navy : C.border,
            color: allChecked ? C.white : C.muted,
            fontSize: 16, fontWeight: 800, cursor: allChecked ? 'pointer' : 'not-allowed',
            transition: 'background 0.2s',
          }}
        >
          {saving ? 'Saving…' : isCompleted ? (next ? `Next: ${next.title} →` : 'Finish') : allChecked ? (next ? `Complete & Continue →` : 'Complete') : 'Check everything off to continue'}
        </button>

        {lesson.troubleshooting && (
          <details style={{ marginTop: 28 }}>
            <summary style={{ fontSize: 13, color: C.muted, cursor: 'pointer', userSelect: 'none' }}>Having trouble?</summary>
            <p style={{ marginTop: 10, fontSize: 13.5, color: C.muted, lineHeight: 1.6 }}>{lesson.troubleshooting}</p>
          </details>
        )}
      </div>
    </div>
  )
}
