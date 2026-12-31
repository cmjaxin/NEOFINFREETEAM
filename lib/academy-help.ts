import Anthropic from '@anthropic-ai/sdk'
import { lessons, modules, APPS, PLUGINS, PLUGIN_HOWTO, TINMAN_PLUGIN, type AcademyLesson } from './academy'

export const HELP_DAILY_LIMIT = 20
export const HELP_MAX_QUESTION = 1000

export type HelpMessage = { role: 'user' | 'assistant'; content: string }

export class HelpError extends Error {}

/** Strips SSN and account-style numbers so they are never sent or saved. */
export function redact(text: string): string {
  return text
    .replace(/\b\d{3}[- ]?\d{2}[- ]?\d{4}\b/g, '[number removed]')
    .replace(/\b(?:\d[ -]?){11,18}\d\b/g, '[number removed]')
}

/** Keeps the last few turns, starting and ending with the advisor. Returns null if unusable. */
export function cleanHistory(input: unknown): HelpMessage[] | null {
  if (!Array.isArray(input)) return null
  const msgs: HelpMessage[] = []
  for (const m of input) {
    const role = m?.role
    const content = typeof m?.content === 'string' ? m.content.trim() : ''
    if ((role !== 'user' && role !== 'assistant') || !content) return null
    msgs.push({ role, content: redact(content.slice(0, HELP_MAX_QUESTION)) })
  }
  const recent = msgs.slice(-5)
  while (recent.length && recent[0].role !== 'user') recent.shift()
  return recent.length && recent[recent.length - 1].role === 'user' ? recent : null
}

function lessonText(l: AcademyLesson): string {
  const parts = [
    `TITLE: ${l.title}`,
    l.intro,
    l.caution,
    `GOAL: ${l.objective}`,
    l.done_when,
    `IDEA: ${l.concept}`,
    `STEPS:\n${l.steps.map((s, i) => `Step ${i + 1}: ${s}`).join('\n')}`,
    l.prompt_template && `PROMPT (under the heading "${l.prompt_label ?? 'Paste into Dot'}"):\n${l.prompt_template}`,
    ...(l.extra_prompts ?? []).map(p => `EXTRA PROMPT "${p.title}":\n${p.text}`),
    ...Object.entries(l.step_blocks ?? {}).flatMap(([i, bs]) => bs.map(b =>
      b.type === 'apps' ? `STEP ${Number(i) + 1} APPS (open the one you use):\n${APPS.map(x => `- ${x.name}: ${x.why}`).join('\n')}` :
      b.type === 'image' || b.type === 'example' || b.type === 'plugins' ? '' : `STEP ${Number(i) + 1} ALSO: ${b.text}`)),
    (l.id === 'SETUP' || l.id === 'T06') && `PLUGINS (in the 'Plugins: links and how to install' dropdown):\n${PLUGIN_HOWTO.join('\n')}\n${[...PLUGINS, TINMAN_PLUGIN].map(p => `- ${p.name}: ${p.url}`).join('\n')}`,
    ...(l.sections ?? []).map(s => [s.title.toUpperCase(), s.text, ...(s.table ?? []).map(r => r.join(' | ')), s.after ?? ''].join('\n')),
    l.lead_prompt && `PROMPT "${l.lead_prompt.title}": ${l.lead_prompt.text}`,
    l.exercise && `PRACTICE: ${l.exercise}`,
    l.safety && `SAFETY NOTE: ${l.safety}`,
    `CHECKLIST:\n${l.checklist.map(c => `- ${c.label}`).join('\n')}`,
    l.troubleshooting && `TROUBLESHOOTING: ${l.troubleshooting}`,
  ]
  return parts.filter(Boolean).join('\n\n')
}

export function buildSystemPrompt(lesson: AcademyLesson): string {
  const outline = modules.map(m =>
    `${m.title}\n` + lessons.filter(l => l.module_slug === m.slug)
      .sort((a, b) => a.position - b.position)
      .map(l => `- ${l.title}`).join('\n')
  ).join('\n\n')

  return `You are the help assistant inside NEO AI Academy, a course that teaches mortgage advisors to use ChatGPT and a "Dot" assistant. The advisor is on the lesson below and is probably stuck. Many are not technical.

How to answer:
- Keep it short and plain: usually under 120 words. Give the next thing to do, then stop.
- Point to the step number when one applies.
- Write plain text. Numbered lines are fine. No headings, tables or asterisks.
- You cannot see their screen. If you need to know what they see, ask one question.
- Base answers on the lesson and course list below. If they do not cover it, say you are not sure and suggest asking their admin. Do not invent menu names, buttons, settings or company access.
- Only help with the course and the tools it uses. Do not give rate, loan program, underwriting, legal or compliance advice.
- Never ask for passwords, verification codes or borrower information. If they paste any, tell them not to. Social Security and account numbers are removed before you see them and show as [number removed].

COURSE OUTLINE:
${outline}

CURRENT LESSON:
${lessonText(lesson)}`
}

export async function askHelper(lesson: AcademyLesson, messages: HelpMessage[]): Promise<string> {
  const client = new Anthropic({ timeout: 25_000, maxRetries: 1 })
  const response = await client.messages.create({
    model: 'claude-haiku-5-5',
    max_tokens: 500,
    thinking: { type: 'disabled' },
    output_config: { effort: 'low' },
    system: buildSystemPrompt(lesson),
    messages,
  })

  if (response.stop_reason === 'refusal') throw new HelpError('I can’t help with that one. Please ask your admin.')
  const text = response.content.flatMap(b => (b.type === 'text' ? [b.text] : [])).join('').trim()
  if (!text) throw new HelpError('I didn’t get an answer. Please try again.')
  return response.stop_reason === 'max_tokens' ? `${text}\n\n(Cut off. Ask me to continue.)` : text
}
