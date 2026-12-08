'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import OpenHousePage from '@/app/open-house/[slug]/PageClient'

// Thin wrapper: fetch the sign_rider row, merge open house data by address, then render
// identically to the open house landing page.
export default function SignRiderPage({ slug }: { slug: string }) {
  const [mergedSlug, setMergedSlug] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const sb = createClient()
    sb.from('open_house_pages')
      .select('address, slug')
      .eq('slug', slug)
      .eq('page_type', 'sign_rider')
      .eq('status', 'active')
      .limit(1)
      .then(async ({ data, error: e }) => {
        if (e || !data || data.length === 0) {
          // Fall back: try rendering as open_house directly with same slug
          setMergedSlug(slug)
          return
        }
        const address = data[0].address
        if (!address) { setMergedSlug(slug); return }

        // Find linked open house by address
        const { data: ohRows } = await sb
          .from('open_house_pages')
          .select('slug')
          .eq('address', address)
          .eq('page_type', 'open_house')
          .eq('status', 'active')
          .limit(1)

        if (ohRows && ohRows.length > 0) {
          setMergedSlug(ohRows[0].slug)
        } else {
          // No linked open house — render sign rider row directly
          setMergedSlug(slug)
        }
      })
  }, [slug])

  if (error) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ color: '#6B7280' }}>{error}</div>
    </div>
  )

  if (!mergedSlug) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ color: '#6B7280', fontSize: 16 }}>Loading…</div>
    </div>
  )

  return <OpenHousePage slug={mergedSlug} pageType="open_house" />
}
