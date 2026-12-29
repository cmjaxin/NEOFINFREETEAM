import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { lessons } from '@/lib/academy'
import { askHelper, cleanHistory, HelpError, HELP_DAILY_LIMIT } from '@/lib/academy-help'

export const maxDuration = 60

const fail = (error: string, status: number) => NextResponse.json({ error }, { status })

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return fail('You’ve been signed out. Refresh the page and sign in again.', 401)

    const { data: membership } = await supabase
      .from('academy_memberships').select('status').eq('user_id', user.id).single()
    if (membership?.status !== 'active') return fail('You don’t have Academy access.', 403)

    const body = await req.json().catch(() => null)
    const lesson = lessons.find(l => l.id === body?.lessonId)
    const messages = cleanHistory(body?.messages)
    if (!lesson || !messages) return fail('That message didn’t go through. Please try again.', 400)

    // The question log also drives the daily limit. If it is unavailable, still answer.
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    const { count, error: countError } = await supabase
      .from('academy_help_questions')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .gte('created_at', since)
    if (countError) console.error('[academy-help] question log unavailable:', countError.message)
    if ((count ?? 0) >= HELP_DAILY_LIMIT) return fail('You’ve reached today’s question limit. Try again tomorrow or ask your admin.', 429)

    const { data: row, error: insertError } = await supabase
      .from('academy_help_questions')
      .insert({ user_id: user.id, user_email: user.email, lesson_id: lesson.id, question: messages[messages.length - 1].content })
      .select('id')
      .single()
    if (insertError) console.error('[academy-help] question not saved:', insertError.message)

    const answer = await askHelper(lesson, messages)

    if (row) {
      const { error } = await supabase.from('academy_help_questions').update({ answer }).eq('id', row.id)
      if (error) console.error('[academy-help] answer not saved:', error.message)
    }
    return NextResponse.json({ answer })
  } catch (err) {
    if (err instanceof HelpError) return fail(err.message, 422)
    console.error('[academy-help]', err)
    return fail('The helper is having trouble right now. Press Try again in a moment.', 502)
  }
}
