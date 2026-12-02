'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { BetterDisclaimer } from '@/lib/disclaimer'
import LeadCaptureModal from '@/components/LeadCaptureModal'

interface SAScenario {
  header: string
  rate: number
  apr: number
  payment: number
}

interface PageData {
  id: string
  slug: string
  created_by: string
  sales_price: number
  quote_date: string
  scenarios: SAScenario[]
  advisor_name: string | null
  advisor_title: string | null
  advisor_phone: string | null
  advisor_email: string | null
  advisor_photo: string | null
  advisor_nmls: string | null
  schedule_url: string | null
  apply_url: string | null
  bntouch_user_id: string | null
  subheadline: string | null
}

const NAVY = '#0A2540'
const ACCENT = '#5BCBF5'
const WHITE = '#fff'

function fmt(n: number) { return '$' + Math.round(n).toLocaleString() }
function fmtRate(n: number) { return n.toFixed(3).replace(/\.?0+$/, '') + '%' }

export default function PageClient({ slug }: { slug: string }) {
  const [page, setPage] = useState<PageData | null>(null)
  const [loading, setLoading] = useState(true)
  const [showLead, setShowLead] = useState(false)

  useEffect(() => {
    const sb = createClient()
    async function load() {
      const { data: row } = await sb.from('seller_advantage_pages').select('*').eq('slug', slug).single()
      if (!row) { setLoading(false); return }
      const { data: prof } = await sb.from('profiles')
        .select('full_name, title, phone, email, headshot_url, nmls, schedule_url, apply_url, bntouch_user_id')
        .eq('id', row.created_by).single()
      setPage({
        ...row,
        advisor_name: prof?.full_name ?? null,
        advisor_title: prof?.title ?? null,
        advisor_phone: prof?.phone ?? null,
        advisor_email: prof?.email ?? null,
        advisor_photo: prof?.headshot_url ?? null,
        advisor_nmls: prof?.nmls ?? null,
        schedule_url: prof?.schedule_url ?? null,
        apply_url: prof?.apply_url ?? null,
        bntouch_user_id: prof?.bntouch_user_id ?? null,
      })
      setLoading(false)
    }
    load()
  }, [slug])

  if (loading) return (
    <div style={{ minHeight: '100vh', background: NAVY, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ color: ACCENT, fontSize: 16 }}>Loading…</div>
    </div>
  )
  if (!page) return (
    <div style={{ minHeight: '100vh', background: NAVY, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ color: WHITE, fontSize: 16 }}>Page not found.</div>
    </div>
  )

  const scenarios = page.scenarios ?? []
  const baseline = scenarios[0]?.payment ?? 0
  const qd = page.quote_date
    ? new Date(page.quote_date + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    : null
  const disclaimer = `Illustrative example only, rates quoted as of ${qd ?? 'the date shown'}. ${page.sales_price ? `Based on a purchase price of ${fmt(page.sales_price)}. ` : ''}${scenarios.map(s => `${s.header}: ${fmtRate(s.rate)} interest rate (${fmtRate(s.apr)} APR), estimated total monthly payment of ${fmt(s.payment)}.`).join(' ')} Payments include estimated P&I, mortgage insurance, taxes and insurance. Rates and programs subject to change. Not a commitment to lend. All loans subject to credit approval. NEO Home Loans is an equal housing lender. Educational purposes only. Your actual rate, payment, and costs could be higher. Get an official Loan Estimate before choosing a loan.`

  const ff = `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`

  return (
    <div style={{ fontFamily: ff, background: '#F0F4F8', minHeight: '100vh', color: NAVY }}>
      <style>{`
        .sa-hero { padding: 32px 20px 28px; }
        .sa-apply-btn { position: absolute; top: 20px; right: 20px; }
        .sa-logo { height: 34px; display: block; margin: 0 auto 16px; object-fit: contain; }
        .sa-h1 { font-size: clamp(28px, 5.5vw, 64px); }
        .sa-sub { font-size: 15px; }
        .sa-price-pill { padding: 10px 20px; gap: 16px; }
        .sa-price-num { font-size: 20px; }
        .sa-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 14px; padding: 0 16px; }
        .sa-card { padding: 22px 20px; border-radius: 18px; }
        .sa-rate-num { font-size: clamp(52px, 7vw, 76px); }
        .sa-payment-num { font-size: 26px; }
        .sa-steps-box { padding: 28px 32px; }
        .sa-how-grid { gap: 28px; }
        .sa-form-grid { grid-template-columns: 1fr 1fr; }
        .sa-contact-pad { padding: 56px 24px; }
        @media (max-width: 640px) {
          .sa-hero { padding: 20px 16px 20px; text-align: center; }
          .sa-apply-btn { position: static; display: block; text-align: center; margin: 0 auto 16px; width: fit-content; }
          .sa-logo { height: 28px; margin: 0 auto 12px; }
          .sa-h1 { font-size: 30px; line-height: 1.1; text-align: center; }
          .sa-sub { font-size: 14px; text-align: center; }
          .sa-price-pill { flex-direction: column; gap: 8px; padding: 12px 16px; }
          .sa-price-num { font-size: 22px; }
          .sa-cards { grid-template-columns: 1fr; gap: 10px; padding: 0 12px; }
          .sa-card { padding: 20px 18px; border-radius: 16px; text-align: center; }
          .sa-card-label { text-align: center; }
          .sa-rate-num { font-size: 58px; text-align: center; }
          .sa-payment-num { font-size: 28px; text-align: center; }
          .sa-savings-badge { align-self: center !important; }
          .sa-card-stats { align-items: center; }
          .sa-steps-box { padding: 22px 20px; }
          .sa-step { text-align: center; align-items: center !important; flex-direction: column !important; gap: 8px !important; }
          .sa-how-grid { grid-template-columns: 1fr !important; gap: 16px; }
          .sa-how-card { text-align: center; }
          .sa-how-icon { margin: 0 auto 14px; }
          .sa-form-grid { grid-template-columns: 1fr; }
          .sa-contact-pad { padding: 40px 16px; }
          .sa-advisor-card { text-align: center; flex-direction: column !important; align-items: center !important; }
          .sa-cta-row { justify-content: center; }
          .sa-divider { margin: 0 auto; }
          .sa-pill-divider { display: none; }
        }
      `}</style>

      {/* ── Hero + Cards combined above the fold ── */}
      <div style={{ background: NAVY, position: 'relative', overflow: 'hidden', paddingBottom: 40 }}>
        {/* decorative rings */}
        <div style={{ position: 'absolute', top: '30%', left: '50%', transform: 'translate(-50%,-50%)', width: 900, height: 900, borderRadius: '50%', border: `1px solid rgba(91,203,245,0.05)`, pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', top: '30%', left: '50%', transform: 'translate(-50%,-50%)', width: 600, height: 600, borderRadius: '50%', border: `1px solid rgba(91,203,245,0.08)`, pointerEvents: 'none' }} />

        {/* Tight hero text */}
        <div className="sa-hero" style={{ textAlign: 'center', position: 'relative' }}>
          {/* Apply Now */}
          {page.apply_url && (
            <a href={page.apply_url} target="_blank" rel="noopener noreferrer" className="sa-apply-btn"
              style={{ background: '#0369A1', color: WHITE, fontWeight: 700, fontSize: 13, padding: '8px 18px', borderRadius: 8, textDecoration: 'none' }}>
              Apply Now
            </a>
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="https://mettlehq.com/wp-content/uploads/2023/06/NEO_LOGO_HORIZ_WHITE-1.png" alt="NEO Home Loans" className="sa-logo" />

          <div style={{ display: 'inline-block', border: `1px solid rgba(91,203,245,0.4)`, color: ACCENT, fontSize: 10, fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase', padding: '4px 14px', borderRadius: 20, marginBottom: 14 }}>
            NEO Financing Incentive
          </div>

          <h1 className="sa-h1" style={{ color: WHITE, fontWeight: 900, margin: '0 0 10px', lineHeight: 1.05, letterSpacing: '-0.03em' }}>
            Love the House.<br />
            <span style={{ color: ACCENT }}>Not the Monthly Payment?</span>
          </h1>
          {page.subheadline && (
            <p className="sa-sub" style={{ color: 'rgba(255,255,255,0.6)', margin: '0 auto 20px', maxWidth: 520, lineHeight: 1.65 }}>
              {page.subheadline}
            </p>
          )}

          {page.sales_price > 0 && (
            <div className="sa-price-pill" style={{ display: 'inline-flex', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 12, marginBottom: 20 }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase', color: ACCENT, marginBottom: 3 }}>Ex. Home Price</div>
                <div className="sa-price-num" style={{ fontWeight: 900, color: WHITE, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' }}>{fmt(page.sales_price)}</div>
              </div>
              {qd && (
                <>
                  <div className="sa-pill-divider" style={{ width: 1, height: 36, background: 'rgba(255,255,255,0.12)' }} />
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)', marginBottom: 3 }}>Rates As Of</div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'rgba(255,255,255,0.75)' }}>{qd}</div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Rate cards — inside the navy section so they're above the fold */}
        <div style={{ maxWidth: 1020, margin: '0 auto' }}>
          <div className="sa-cards">
            {scenarios.map((s, i) => {
              const savings = i > 0 && baseline > 0 ? baseline - s.payment : 0
              const annualSavings = savings * 12
              const isMarket = i === 0
              const cardAccent = i === 2 ? '#34D399' : ACCENT
              return (
                <div key={i} className="sa-card" style={{
                  background: isMarket ? 'rgba(255,255,255,0.05)' : `linear-gradient(135deg, rgba(${i===2?'52,211,153':'91,203,245'},0.12) 0%, rgba(10,37,64,0) 100%)`,
                  border: `1.5px solid ${isMarket ? 'rgba(255,255,255,0.1)' : cardAccent + '60'}`,
                  boxShadow: isMarket ? 'none' : `0 0 40px ${cardAccent}18`,
                  position: 'relative', overflow: 'hidden',
                }}>
                  {/* glow orb */}
                  <div style={{ position: 'absolute', top: -40, right: -40, width: 160, height: 160, borderRadius: '50%', background: cardAccent, opacity: isMarket ? 0.03 : 0.08, filter: 'blur(20px)' }} />

                  <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase', color: cardAccent, marginBottom: 14 }}>
                    {s.header}
                  </div>

                  {/* Rate — the hero stat */}
                  <div style={{ marginBottom: 16 }}>
                    <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.35)', marginBottom: 4 }}>Interest Rate</div>
                    <div className="sa-rate-num" style={{ fontWeight: 900, color: WHITE, lineHeight: 1, letterSpacing: '-0.04em', fontVariantNumeric: 'tabular-nums' }}>
                      {fmtRate(s.rate)}
                    </div>
                  </div>

                  {!isMarket && savings > 0 && (
                    <div style={{ display: 'inline-flex', alignItems: 'center', background: `${cardAccent}20`, border: `1px solid ${cardAccent}50`, borderRadius: 20, padding: '5px 12px', marginBottom: 14, alignSelf: 'flex-start' }}>
                      <span style={{ fontSize: 13, fontWeight: 800, color: cardAccent }}>Save {fmt(savings)}/mo</span>
                    </div>
                  )}

                  <div style={{ borderTop: `1px solid ${isMarket ? 'rgba(255,255,255,0.08)' : cardAccent + '22'}`, paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div>
                      <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.35)', marginBottom: 3 }}>Monthly Payment</div>
                      <div className="sa-payment-num" style={{ fontWeight: 900, color: WHITE, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums' }}>{fmt(s.payment)}</div>
                    </div>

                    {!isMarket && annualSavings > 0 && (
                      <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)' }}>{fmt(annualSavings)}/yr vs. market</div>
                    )}
                    {isMarket && <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.25)' }}>Standard market financing</div>}
                    <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.25)', marginTop: 2 }}>APR {fmtRate(s.apr)}</div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* CTA below cards */}
          <div style={{ textAlign: 'center', marginTop: 36 }}>
            <div style={{ fontSize: 'clamp(22px,3vw,32px)', fontWeight: 900, color: WHITE, letterSpacing: '-0.02em', marginBottom: 10 }}>
              Ready to See Your Numbers?
            </div>
            <div style={{ fontSize: 15, color: 'rgba(255,255,255,0.6)', marginBottom: 24, maxWidth: 420, margin: '0 auto 24px' }}>
              Contact us to see how you can qualify for below market interest rates.
            </div>
            <button
              onClick={() => setShowLead(true)}
              style={{ display: 'inline-block', background: ACCENT, color: NAVY, fontWeight: 800, fontSize: 16, padding: '14px 40px', borderRadius: 10, border: 'none', cursor: 'pointer', letterSpacing: '-0.01em', boxShadow: `0 4px 24px ${ACCENT}44` }}>
              Show Me My Options →
            </button>
          </div>
        </div>
      </div>

      {/* ── Contact ── */}
      {showLead && (
        <LeadCaptureModal
          address={page.advisor_name ? `Seller Advantage — ${page.advisor_name}` : 'Seller Advantage'}
          advisorName={page.advisor_name}
          advisorEmail={page.advisor_email}
          advisorUserId={page.created_by}
          bntouchUserId={page.bntouch_user_id}
          scheduleUrl={page.schedule_url}
          pageId={page.id}
          pageType="seller_advantage"
          onDismiss={() => setShowLead(false)}
        />
      )}

      {/* ── Disclaimer ── */}
      <div style={{ background: '#F8FAFC', borderTop: '1px solid #E2E8F0', padding: '28px 24px' }}>
        <div style={{ maxWidth: 820, margin: '0 auto' }}>
          <p style={{ margin: '0 0 16px', fontSize: 11, color: '#94A3B8', lineHeight: 1.8 }}><strong style={{ color: '#64748B' }}>Disclaimer: </strong>{disclaimer}</p>
          <BetterDisclaimer />
        </div>
      </div>
    </div>
  )
}
