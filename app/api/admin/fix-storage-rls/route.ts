import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'admin') return NextResponse.json({ error: 'Admin only' }, { status: 403 })

  // These require service role — run via Supabase SQL editor if this returns an error
  const statements = [
    `CREATE POLICY IF NOT EXISTS "Authenticated users can upload marketing assets" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'marketing-assets')`,
    `CREATE POLICY IF NOT EXISTS "Authenticated users can update marketing assets" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'marketing-assets')`,
  ]

  const results: string[] = []
  for (const sql of statements) {
    const { error } = await supabase.rpc('exec_sql', { query: sql }).single() as any
    if (error) results.push(`SKIP (needs service role): ${error.message}`)
    else results.push('OK')
  }

  return NextResponse.json({ results, note: 'If any show SKIP, run supabase/migrations/20261208_storage_rls.sql in Supabase SQL Editor' })
}
