import Link from 'next/link'

const C = { navy: '#0A2540', cyan: '#5BCBF5', border: '#E4E8EC', muted: '#858889', bg: '#F4F6F8', text: '#26303B' }

const FILES = [
  { path: 'CLAUDE.md', desc: 'Main instructions file — loaded automatically by Claude Code on every session', type: 'config' },
  { path: 'config/memory.md', desc: 'Durable rules and preferences Claude remembers across sessions', type: 'config' },
  { path: 'config/global-settings.candidate.json', desc: 'Candidate global permissions config — review before applying', type: 'config' },
  { path: 'directives/index.md', desc: 'Master directive index — links all topic directives', type: 'directive' },
  { path: 'directives/follow-up.md', desc: 'Follow-up workflow rules and cadence', type: 'directive' },
  { path: 'directives/referral-partners.md', desc: 'Referral partner management rules', type: 'directive' },
  { path: 'directives/marketing.md', desc: 'Content and marketing rules', type: 'directive' },
  { path: 'directives/compliance.md', desc: 'Compliance guardrails — read-only, draft-only rules', type: 'directive' },
  { path: 'directives/outlook.md', desc: 'Classic Outlook desktop integration rules', type: 'directive' },
  { path: 'directives/bntouch.md', desc: 'BNTouch CRM browser automation rules', type: 'directive' },
  { path: '.claude/skills/morning-brief/SKILL.md', desc: 'Morning brief skill — daily priorities and pipeline snapshot', type: 'skill' },
  { path: '.claude/skills/follow-up/SKILL.md', desc: 'Follow-up skill — surfaces overdue contacts', type: 'skill' },
  { path: '.claude/skills/email-draft/SKILL.md', desc: 'Email draft skill — drafts only, never sends', type: 'skill' },
  { path: '.claude/skills/pipeline-report/SKILL.md', desc: 'Pipeline report skill — weekly summary', type: 'skill' },
  { path: '.claude/skills/referral-prospects/SKILL.md', desc: 'Referral prospects skill — surfaces warm intros', type: 'skill' },
  { path: 'templates/leads-fixture.csv', desc: 'Sample leads data for testing without real borrower info', type: 'template' },
  { path: 'templates/pipeline-fixture.csv', desc: 'Sample pipeline data for testing', type: 'template' },
  { path: 'templates/mail-fixture.json', desc: 'Sample email data for Outlook integration testing', type: 'template' },
]

const TYPE_COLORS: Record<string, string> = {
  config: '#7C3AED', directive: '#0A2540', skill: '#16a34a', template: '#d97706',
}

export default function StarterKitPage() {
  return (
    <div style={{ maxWidth: 820 }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: C.navy, margin: 0 }}>Starter Kit</h1>
        <p style={{ fontSize: 14, color: C.muted, marginTop: 6 }}>
          The NEO AI OS starter kit — files you install into your local VS Code workspace
        </p>
      </div>

      {/* Install instructions */}
      <div style={{ background: C.navy, borderRadius: 14, padding: '20px 24px', marginBottom: 24, color: '#fff' }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: C.cyan, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10 }}>How to install</div>
        <ol style={{ margin: 0, padding: '0 0 0 18px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <li style={{ fontSize: 13.5, lineHeight: 1.6, color: '#E2E8F0' }}>Create a folder called <code style={{ background: 'rgba(255,255,255,0.1)', padding: '1px 6px', borderRadius: 4 }}>NEO-AI-Operating-System</code> on your Windows computer</li>
          <li style={{ fontSize: 13.5, lineHeight: 1.6, color: '#E2E8F0' }}>Open it in VS Code using File → Open Folder</li>
          <li style={{ fontSize: 13.5, lineHeight: 1.6, color: '#E2E8F0' }}>Copy each file below into the matching path in your folder</li>
          <li style={{ fontSize: 13.5, lineHeight: 1.6, color: '#E2E8F0' }}>Open Claude Code and run: <code style={{ background: 'rgba(255,255,255,0.1)', padding: '1px 6px', borderRadius: 4 }}>Inspect my workspace and confirm all starter kit files are present.</code></li>
        </ol>
        <div style={{ marginTop: 14, fontSize: 12, color: '#7E9AB5' }}>
          ⚠ Review every file before applying. Never paste credentials or borrower data into these templates.
        </div>
      </div>

      {/* File list */}
      <div style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 14, overflow: 'hidden' }}>
        <div style={{ padding: '14px 20px', borderBottom: `1px solid ${C.border}`, fontSize: 13, fontWeight: 700, color: C.navy }}>
          {FILES.length} files
        </div>
        {FILES.map((f, i) => (
          <div key={f.path} style={{
            display: 'flex', alignItems: 'flex-start', gap: 14, padding: '13px 20px',
            borderBottom: i < FILES.length - 1 ? `1px solid ${C.bg}` : 'none',
          }}>
            <span style={{
              flexShrink: 0, fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 10, marginTop: 2,
              background: `${TYPE_COLORS[f.type]}18`, color: TYPE_COLORS[f.type],
              textTransform: 'uppercase', letterSpacing: '0.06em',
            }}>{f.type}</span>
            <div style={{ flex: 1 }}>
              <code style={{ fontSize: 12.5, color: C.navy, fontFamily: 'ui-monospace, monospace' }}>{f.path}</code>
              <div style={{ fontSize: 12, color: C.muted, marginTop: 3, lineHeight: 1.5 }}>{f.desc}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 20, padding: '14px 18px', background: 'rgba(91,203,245,0.08)', border: '1px solid rgba(91,203,245,0.2)', borderRadius: 10, fontSize: 12.5, color: C.muted, lineHeight: 1.6 }}>
        These files are covered in detail across Modules 1–3. Complete those lessons before installing the full kit. Use synthetic/fixture data for all testing until IT approves live integration.
      </div>
    </div>
  )
}
