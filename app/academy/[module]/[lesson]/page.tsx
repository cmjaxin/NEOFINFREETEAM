import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getLesson, getModule, getPrevNext, getLessonsForModule, lessons } from '@/lib/academy'
import LessonClient from './LessonClient'

export default async function LessonPage({ params }: { params: Promise<{ module: string; lesson: string }> }) {
  const { module: moduleSlug, lesson: lessonSlug } = await params

  const lesson = getLesson(moduleSlug, lessonSlug)
  const mod = getModule(moduleSlug)
  if (!lesson || !mod) {
    // Old links from before lessons moved weeks
    const slug = lessonSlug === 'tinman-preapproval-letter' ? 'install-and-connect-tinman-ai' : lessonSlug
    const moved = lessons.find(l => l.slug === slug)
    if (moved) redirect(`/academy/${moved.module_slug}/${moved.slug}`)
    notFound()
  }

  const { prev, next } = getPrevNext(lesson)
  const moduleLessons = getLessonsForModule(moduleSlug)

  const allSorted = [...lessons].sort((a, b) => a.module !== b.module ? a.module - b.module : a.position - b.position)
  const stepNumber = allSorted.findIndex(l => l.id === lesson.id) + 1
  const totalSteps = allSorted.length

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: progressRow } = await supabase
    .from('academy_progress')
    .select('status, checklist')
    .eq('user_id', user!.id)
    .eq('lesson_id', lesson.id)
    .single()

  const { data: allProgress } = await supabase
    .from('academy_progress')
    .select('lesson_id, status')
    .eq('user_id', user!.id)

  const completedIds = new Set((allProgress ?? []).filter(r => r.status === 'completed').map(r => r.lesson_id))

  return (
    <LessonClient
      lesson={lesson}
      mod={mod}
      moduleLessons={moduleLessons}
      completedIds={[...completedIds]}
      prev={prev ?? null}
      next={next ?? null}
      stepNumber={stepNumber}
      totalSteps={totalSteps}
      initialProgress={progressRow ?? null}
      userId={user!.id}
    />
  )
}
