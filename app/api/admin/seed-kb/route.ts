import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'admin') return NextResponse.json({ error: 'Admin only' }, { status: 403 })

  const { docs, assistantId } = await req.json()
  if (!Array.isArray(docs)) return NextResponse.json({ error: 'Invalid payload' }, { status: 400 })

  // Delete existing docs for this assistant first (clean replace)
  if (assistantId) {
    const { error: delError } = await supabase
      .from('ai_documents')
      .delete()
      .eq('assistant_id', assistantId)
    if (delError) return NextResponse.json({ error: `Delete failed: ${delError.message}` }, { status: 500 })
  }

  const rows = docs.map((d: any) => ({
    assistant_id: d.assistant_id,
    title: d.title,
    content: d.content,
    uploaded_by: user.id,
    active: true,
  }))

  const { error } = await supabase.from('ai_documents').insert(rows)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ ok: true, inserted: rows.length })
}
