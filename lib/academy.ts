import curriculumData from './academy-curriculum.json'

export interface AcademyModule {
  position: number
  title: string
  description: string
  slug: string
}

export interface ChecklistItem {
  key: string
  label: string
  required: boolean
}

export type StepBlock =
  | { type: 'image'; src: string; alt: string }
  | { type: 'text'; text: string }
  | { type: 'plugins' }
  | { type: 'apps' }
  | { type: 'prompt' | 'example' | 'note'; title: string; text: string }

export const PLUGINS = [
  { name: "FinFree Sales Coach (Loan Atlas Sales Coach)", url: 'https://chatgpt.com/plugins/Plugin_201c8852a6cc8191b1b8c8ba4d1b90e3' },
  { name: "Better Jumbo & Non-Delegated Deal Desk", url: 'https://chatgpt.com/plugins/Plugin_d0a2b72e801481918d91fd3c174cd684' },
  { name: "Better HELOC Income Guide", url: 'https://chatgpt.com/plugins/Plugin_4ab23c4c441c8191917879bd83111eab' },
  { name: "FinFree Appraisal GURU", url: 'https://chatgpt.com/plugins/Plugin_1007a7644a808191a4587ebcbfcf2136' },
  { name: "Wholesale Deal Desk", url: 'https://chatgpt.com/plugins/Plugin_5677f34c25f48191b52ef8a0714fc21f' },
  { name: "Second Mortgage Master", url: 'https://chatgpt.com/plugins/Plugin_e75c92427b5c8191810abadf1e389ab4' },
  { name: "NEO Medical Professional Guideline Assistant", url: 'https://chatgpt.com/plugins/Plugin_80b1a284bc5881918e1ab75274f2f7ac' },
  { name: "Flyhomes Buy Before You Sell", url: 'https://chatgpt.com/plugins/Plugin_32446e5752148191b91fe6af968589a3' },
]

export const APPS = [
  { name: 'Microsoft OneDrive and SharePoint', find: 'SharePoint', why: 'Company files and templates live here. Dot can find a document instead of you hunting for it.' },
  { name: 'Microsoft OneNote', find: 'OneNote', why: 'Meeting and call notes hold promises you made. Dot can pull them into your follow-ups.' },
  { name: 'Microsoft Teams', find: 'Teams', why: 'Requests from your team get buried in chat. Dot can catch what is waiting on you.' },
  { name: 'Dropbox', find: 'Dropbox', why: 'Dot can find flyers, forms and client-ready files you keep there.' },
  { name: 'Box', find: 'Box', why: 'Dot can find shared documents you keep there.' },
  { name: 'Slack', find: 'Slack', why: 'Dot can catch questions and commitments from your channels.' },
  { name: 'Zoom', find: 'Zoom', why: 'Meeting summaries and transcripts become follow-ups without retyping.' },
  { name: 'Calendly', find: 'Calendly', why: 'Dot can see who booked with you and prepare you for the meeting.' },
  { name: 'DocuSign', find: 'DocuSign', why: 'Dot can see what is still waiting on a signature.' },
  { name: 'Canva', find: 'Canva', why: 'Dot can start flyers and social posts from your brand designs.' },
]

export const TINMAN_PLUGIN = { name: 'Tinman AI (connect in Week 2, Lesson 1)', url: 'https://chatgpt.com/plugins/plugin_asdk_app_6aff9090b25c8191ba88b5ae97b04ef2' }

export const PLUGIN_HOWTO = [
  'Open the plugin link and sign in to ChatGPT if it asks.',
  "Click 'Install plugin' or '+ Connect' in the top right, whichever the page shows. Follow any prompts to finish. When it is connected, the button changes to 'Try in chat'.",
  "To use it, click 'New chat' in the left sidebar. To use a plugin with Dot, open your Dot instead.",
  "Type @ and the start of the plugin name (for example '@Second'), then click it or press Enter. You can also click '+' in the message box and pick it.",
  'Type your question after the plugin tag and press Enter. A guideline answer cites the guideline and page it came from.',
]

export interface AcademyLesson {
  id: string
  module: number
  position: number
  title: string
  slug: string
  estimated_minutes: number
  required: boolean
  objective: string
  concept: string
  why: string
  steps: string[]
  step_images?: Record<string, string[]>
  prompt_template: string
  prompt_label?: string
  extra_prompts?: { title: string; text: string; optional?: boolean; by_hand?: boolean }[]
  /** Step index (0-based) each prompt card sits under, keyed by 'main', 'lead' or the card title. */
  prompt_steps?: Record<string, number>
  expected_files: string[]
  exercise: string
  safety: string
  checklist: ChecklistItem[]
  troubleshooting: string
  done_when?: string
  summary?: string
  intro?: string
  caution?: string
  step_image_alts?: Record<string, string>
  step_blocks?: Record<string, StepBlock[]>
  example_output?: { title: string; text: string }
  lead_prompt?: { title: string; text: string }
  sections?: { anchor: string; place: 'steps' | 'checklist'; title: string; text: string; table?: string[][]; after?: string }[]
  prerequisites: string[]
  video_url: string | null
  video_brief: string
  module_slug: string
}

const curriculum = curriculumData as unknown as { course: { slug: string; title: string; overview: string; modules: AcademyModule[] }; lessons: AcademyLesson[] }

export const overview: string = curriculum.course.overview
export const modules: AcademyModule[] = curriculum.course.modules
export const lessons: AcademyLesson[] = curriculum.lessons

export function getLesson(moduleSlug: string, lessonSlug: string): AcademyLesson | null {
  return lessons.find(l => l.module_slug === moduleSlug && l.slug === lessonSlug) ?? null
}

export function getLessonsForModule(moduleSlug: string): AcademyLesson[] {
  return lessons.filter(l => l.module_slug === moduleSlug).sort((a, b) => a.position - b.position)
}

export function getModule(slug: string): AcademyModule | null {
  return modules.find(m => m.slug === slug) ?? null
}

export function getPrevNext(lesson: AcademyLesson): { prev: AcademyLesson | null; next: AcademyLesson | null } {
  const all = [...lessons].sort((a, b) => a.module !== b.module ? a.module - b.module : a.position - b.position)
  const idx = all.findIndex(l => l.id === lesson.id)
  return { prev: idx > 0 ? all[idx - 1] : null, next: idx < all.length - 1 ? all[idx + 1] : null }
}

export function totalRequired(): number {
  return lessons.filter(l => l.required).length
}
