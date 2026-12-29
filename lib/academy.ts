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
  | { type: 'prompt' | 'example' | 'note'; title: string; text: string }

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
  extra_prompts?: { title: string; text: string; optional?: boolean }[]
  expected_files: string[]
  exercise: string
  safety: string
  checklist: ChecklistItem[]
  troubleshooting: string
  done_when?: string
  summary?: string
  step_image_alts?: Record<string, string>
  step_blocks?: Record<string, StepBlock[]>
  example_output?: { title: string; text: string }
  prerequisites: string[]
  video_url: string | null
  video_brief: string
  module_slug: string
}

const curriculum = curriculumData as unknown as { course: { slug: string; title: string; modules: AcademyModule[] }; lessons: AcademyLesson[] }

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
