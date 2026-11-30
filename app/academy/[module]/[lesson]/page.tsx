import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getLesson, getModule, getPrevNext, lessons } from '@/lib/academy'
import LessonClient from './LessonClient'

export default async function LessonPage({ params }: { params: Promise<{ module: string; lesson: string }> }) {
  const { module: moduleSlug, lesson: lessonSlug } = await params

  const lesson = getLesson(moduleSlug, lessonSlug)
  const mod = getModule(moduleSlug)
  if (!lesson || !mod) notFound()

  const { prev, next } = getPrevNext(lesson)

  // Global step number across all lessons sorted by module+position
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

  return (
    <LessonClient
      lesson={lesson}
      mod={mod}
      prev={prev ?? null}
      next={next ?? null}
      stepNumber={stepNumber}
      totalSteps={totalSteps}
      initialProgress={progressRow ?? null}
      userId={user!.id}
    />
  )
}
