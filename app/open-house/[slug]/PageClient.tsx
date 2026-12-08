'use client'
import React, { useState, useEffect, useRef } from 'react'
import LeadCaptureModal from '@/components/LeadCaptureModal'
import { createClient } from '@/lib/supabase/client'

const C = {
  navy: '#0A2540', accent: '#5BCBF5', white: '#fff',
  bg: '#F4F6F8', border: '#E4E8EC', muted: '#6B7280',
  dim: '#374151', text: '#1F2937',
}

function fmtPrice(n: number) {
  return '$' + Math.round(n).toLocaleString()
}

function loomIdFromUrl(url: string): string | null {
  try {
    const match = url.match(/loom\.com\/(?:share|embed)\/([a-zA-Z0-9]+)/)
    return match?.[1] ?? null
  } catch { return null }
}

// ─── Photo Gallery ─────────────────────────────────────────────────────────────
function PhotoGallery({ photos, address }: { photos: string[]; address: string }) {
  const [idx, setIdx] = useState(0)
  if (!photos || photos.length === 0) {
    return (
      <div style={{ width: '100%', height: 420, background: '#E4E8EC', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 16 }}>
        <div style={{ fontSize: 64, opacity: 0.3 }}>🏡</div>
      </div>
    )
  }
  return (
    <div style={{ position: 'relative', borderRadius: 16, overflow: 'hidden' }}>
      <img src={photos[idx]} alt={address} className="oh-gallery-img" style={{ width: '100%', objectFit: 'cover', display: 'block' }} />
      {photos.length > 1 && (
        <div>
          <button onClick={() => setIdx(i => (i - 1 + photos.length) % photos.length)}
            style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', background: 'rgba(0,0,0,0.5)', border: 'none', borderRadius: '50%', width: 40, height: 40, color: '#fff', fontSize: 20, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>‹</button>
          <button onClick={() => setIdx(i => (i + 1) % photos.length)}
            style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'rgba(0,0,0,0.5)', border: 'none', borderRadius: '50%', width: 40, height: 40, color: '#fff', fontSize: 20, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>›</button>
          <div style={{ position: 'absolute', bottom: 14, left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: 7 }}>
            {photos.map((_, i) => (
              <button key={i} onClick={() => setIdx(i)}
                style={{ width: i === idx ? 22 : 8, height: 8, borderRadius: 99, background: i === idx ? '#fff' : 'rgba(255,255,255,0.5)', border: 'none', cursor: 'pointer', transition: 'all 0.2s', padding: 0 }} />
            ))}
          </div>
          <div style={{ position: 'absolute', top: 12, right: 12, background: 'rgba(0,0,0,0.5)', color: '#fff', fontSize: 12, padding: '4px 10px', borderRadius: 99 }}>
            {idx + 1} / {photos.length}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Scenario Chart (TCA fallback) ────────────────────────────────────────────
type Scenario = { label: string; down_pct: number; market_rate: number; buydown_rate: number; market_payment: number; buydown_payment: number; loan_type: string; term_years: number; apr: number; piti_schedule?: Array<{rate: number; pi: number; piti: number}> }

// Returns deduplicated year blocks for display: 1 card for no-buydown, 2 for 1-0, 3 for 2-1, 4 for 3-2-1
function cleanLabel(label: string): string {
  return label.replace(/\bLender\s+/gi, '')
}

function getYearCards(s: any): Array<{ yearLabel: string; rate: number; pi: number; piti: number; isLast: boolean }> {
  const sched: Array<{ rate: number; pi: number; piti: number }> = s.piti_schedule ?? []
  if (sched.length === 0) {
    // Fallback: build from top-level fields
    const hasBuydown = s.buydown_rate !== s.market_rate
    if (!hasBuydown) return [{ yearLabel: 'Your Rate', rate: s.market_rate, pi: s.market_payment, piti: s.market_payment, isLast: true }]
    return [
      { yearLabel: 'Year 1', rate: s.buydown_rate, pi: s.buydown_payment, piti: s.buydown_payment, isLast: false },
      { yearLabel: 'Year 2+', rate: s.market_rate, pi: s.market_payment, piti: s.market_payment, isLast: true },
    ]
  }
  // Deduplicate consecutive same-rate entries (all 4 schedule slots → unique rate blocks)
  const deduped: typeof sched = []
  for (const entry of sched) {
    if (deduped.length === 0 || Math.abs(entry.rate - deduped[deduped.length - 1].rate) > 0.0001) {
      deduped.push(entry)
    }
  }
  return deduped.map((entry, i) => {
    const isLast = i === deduped.length - 1
    const yearLabel = isLast ? (deduped.length === 1 ? 'Your Rate' : `Year ${i + 1}+`) : `Year ${i + 1}`
    return { yearLabel, rate: entry.rate, pi: entry.pi, piti: entry.piti, isLast }
  })
}

function ScenarioChart({ scenarios }: { scenarios: Scenario[] }) {
  const NEO = '#0A2540'; const CYAN = '#5BCBF5'
  const maxPmt = Math.max(...scenarios.flatMap(s => [s.market_payment, s.buydown_payment].filter(Boolean)))
  const barMax = Math.ceil(maxPmt / 500) * 500

  return (
    <div style={{ background: '#fff', borderRadius: 14, border: '1px solid #E4E8EC', overflow: 'hidden' }}>
      {/* Header */}
      <div style={{ background: NEO, padding: '14px 20px' }}>
        <div style={{ color: '#fff', fontWeight: 700, fontSize: 15, marginBottom: 4 }}>Payment Comparison</div>
        <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.5)', lineHeight: 1.6 }}>
          Side-by-side look at your financing scenarios — special rate vs. market rate estimates.
        </div>
      </div>

      {/* Chart area */}
      <div style={{ padding: '24px 20px 20px', overflowX: 'auto' }}>
        <div style={{ display: 'flex', gap: 20, minWidth: scenarios.length > 2 ? scenarios.length * 160 : 'auto', alignItems: 'flex-end', justifyContent: 'center' }}>
          {scenarios.map((s, i) => {
            const hasBuydown = s.buydown_rate !== s.market_rate
            const savings = s.market_payment - s.buydown_payment
            const marketH = s.market_payment > 0 ? Math.round((s.market_payment / barMax) * 180) : 0
            const buydownH = s.buydown_payment > 0 ? Math.round((s.buydown_payment / barMax) * 180) : 0
            return (
              <div key={i} style={{ flex: 1, minWidth: 140, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0 }}>
                {/* Bar group */}
                <div style={{ display: 'flex', gap: 6, alignItems: 'flex-end', height: 190, width: '100%', justifyContent: 'center' }}>
                  {/* Market rate bar */}
                  {s.market_payment > 0 && hasBuydown && (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                      <div style={{ fontSize: 10, fontWeight: 700, color: '#9CA3AF' }}>
                        ${s.market_payment.toLocaleString()}
                      </div>
                      <div style={{ width: 48, height: marketH, background: 'rgba(156,163,175,0.3)', border: '1.5px solid #9CA3AF', borderRadius: '6px 6px 0 0', position: 'relative' }} />
                    </div>
                  )}
                  {/* Buydown/special rate bar */}
                  {s.buydown_payment > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                      <div style={{ fontSize: 10, fontWeight: 800, color: NEO }}>
                        ${s.buydown_payment.toLocaleString()}
                      </div>
                      <div style={{ width: hasBuydown ? 48 : 72, height: buydownH, background: `linear-gradient(to top, ${NEO} 0%, #1a4a7c 100%)`, borderRadius: '6px 6px 0 0', position: 'relative' }}>
                        {hasBuydown && savings > 0 && (
                          <div style={{ position: 'absolute', top: -26, left: '50%', transform: 'translateX(-50%)', background: '#16A34A', color: '#fff', fontSize: 9, fontWeight: 800, padding: '2px 6px', borderRadius: 4, whiteSpace: 'nowrap' }}>
                            Save ${savings.toLocaleString()}/mo
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
                {/* Baseline */}
                <div style={{ width: '100%', height: 2, background: '#E4E8EC', marginBottom: 12 }} />
                {/* Rate display */}
                <div style={{ textAlign: 'center', width: '100%' }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 5, flexWrap: 'wrap' }}>
                    {hasBuydown && (
                      <span style={{ fontSize: 11, color: '#9CA3AF', textDecoration: 'line-through' }}>{s.market_rate.toFixed(3)}%</span>
                    )}
                    <span style={{ fontSize: 20, fontWeight: 900, color: NEO }}>{s.buydown_rate.toFixed(3)}%</span>
                  </div>
                  <div style={{ fontSize: 9, fontWeight: 800, color: CYAN, textTransform: 'uppercase', letterSpacing: '0.08em', marginTop: 2 }}>{s.label}</div>
                  <div style={{ fontSize: 10, color: '#6B7280', marginTop: 3 }}>
                    {s.loan_type} · {s.term_years}yr
                    {s.down_pct > 0 ? ` · ${s.down_pct}% down` : ''}
                  </div>
                  {s.apr > 0 && (
                    <div style={{ fontSize: 9, color: '#9CA3AF', marginTop: 2 }}>APR {s.apr.toFixed(3)}%</div>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {/* Legend */}
        {scenarios.some(s => s.buydown_rate !== s.market_rate) && (
          <div style={{ display: 'flex', gap: 20, justifyContent: 'center', marginTop: 20, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#6B7280' }}>
              <div style={{ width: 14, height: 14, background: `linear-gradient(to top, ${NEO} 0%, #1a4a7c 100%)`, borderRadius: 3 }} />
              Special Financing Rate
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#6B7280' }}>
              <div style={{ width: 14, height: 14, background: 'rgba(156,163,175,0.3)', border: '1.5px solid #9CA3AF', borderRadius: 3 }} />
              Market Rate (est.)
            </div>
          </div>
        )}
      </div>

      <div style={{ padding: '10px 20px 14px', borderTop: '1px solid #E4E8EC' }}>
        <p style={{ fontSize: 9, color: '#9CA3AF', lineHeight: 1.6, margin: 0 }}>
          Payments shown are principal &amp; interest estimates only. Rates and payments are not a commitment to lend. Actual rate, payment, and costs depend on credit profile, down payment, and market conditions at time of application.
        </p>
      </div>
    </div>
  )
}

function ScenarioTable({ scenarios, listPrice }: { scenarios: Scenario[]; listPrice?: number }) {
  const NEO = '#0A2540'; const CYAN = '#5BCBF5'; const BORDER = '#E4E8EC'
  const fmtPmt = (n: number) => n > 0 ? '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—'
  const fmtDollar = (n: number) => n > 0 ? '$' + Math.round(n).toLocaleString() : '—'
  const fmtPct = (n: number) => n > 0 ? n.toFixed(3) + '%' : '—'

  // Build rows: year payment rows driven by the max card count across all scenarios
  const allCards = scenarios.map(s => getYearCards(s))
  const maxYears = Math.max(...allCards.map(c => c.length))

  const rows: Array<{ label: string; values: React.ReactNode[] }> = []

  // Loan type + term
  rows.push({ label: 'Loan Type', values: scenarios.map(s => [s.loan_type, s.term_years ? `${s.term_years}-Year` : ''].filter(Boolean).join(' · ') || '—') })

  // Down payment
  rows.push({ label: 'Down Payment', values: scenarios.map(s => {
    if (!s.down_pct) return '—'
    const dp = listPrice ? fmtDollar(listPrice * s.down_pct / 100) + ` (${s.down_pct}%)` : `${s.down_pct}%`
    return dp
  })})

  // Note rate
  rows.push({ label: 'Note Rate', values: scenarios.map(s => fmtPct(s.market_rate)) })

  // Year payment rows
  for (let yi = 0; yi < maxYears; yi++) {
    const isFirst = yi === 0
    rows.push({
      label: maxYears === 1 ? 'Monthly Payment' : (yi === maxYears - 1 ? `Year ${yi + 1}+ Payment` : `Year ${yi + 1} Payment`),
      values: allCards.map((cards) => {
        const card = cards[yi]
        if (!card) return '—'
        const pmt = card.piti > card.pi ? card.piti : card.pi
        const rateStr = fmtPct(card.rate)
        return (
          <span>
            <span style={{ fontWeight: isFirst && !card.isLast ? 800 : 600 }}>{fmtPmt(pmt)}</span>
            <span style={{ fontSize: 10, color: '#6B7280', marginLeft: 4 }}>@ {rateStr}</span>
          </span>
        )
      }),
    })
  }

  // APR
  rows.push({ label: 'APR', values: scenarios.map(s => fmtPct(s.apr)) })

  // Monthly savings vs market
  const hasAnyBuydown = scenarios.some(s => s.buydown_rate !== s.market_rate)
  const hasTempBuydown = scenarios.some(s => s.buydown_rate < s.market_rate && s.piti_schedule && s.piti_schedule.length > 1)
  if (hasAnyBuydown) {
    const marketPmt = scenarios[0]?.market_payment ?? 0
    rows.push({ label: hasTempBuydown ? 'Yr 1 Mo. Savings vs Market' : 'Mo. Savings vs Market', values: scenarios.map(s => {
      const savings = marketPmt - s.buydown_payment
      if (savings <= 0) return '—'
      return <span style={{ color: '#16A34A', fontWeight: 700 }}>${savings.toLocaleString()}/mo</span>
    })})
  }

  // Total subsidy
  if (scenarios.some(s => (s as any).total_subsidy > 0)) {
    rows.push({ label: 'Total Subsidy', values: scenarios.map(s => fmtDollar((s as any).total_subsidy ?? 0)) })
  }

  return (
    <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, overflow: 'hidden' }}>
      <div style={{ background: NEO, padding: '14px 20px' }}>
        <div style={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>Scenario Comparison</div>
        <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.5)', marginTop: 2 }}>Side-by-side look at all financing options</div>
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr>
              <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: '#6B7280', background: '#F8FAFC', borderBottom: `2px solid ${BORDER}`, minWidth: 160, whiteSpace: 'nowrap' }}>
                &nbsp;
              </th>
              {scenarios.map((s, i) => {
                const isBuydown = s.buydown_rate !== s.market_rate
                return (
                  <th key={i} style={{ padding: '12px 16px', textAlign: 'center', fontSize: 12, fontWeight: 800, color: isBuydown ? '#fff' : NEO, background: isBuydown ? NEO : '#F8FAFC', borderBottom: `2px solid ${BORDER}`, borderLeft: `1px solid ${BORDER}`, minWidth: 160, whiteSpace: 'nowrap' }}>
                    <div>{cleanLabel(s.label)}</div>
                    {isBuydown && (
                      <div style={{ fontSize: 20, fontWeight: 900, color: CYAN, lineHeight: 1.1, marginTop: 4 }}>{s.buydown_rate.toFixed(3)}%</div>
                    )}
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, ri) => (
              <tr key={ri} style={{ background: ri % 2 === 0 ? '#fff' : '#F8FAFC' }}>
                <td style={{ padding: '10px 16px', fontSize: 11, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: `1px solid ${BORDER}`, whiteSpace: 'nowrap' }}>
                  {row.label}
                </td>
                {row.values.map((val, ci) => (
                  <td key={ci} style={{ padding: '10px 16px', textAlign: 'center', fontWeight: 600, color: NEO, borderBottom: `1px solid ${BORDER}`, borderLeft: `1px solid ${BORDER}` }}>
                    {val}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ─── Shared flyer helpers ─────────────────────────────────────────────────────
function buildScenarioTableHtml(scenarios: Scenario[], listPrice?: number): string {
  if (!scenarios || scenarios.length === 0) return ''
  const NEO = '#0A2540'; const CYAN = '#5BCBF5'; const BORDER = '#E4E8EC'
  const fp = (n: number) => n > 0 ? '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—'
  const fd = (n: number) => n > 0 ? '$' + Math.round(n).toLocaleString() : '—'
  const fpc = (n: number) => n > 0 ? n.toFixed(3) + '%' : '—'
  function yearCards(s: Scenario) {
    const sched = s.piti_schedule ?? []
    if (sched.length === 0) {
      const hb = s.buydown_rate !== s.market_rate
      if (!hb) return [{ label: 'Your Rate', rate: s.market_rate, pmt: s.buydown_payment, isLast: true }]
      return [{ label: 'Year 1', rate: s.buydown_rate, pmt: s.buydown_payment, isLast: false }, { label: 'Year 2+', rate: s.market_rate, pmt: s.market_payment, isLast: true }]
    }
    const deduped: typeof sched = []
    for (const e of sched) { if (deduped.length === 0 || Math.abs(e.rate - deduped[deduped.length - 1].rate) > 0.0001) deduped.push(e) }
    return deduped.map((e, i) => { const isLast = i === deduped.length - 1; const pmt = e.piti > e.pi ? e.piti : e.pi; return { label: isLast ? (deduped.length === 1 ? 'Your Rate' : `Year ${i + 1}+`) : `Year ${i + 1}`, rate: e.rate, pmt, isLast } })
  }
  const allCards = scenarios.map(yearCards)
  const maxYears = Math.max(...allCards.map(c => c.length))
  const hasAnyBuydown = scenarios.some(s => s.buydown_rate !== s.market_rate)
  const marketPmt = scenarios[0]?.market_payment ?? 0
  const thCols = scenarios.map(s => { const isBd = s.buydown_rate !== s.market_rate; const lbl = s.label.replace(/\bLender\s+/gi, ''); return `<th style="padding:7px 10px;text-align:center;font-size:9px;font-weight:800;color:${isBd ? '#fff' : NEO};background:${isBd ? NEO : '#F8FAFC'};border-bottom:1.5px solid ${BORDER};border-left:1px solid ${BORDER};white-space:nowrap;-webkit-print-color-adjust:exact;print-color-adjust:exact;">${lbl}${isBd ? `<div style="font-size:16px;font-weight:900;color:${CYAN};line-height:1.1;margin-top:2px;">${s.buydown_rate.toFixed(3)}%</div>` : ''}</th>` }).join('')
  function dataRow(label: string, vals: string[], highlight = false) {
    const cells = vals.map(v => `<td style="padding:6px 10px;text-align:center;font-size:9px;font-weight:${highlight ? 700 : 500};color:${NEO};border-bottom:1px solid ${BORDER};border-left:1px solid ${BORDER};">${v}</td>`).join('')
    return `<tr style="background:${highlight ? '#EBF8FF' : '#fff'};"><td style="padding:6px 10px;font-size:8px;font-weight:700;color:#6B7280;text-transform:uppercase;letter-spacing:0.05em;border-bottom:1px solid ${BORDER};white-space:nowrap;">${label}</td>${cells}</tr>`
  }
  let rows = ''
  rows += dataRow('Loan Type', scenarios.map(s => [s.loan_type, s.term_years ? `${s.term_years}-Yr` : ''].filter(Boolean).join(' ')))
  rows += dataRow('Down Payment', scenarios.map(s => !s.down_pct ? '—' : (listPrice ? fd(listPrice * s.down_pct / 100) + ` (${s.down_pct}%)` : `${s.down_pct}%`)))
  rows += dataRow('Note Rate', scenarios.map(s => fpc(s.market_rate)))
  for (let yi = 0; yi < maxYears; yi++) {
    const isFirst = yi === 0
    const rowLabel = maxYears === 1 ? 'Monthly Payment' : (yi === maxYears - 1 ? `Year ${yi + 1}+ Payment` : `Year ${yi + 1} Payment`)
    const vals = allCards.map(cards => { const card = cards[yi]; if (!card) return '—'; return `<span style="font-weight:${isFirst && !card.isLast ? 800 : 600}">${fp(card.pmt)}</span> <span style="font-size:7px;color:#6B7280;">@ ${fpc(card.rate)}</span>` })
    rows += dataRow(rowLabel, vals, isFirst)
  }
  rows += dataRow('APR', scenarios.map(s => fpc(s.apr)))
  const hasTempBuydown = scenarios.some(s => s.buydown_rate < s.market_rate && s.piti_schedule && s.piti_schedule.length > 1)
  if (hasAnyBuydown) rows += dataRow(hasTempBuydown ? 'Yr 1 Mo. Savings vs Market' : 'Mo. Savings vs Market', scenarios.map(s => { const sv = marketPmt - s.buydown_payment; return sv > 0 ? `<span style="color:#16A34A;font-weight:700;">$${sv.toLocaleString()}/mo</span>` : '—' }))
  if (scenarios.some(s => (s as any).total_subsidy > 0)) rows += dataRow('Total Subsidy', scenarios.map(s => fd((s as any).total_subsidy ?? 0)))
  return `<div style="border:1px solid ${BORDER};border-radius:8px;overflow:hidden;-webkit-print-color-adjust:exact;print-color-adjust:exact;"><div style="background:${NEO};padding:7px 12px;display:flex;align-items:center;gap:8px;-webkit-print-color-adjust:exact;print-color-adjust:exact;"><div style="width:6px;height:6px;border-radius:50%;background:${CYAN};flex-shrink:0;"></div><span style="font-size:9px;font-weight:800;color:#fff;text-transform:uppercase;letter-spacing:0.1em;">Financing Scenarios</span></div><div style="overflow-x:auto;"><table style="width:100%;border-collapse:collapse;"><thead><tr><th style="padding:7px 10px;text-align:left;font-size:8px;font-weight:700;color:#6B7280;background:#F8FAFC;border-bottom:1.5px solid ${BORDER};white-space:nowrap;">&nbsp;</th>${thCols}</tr></thead><tbody>${rows}</tbody></table></div></div>`
}

// ─── Flyer Generator ──────────────────────────────────────────────────────────
function openFlyer(page: PageData) {
  const NEO = '#0A2540'
  const CYAN = '#5BCBF5'
  const photos = page.photos ?? []
  const hero = photos[0] ?? ''
  const small = [photos[1] ?? '', photos[2] ?? '', photos[3] ?? '']
  const desc = (page.description ?? '').slice(0, 900)
  const price = Number(page.list_price) > 0 ? '$' + Math.round(page.list_price).toLocaleString() : ''
  const location = [page.city, page.state, page.zip].filter(Boolean).join(', ')
  const advisorNmls = page.advisor_nmls ? `NMLS# ${page.advisor_nmls}` : ''
  const partnerNmls = page.partner_nmls ? `NMLS# ${page.partner_nmls}` : ''
  const stats = [
    page.beds ? `${page.beds} Beds` : '',
    page.baths ? `${page.baths} Baths` : '',
    page.sqft ? `${page.sqft.toLocaleString()} Sq Ft` : '',
    page.lot_size ? `${page.lot_size} Lot` : '',
    page.year_built ? `Built ${page.year_built}` : '',
  ].filter(Boolean)

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>Open House — ${page.address}</title>
<style>
* { box-sizing: border-box; margin: 0; padding: 0; }
@page { size: letter portrait; margin: 0; }
html, body { width: 8.5in; height: 11in; overflow: hidden; font-family: 'Arial', Helvetica, sans-serif; background: #fff; }
.hero { position: relative; width: 100%; height: 3.1in; overflow: hidden; background: #CBD5E1; }
.hero img { width: 100%; height: 100%; object-fit: cover; display: block; }
.hero-fallback { width: 100%; height: 100%; background: linear-gradient(135deg, ${NEO} 0%, #1a4a7c 100%); display: flex; align-items: center; justify-content: center; font-size: 72px; }
.hero-overlay { position: absolute; inset: 0; background: linear-gradient(to top, rgba(10,37,64,0.88) 0%, rgba(10,37,64,0.1) 55%, transparent 100%); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.hero-content { position: absolute; bottom: 0; left: 0; right: 0; padding: 18px 24px 16px; display: flex; align-items: flex-end; justify-content: space-between; }
.hero-address { color: #fff; }
.hero-street { font-size: 22px; font-weight: 900; line-height: 1.1; text-shadow: 0 1px 4px rgba(0,0,0,0.4); }
.hero-city { font-size: 13px; font-weight: 500; opacity: 0.85; margin-top: 3px; }
.hero-logo { display: flex; flex-direction: column; align-items: flex-end; gap: 14px; }
.hero-logo .neo-logo { max-height: 30px; max-width: 110px; object-fit: contain; }
.hero-logo .hero-partner-logo { max-height: 56px; max-width: 180px; object-fit: contain; }
.price-bar { height: 0.55in; background: ${NEO}; display: flex; align-items: center; padding: 0 24px; gap: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.price-tag { font-size: 11px; font-weight: 700; color: rgba(255,255,255,0.5); text-transform: uppercase; letter-spacing: 0.12em; margin-right: 10px; }
.price-value { font-size: 30px; font-weight: 900; color: ${CYAN}; letter-spacing: -0.01em; }
.price-divider { width: 1px; height: 28px; background: rgba(91,203,245,0.25); margin: 0 20px; flex-shrink: 0; }
.stats-row { display: flex; gap: 0; flex-wrap: nowrap; overflow: hidden; }
.stat-chip { font-size: 10px; font-weight: 700; color: rgba(255,255,255,0.85); padding: 0 12px; white-space: nowrap; border-right: 1px solid rgba(91,203,245,0.2); }
.stat-chip:last-child { border-right: none; }
.main { display: flex; height: 5.97in; }
.left { flex: 0 0 58%; padding: 16px 18px 12px 24px; display: flex; flex-direction: column; gap: 14px; border-right: 1px solid #E4E8EC; overflow: hidden; }
.section-label { font-size: 8px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.14em; color: ${CYAN}; margin-bottom: 5px; }
.desc-text { font-size: 10px; line-height: 1.75; color: #374151; }
.qr-card { flex: 1; border: 2px solid ${CYAN}; border-radius: 10px; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 0; padding: 18px 14px; background: linear-gradient(160deg, #EBF8FF 0%, #fff 60%); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.qr-card img { width: 130px; height: 130px; display: block; border-radius: 6px; border: 3px solid #fff; box-shadow: 0 3px 12px rgba(10,37,64,0.18); }
.qr-eyebrow { font-size: 7px; font-weight: 900; letter-spacing: 0.2em; text-transform: uppercase; color: ${CYAN}; margin-bottom: 12px; text-align: center; }
.qr-label { margin-top: 12px; font-size: 11px; font-weight: 900; color: ${NEO}; text-align: center; line-height: 1.4; }
.qr-sub { margin-top: 6px; font-size: 8px; color: #475569; text-align: center; line-height: 1.65; padding: 0 8px; }
.right { flex: 0 0 42%; padding: 16px 20px 12px 14px; display: flex; flex-direction: column; gap: 10px; }
.photo-slot { flex: 1; min-height: 0; overflow: hidden; border-radius: 8px; border: 1px solid #E4E8EC; background: #F1F5F9; }
.photo-slot img { width: 100%; height: 100%; object-fit: cover; display: block; border-radius: 8px; }
.photo-empty { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: #CBD5E1; font-size: 28px; }
.contact-bar { height: 0.95in; background: ${NEO}; display: flex; align-items: stretch; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.contact-cell { flex: 1; display: flex; align-items: center; gap: 14px; padding: 0 22px; }
.contact-sep { width: 1px; background: rgba(91,203,245,0.18); margin: 14px 0; flex-shrink: 0; }
.c-photo { width: 44px; height: 44px; border-radius: 50%; object-fit: cover; flex-shrink: 0; border: 2px solid ${CYAN}; }
.c-init { width: 44px; height: 44px; border-radius: 50%; background: rgba(91,203,245,0.12); border: 2px solid rgba(91,203,245,0.35); display: flex; align-items: center; justify-content: center; color: ${CYAN}; font-size: 18px; font-weight: 900; flex-shrink: 0; }
.c-info { color: #fff; }
.c-role { font-size: 8px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: ${CYAN}; margin-bottom: 3px; }
.c-name { font-size: 14px; font-weight: 800; line-height: 1.15; }
.c-detail { font-size: 9px; color: rgba(255,255,255,0.55); margin-top: 5px; line-height: 1.6; }
.footer { height: 0.43in; background: #F8FAFC; border-top: 2px solid ${CYAN}; display: flex; align-items: center; justify-content: space-between; padding: 0 20px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.footer-disc { font-size: 5px; color: #9CA3AF; line-height: 1.4; }
</style>
</head>
<body>
<div class="hero">
  ${hero ? `<img src="${hero}" alt="${page.address}" />` : `<div class="hero-fallback">🏡</div>`}
  <div class="hero-overlay"></div>
  <div class="hero-content">
    <div class="hero-address">
      <div class="hero-street">${page.address}</div>
      ${location ? `<div class="hero-city">${location}</div>` : ''}
    </div>
    <div class="hero-logo">
      ${page.partner_logo ? `<img class="hero-partner-logo" src="${page.partner_logo}" alt="Partner" style="-webkit-print-color-adjust:exact;print-color-adjust:exact;" />` : ''}
      <img class="neo-logo" src="https://8blocks.s3.us-west-1.amazonaws.com/neo/images/logo-allwhite.png" alt="NEO Home Loans" />
    </div>
  </div>
</div>
<div class="price-bar">
  ${price ? `<span class="price-tag">List Price</span><span class="price-value">${price}</span>` : ''}
  ${(price && stats.length > 0) ? `<div class="price-divider"></div>` : ''}
  ${stats.length > 0 ? `<div class="stats-row">${stats.map((s: string) => `<span class="stat-chip">${s}</span>`).join('')}</div>` : ''}
</div>
<div class="main">
  <div class="left">
    ${desc ? `<div><div class="section-label">About This Property</div><p class="desc-text">${desc.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p></div>` : ''}
    ${(page.rate_scenarios && page.rate_scenarios.length > 0)
      ? buildScenarioTableHtml(page.rate_scenarios as Scenario[], page.list_price)
      : `<div class="qr-card"><div class="qr-eyebrow">Financing Info</div><img src="https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(`https://neofinfree.com/open-house/${page.slug}`)}&size=280x280&margin=2&color=0A2540" alt="QR Code" /><div class="qr-label">Scan for Special<br>Financing Options</div><div class="qr-sub">Payment breakdowns, loan scenarios &amp; connect with your mortgage advisor.</div></div>`
    }
  </div>
  <div class="right">
    ${small.map((url: string, i: number) => `<div class="photo-slot">${url ? `<img src="${url}" alt="Photo ${i + 2}" />` : `<div class="photo-empty">🏠</div>`}</div>`).join('')}
  </div>
</div>
<div class="contact-bar">
  ${page.partner_name ? `<div class="contact-cell">${page.partner_photo ? `<img class="c-photo" src="${page.partner_photo}" alt="${page.partner_name}" />` : `<div class="c-init">${(page.partner_name[0] ?? '?').toUpperCase()}</div>`}<div class="c-info"><div class="c-role">${page.partner_title || 'Listing Agent'}</div><div class="c-name">${page.partner_name}</div><div class="c-detail">${[page.partner_phone, page.partner_email, partnerNmls].filter(Boolean).join('<br>')}</div></div></div><div class="contact-sep"></div>` : ''}
  ${page.advisor_name ? `<div class="contact-sep"></div><div class="contact-cell" style="justify-content:flex-end"><div class="c-info" style="text-align:right"><div class="c-role">${page.advisor_title || 'Mortgage Advisor'} · NEO Home Loans</div><div class="c-name">${page.advisor_name}</div><div class="c-detail">${[page.advisor_phone, page.advisor_email, advisorNmls].filter(Boolean).join('<br>')}</div></div>${page.advisor_photo ? `<img class="c-photo" src="${page.advisor_photo}" alt="${page.advisor_name}" />` : `<div class="c-init">${(page.advisor_name[0] ?? '?').toUpperCase()}</div>`}</div>` : ''}
</div>
<div class="footer">
  <span class="footer-disc">BETTER MORTGAGE RESERVES THE RIGHT TO MODIFY OR DISCONTINUE PRODUCTS, PROMOTIONS AND BENEFITS AT ANY TIME WITHOUT NOTICE. Rates and Terms are subject to change at any time without notice and are subject to state restrictions. The Better Home Logo is Registered in the U.S. Patent and Trademark Office. © 2025 Better Home &amp; Finance Holding Company and/or its affiliates. Better is a family of companies. Better Mortgage Corporation provides home loans; Better Real Estate, LLC and Better Real Estate California Inc License #02164055 provides real estate services; Better Cover, LLC sells insurance products; and Better Settlement Services provides title insurance services; and Better Inspect, LLC provides home inspection services. All rights reserved. Home lending products offered by Better Mortgage Corporation. Better Mortgage Corporation is a direct lender. NMLS #330511. 1 World Trade Center, Floor 80, New York, NY 10007. Loans made or arranged pursuant to a California Finance Lenders Law License. Not available in all states. Equal Housing Lender. NMLS Consumer Access.</span>
  <img src="https://ourcpb.bank/wp-content/uploads/2024/03/equal-housing-lender-logo-png-transparent.png" alt="Equal Housing Lender" style="height:22px;width:auto;object-fit:contain;flex-shrink:0;margin-left:10px;" />
</div>
<script>window.onload = function() { window.print(); }</script>
</body>
</html>`

  const blob = new Blob([html], { type: 'text/html' })
  const url = URL.createObjectURL(blob)
  window.open(url, '_blank')
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}

// ─── Main Page ────────────────────────────────────────────────────────────────
interface PageData {
  id: string; slug: string; address: string; city: string; state: string; zip: string
  beds: number; baths: number; sqft: number; lot_size: string; year_built: number
  description: string; photos: string[]; list_price: number; hoa_monthly: number
  loan_description: string | null
  advisor_name: string; advisor_title: string; advisor_email: string
  advisor_phone: string; advisor_photo: string; advisor_nmls: string
  partner_name: string; partner_title: string; partner_email: string
  partner_phone: string; partner_photo: string; partner_nmls: string; partner_logo: string
  tca_url: string | null; tca_screenshot: string | null
  loom_url: string | null
  seller_contribution: number | null
  seller_contribution_pct: number | null
  rate_scenarios: Array<{
    label: string; down_pct: number; market_rate: number; buydown_rate: number
    market_payment: number; buydown_payment: number; loan_type: string; term_years: number; apr: number
  }> | null
  callout_text: string | null
  schedule_url: string | null
  apply_url: string | null
  bntouch_user_id: string | null
  partner_id: string | null
  partner_slug: string | null
  created_by: string | null
}

export default function OpenHousePage({ slug }: { slug: string }) {
  const [page, setPage] = useState<PageData | null>(null)
  const [loading, setLoading] = useState(true)
  const [mounted, setMounted] = useState(false)
  const [dbError, setDbError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'overview' | 'contact'>('overview')
  const [showLead, setShowLead] = useState(false)
  const leadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => { setMounted(true) }, [])

  // Page view beacon — fires once per real visit (skip preview mode)
  useEffect(() => {
    if (!page) return
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('preview') === '1') return
    fetch('/api/page-view', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ page_id: page.id, slug, page_type: 'open_house' }),
    }).catch(() => {})
  }, [page?.id])

  useEffect(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('preview') === '1') return
    try { if (sessionStorage.getItem('lp_lead_captured')) return } catch {}
    leadTimerRef.current = setTimeout(() => setShowLead(true), 10000)
    return () => { if (leadTimerRef.current) clearTimeout(leadTimerRef.current) }
  }, [])

  useEffect(() => {
    const sb = createClient()
    sb.from('open_house_pages')
      .select('*')
      .eq('slug', slug)
      .eq('page_type', 'open_house')
      .limit(1)
      .then(({ data, error }) => {
        if (error) { setDbError(`DB error: ${error.message}`); setLoading(false); return }
        if (!data || data.length === 0) { setDbError(`No page found for "${slug}"`); setLoading(false); return }
        if (data[0].status !== 'active') { setDbError('Page not active'); setLoading(false); return }
        const row = data[0]
        const pageData: PageData = {
          partner_name: '', partner_title: '', partner_email: '', partner_phone: '',
          partner_photo: '', partner_nmls: '', partner_logo: '',
          tca_url: null, tca_screenshot: null, loom_url: null, callout_text: null, schedule_url: null, apply_url: null, loan_description: null, bntouch_user_id: null,
          partner_id: null, partner_slug: null,
          ...row,
        } as PageData

        const fetchExtras = async () => {
          const [profileRes, partnerRes, dbPartnerRes] = await Promise.all([
            row.created_by
              ? sb.from('profiles').select('bntouch_user_id, schedule_url, apply_url, full_name, title, phone, email, headshot_url, nmls').eq('id', row.created_by).single()
              : Promise.resolve({ data: null }),
            pageData.partner_name
              ? sb.from('marketing_partners').select('logo_url, name')
              : Promise.resolve({ data: null }),
            row.partner_id
              ? sb.from('partners').select('slug').eq('id', row.partner_id).single()
              : Promise.resolve({ data: null }),
          ])
          const profileData = profileRes.data as { bntouch_user_id?: string; schedule_url?: string; apply_url?: string; full_name?: string; title?: string; phone?: string; email?: string; headshot_url?: string; nmls?: string } | null
          const bntouchUserId = profileData?.bntouch_user_id ?? pageData.bntouch_user_id ?? null
          const scheduleUrl = profileData?.schedule_url ?? pageData.schedule_url ?? null
          const applyUrl = profileData?.apply_url ?? pageData.apply_url ?? null
          const partnerSlug = (dbPartnerRes.data as { slug: string } | null)?.slug ?? null
          let finalData = {
            ...pageData,
            bntouch_user_id: bntouchUserId,
            schedule_url: scheduleUrl,
            apply_url: applyUrl,
            partner_slug: partnerSlug,
            created_by: row.created_by ?? null,
            advisor_name: profileData?.full_name ?? pageData.advisor_name,
            advisor_title: profileData?.title ?? pageData.advisor_title,
            advisor_phone: profileData?.phone ?? pageData.advisor_phone,
            advisor_email: profileData?.email ?? pageData.advisor_email,
            advisor_photo: profileData?.headshot_url ?? pageData.advisor_photo,
            advisor_nmls: profileData?.nmls ?? pageData.advisor_nmls,
          }
          if (partnerRes.data) {
            const match = (partnerRes.data as { name: string; logo_url: string }[]).find(p =>
              p.name.toLowerCase().trim() === pageData.partner_name.toLowerCase().trim()
            )
            if (match?.logo_url) finalData = { ...finalData, partner_logo: match.logo_url }
          }
          setPage(finalData)
        }
        fetchExtras().finally(() => setLoading(false))
      }, (e: unknown) => { setDbError(`Fetch error: ${e}`); setLoading(false) })
  }, [slug])

  if (!mounted || loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: C.bg }}>
      <div style={{ color: C.muted, fontSize: 16 }}>Loading…</div>
    </div>
  )
  if (dbError || !page) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: C.bg }}>
      <div style={{ textAlign: 'center', maxWidth: 480, padding: 24 }}>
        <div style={{ fontSize: 48, marginBottom: 12 }}>🏡</div>
        <div style={{ fontSize: 20, fontWeight: 700, color: C.navy }}>Page not found</div>
        <div style={{ color: C.muted, marginTop: 8 }}>This open house page may have been removed.</div>
        {dbError && <div style={{ marginTop: 16, padding: 12, background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 8, fontSize: 12, color: '#991B1B', textAlign: 'left', fontFamily: 'monospace', wordBreak: 'break-all' }}>{dbError}</div>}
      </div>
    </div>
  )

    const loomId = page.loom_url ? loomIdFromUrl(page.loom_url) : null
  const TABS: { id: 'overview' | 'contact'; label: string }[] = [
    { id: 'overview', label: 'Property Info' },
    { id: 'contact', label: 'Contact' },
  ]

  return (
    <div style={{ minHeight: '100vh', background: C.bg, fontFamily: "'Montserrat', system-ui, sans-serif" }}>
      {showLead && (
        <LeadCaptureModal
          address={page.address + (page.city ? ', ' + page.city : '')}
          advisorName={page.advisor_name}
          advisorEmail={page.advisor_email}
          advisorUserId={page.created_by}
          bntouchUserId={page.bntouch_user_id}
          onDismiss={() => setShowLead(false)}
          callout={page.callout_text}
          scheduleUrl={page.schedule_url}
          pageId={page.id}
          pageType="open_house"
        />
      )}
      {/* Header */}
      <header style={{ background: C.navy, padding: '14px 0' }}>
        <div style={{ maxWidth: 900, margin: '0 auto', padding: '0 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          {page.partner_logo ? (
            <img src={page.partner_logo} alt={page.partner_name} style={{ maxHeight: 52, maxWidth: 180, objectFit: 'contain' }} />
          ) : <div />}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <img src="https://8blocks.s3.us-west-1.amazonaws.com/neo/images/logo-allwhite.png" alt="NEO Home Loans" style={{ height: 32, width: 'auto' }} />
            {page.partner_name && (() => {
              const pSlug = page.partner_name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
              return (
                <a href={`/partner/${pSlug}`} target="_blank" rel="noopener noreferrer"
                  style={{ background: 'rgba(91,203,245,0.15)', color: C.accent, border: '1px solid rgba(91,203,245,0.3)', borderRadius: 8, padding: '7px 13px', fontSize: 12, fontWeight: 700, textDecoration: 'none', whiteSpace: 'nowrap' }}>
                  More Homes with Special Financing →
                </a>
              )
            })()}
            {page.apply_url && (
              <a href={page.apply_url} target="_blank" rel="noopener noreferrer"
                style={{ background: C.accent, color: C.navy, borderRadius: 8, padding: '8px 16px', fontSize: 13, fontWeight: 700, textDecoration: 'none', whiteSpace: 'nowrap' }}>
                Apply Now →
              </a>
            )}
          </div>
        </div>
      </header>

      {(() => {
        const ctRate = page.callout_text?.match(/([\d.]+)%/)?.[1] ?? null
        const scenarios = page.rate_scenarios ?? []
        const matched = ctRate ? scenarios.find((s:any) => Math.abs(s.buydown_rate - parseFloat(ctRate)) < 0.01) : null
        const rate = ctRate
        const apr = matched?.apr ? matched.apr.toFixed(3) : null
        if (!page.callout_text) return null
        return (
          <div style={{ background: 'linear-gradient(135deg, #0077B6 0%, #00B4D8 100%)', padding: '28px 20px' }}>
            <div style={{ maxWidth: 900, margin: '0 auto', textAlign: 'center' }}>
              <div style={{ fontSize: 36, marginBottom: 10 }}>📣</div>
              <div style={{ fontSize: 26, fontWeight: 900, color: '#fff', lineHeight: 1.2, letterSpacing: '-0.02em' }}>
                {rate ? <>See how a {rate}% interest rate could impact your estimated payment</> : page.callout_text}
              </div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.65)', marginTop: 8, fontStyle: 'italic' }}>
                {apr && <>{apr}% APR &nbsp;·&nbsp; </>}Subject to financing qualifications and applicable incentive terms.
              </div>
            </div>
          </div>
        )
      })()}

      <div style={{ maxWidth: 900, margin: '0 auto', padding: '24px 20px 60px' }}>

        {/* Photos */}
        <PhotoGallery photos={page.photos ?? []} address={page.address} />

        {/* Price + Address + Stats */}
        <div style={{ marginTop: 20 }}>
          <div className="oh-price" style={{ fontWeight: 800, color: C.navy, lineHeight: 1 }}>
            {Number(page.list_price) > 0 ? fmtPrice(page.list_price) : 'Price Upon Request'}
          </div>
          <div style={{ fontSize: 16, color: C.dim, marginTop: 6, fontWeight: 600 }}>{page.address}</div>
          <div style={{ fontSize: 14, color: C.muted }}>{page.city}{page.city && page.state ? ', ' : ''}{page.state} {page.zip}</div>
          <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', marginTop: 16, padding: '14px 0', borderTop: `1px solid ${C.border}`, borderBottom: `1px solid ${C.border}` }}>
            {[
              { label: 'Beds', val: page.beds },
              { label: 'Baths', val: page.baths },
              { label: 'Sq Ft', val: page.sqft ? page.sqft.toLocaleString() : null },
              { label: 'Lot', val: page.lot_size || null },
              { label: 'Year Built', val: page.year_built || null },
              { label: 'HOA', val: Number(page.hoa_monthly) > 0 ? `${fmtPrice(page.hoa_monthly)}/mo` : null },
            ].filter(r => r.val).map(r => (
              <div key={r.label}>
                <div style={{ fontSize: 11, color: C.muted, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' }}>{r.label}</div>
                <div style={{ fontSize: 16, fontWeight: 800, color: C.navy, marginTop: 2 }}>{r.val}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Contact cards — partner first, then advisor */}
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', margin: '20px 0' }}>

          {/* Partner card */}
          {page.partner_name && (
            <div style={{ flex: '1 1 200px', background: C.white, borderRadius: 14, border: `1px solid ${C.border}`, padding: '16px 18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <div style={{ fontSize: 9, fontWeight: 700, color: C.accent, textTransform: 'uppercase', letterSpacing: '0.12em' }}>Listing Agent</div>
                {page.partner_logo && <img src={page.partner_logo} alt={page.partner_name} style={{ maxHeight: 52, maxWidth: 160, objectFit: 'contain' }} />}
              </div>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                {page.partner_photo
                  ? <img src={page.partner_photo} alt={page.partner_name} style={{ width: 48, height: 48, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
                  : <div style={{ width: 48, height: 48, borderRadius: '50%', background: C.bg, border: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, color: C.navy, fontWeight: 800, flexShrink: 0 }}>{page.partner_name[0]}</div>
                }
                <div>
                  <div style={{ fontWeight: 800, fontSize: 14, color: C.navy }}>{page.partner_name}</div>
                  <div style={{ fontSize: 12, color: C.muted, marginTop: 1 }}>{page.partner_title || 'Listing Agent'}</div>
                  {page.partner_nmls && <div style={{ fontSize: 11, color: C.muted }}>NMLS# {page.partner_nmls}</div>}
                  <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 2 }}>
                    {page.partner_phone && <a href={`tel:${page.partner_phone}`} style={{ fontSize: 12, color: C.navy, fontWeight: 600, textDecoration: 'none' }}>{page.partner_phone}</a>}
                    {page.partner_email && <a href={`mailto:${page.partner_email}`} style={{ fontSize: 11, color: C.muted, textDecoration: 'none', wordBreak: 'break-all' }}>{page.partner_email}</a>}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Advisor card */}
          <div style={{ flex: '1 1 200px', background: C.white, borderRadius: 14, border: `1px solid ${C.border}`, padding: '16px 18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <div style={{ fontSize: 9, fontWeight: 700, color: C.accent, textTransform: 'uppercase', letterSpacing: '0.12em' }}>Loan Advisor</div>
              <img src="https://8blocks.s3-us-west-1.amazonaws.com/neo/images/logo-big.jpg" alt="NEO Home Loans" style={{ maxHeight: 36, maxWidth: 110, objectFit: 'contain' }} />
            </div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              {page.advisor_photo
                ? <img src={page.advisor_photo} alt={page.advisor_name} style={{ width: 48, height: 48, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
                : <div style={{ width: 48, height: 48, borderRadius: '50%', background: C.navy, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, color: C.accent, fontWeight: 800, flexShrink: 0 }}>{page.advisor_name?.[0] ?? '?'}</div>
              }
              <div>
                <div style={{ fontWeight: 800, fontSize: 14, color: C.navy }}>{page.advisor_name || 'Loan Advisor'}</div>
                <div style={{ fontSize: 12, color: C.muted, marginTop: 1 }}>{page.advisor_title || 'Mortgage Advisor'}</div>
                {page.advisor_nmls && <div style={{ fontSize: 11, color: C.muted }}>NMLS# {page.advisor_nmls}</div>}
                <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {page.advisor_phone && <a href={`tel:${page.advisor_phone}`} style={{ fontSize: 12, color: C.navy, fontWeight: 600, textDecoration: 'none' }}>{page.advisor_phone}</a>}
                  {page.advisor_email && <a href={`mailto:${page.advisor_email}?subject=Open House — ${page.address}`} style={{ fontSize: 11, color: C.muted, textDecoration: 'none', wordBreak: 'break-all' }}>{page.advisor_email}</a>}
                </div>
              </div>
            </div>
            {page.schedule_url && (
              <a href={page.schedule_url} target="_blank" rel="noopener noreferrer"
                style={{ display: 'block', marginTop: 14, textAlign: 'center', background: C.accent, color: C.navy, fontWeight: 700, fontSize: 13, padding: '10px 0', borderRadius: 9, textDecoration: 'none' }}>
                Schedule a Time to Talk →
              </a>
            )}
          </div>

        </div>

        {/* Loan Scenarios — always visible, above tabs */}
        {((page.rate_scenarios && page.rate_scenarios.length > 0) || loomId || page.tca_url) && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 28 }}>

            {/* Auto-extracted Rate Cards */}
            {page.rate_scenarios && page.rate_scenarios.length > 0 && (
              <div style={{ background: C.white, borderRadius: 14, border: `1px solid ${C.border}`, overflow: 'hidden' }}>
                {page.seller_contribution ? (
                  <div style={{ background: C.navy, padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: C.accent, flexShrink: 0 }} />
                    <div style={{ color: '#fff', fontSize: 13, lineHeight: 1.5 }}>
                      <strong>Seller-Paid Rate Reduction</strong> — closing costs have been negotiated to buy down your rate. The payments below already include it.
                    </div>
                  </div>
                ) : null}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', alignItems: 'stretch' }}>
                  {page.rate_scenarios.map((s: any, i: number) => {
                    const cards = getYearCards(s)
                    const hasBuydown = s.buydown_rate !== s.market_rate
                    const marketPmt = (page.rate_scenarios as any[])[0]?.market_payment ?? 0
                    const savings = marketPmt - s.buydown_payment
                    const termYears = s.term_years || 30
                    const totalMonths = termYears * 12
                    const buydownYears = cards.length - 1
                    return (
                      <div key={i} style={{ borderLeft: i > 0 ? `2px solid ${C.border}` : 'none', display: 'flex', flexDirection: 'column' }}>

                        {/* Navy header with scenario label + rate stats */}
                        <div style={{ background: C.navy, padding: '20px 24px' }}>
                          <div style={{ fontSize: 13, fontWeight: 800, color: C.accent, letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: hasBuydown ? 20 : 0 }}>
                            {hasBuydown ? cleanLabel(s.label) : 'Market Rate'}
                          </div>

                          {hasBuydown && (
                            <div style={{ display: 'flex', gap: 0, flexWrap: 'wrap' }}>
                              {/* Year 1 rate — featured */}
                              <div style={{ flex: '1 1 140px', paddingRight: 28, borderRight: '1px solid rgba(255,255,255,0.12)', marginRight: 28 }}>
                                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.55)', fontWeight: 600, marginBottom: 4 }}>Year 1 payment-equivalent*</div>
                                <div style={{ fontSize: 48, fontWeight: 900, color: C.accent, lineHeight: 1, letterSpacing: '-0.03em' }}>{s.buydown_rate.toFixed(3)}%</div>
                                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.45)', marginTop: 4 }}>First 12 payments</div>
                              </div>
                              {/* Permanent rate + APR */}
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, justifyContent: 'center' }}>
                                <div>
                                  <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.5)', fontWeight: 600, marginBottom: 2 }}>Permanent note rate</div>
                                  <div style={{ fontSize: 28, fontWeight: 900, color: '#fff', lineHeight: 1 }}>{s.market_rate.toFixed(3)}%</div>
                                  <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', marginTop: 2 }}>{totalMonths} months</div>
                                </div>
                                {s.apr > 0 && (
                                  <div>
                                    <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.5)', fontWeight: 600, marginBottom: 2 }}>Annual percentage rate</div>
                                    <div style={{ fontSize: 28, fontWeight: 900, color: '#fff', lineHeight: 1 }}>{s.apr.toFixed(3)}%</div>
                                    <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', marginTop: 2 }}>APR</div>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          {!hasBuydown && s.apr > 0 && (
                            <div style={{ display: 'flex', gap: 28, flexWrap: 'wrap', marginTop: 4 }}>
                              <div>
                                <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.5)', fontWeight: 600, marginBottom: 2 }}>Rate</div>
                                <div style={{ fontSize: 40, fontWeight: 900, color: '#fff', lineHeight: 1 }}>{s.market_rate.toFixed(3)}%</div>
                              </div>
                              <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                                <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.5)', fontWeight: 600, marginBottom: 2 }}>APR</div>
                                <div style={{ fontSize: 24, fontWeight: 900, color: 'rgba(255,255,255,0.75)', lineHeight: 1 }}>{s.apr.toFixed(3)}%</div>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Year payment cards */}
                        <div style={{ padding: '20px 24px', background: '#fff', flex: 1 }}>
                          <div style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12 }}>Estimated total monthly housing</div>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 10 }}>
                            {cards.map((card, ci) => {
                              const isBuydownYear = !card.isLast && hasBuydown
                              const hasPiti = card.piti > card.pi
                              const pmt = hasPiti ? card.piti : card.pi
                              const pmtStr = pmt.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                              const payCount = ci < buydownYears || !hasBuydown ? '12 payments' : `${totalMonths - buydownYears * 12} payments`
                              return (
                                <div key={ci} style={{
                                  background: isBuydownYear ? C.navy : '#F4F6F8',
                                  borderRadius: 12, padding: '18px 20px',
                                  border: isBuydownYear ? 'none' : `1.5px solid ${C.border}`,
                                }}>
                                  <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: isBuydownYear ? C.accent : C.muted, marginBottom: 8 }}>
                                    {card.yearLabel}
                                  </div>
                                  <div style={{ fontSize: 32, fontWeight: 900, color: isBuydownYear ? '#fff' : C.navy, lineHeight: 1, letterSpacing: '-0.02em', marginBottom: 6 }}>
                                    ${pmtStr}
                                  </div>
                                  <div style={{ fontSize: 11, color: isBuydownYear ? 'rgba(255,255,255,0.55)' : C.muted }}>
                                    Per month · {payCount}
                                  </div>
                                  {isBuydownYear && savings > 0 && ci === 0 && (
                                    <div style={{ marginTop: 10, display: 'inline-block', background: '#16A34A', color: '#fff', fontSize: 11, fontWeight: 800, padding: '4px 10px', borderRadius: 6 }}>
                                      ${savings.toLocaleString()}/mo less than market
                                    </div>
                                  )}
                                </div>
                              )
                            })}
                          </div>

                          {hasBuydown && (
                            <div style={{ fontSize: 9, color: C.muted, marginTop: 12, lineHeight: 1.6 }}>
                              * Not the mortgage interest rate — first 12 monthly payments. Includes estimated taxes, homeowners insurance, mortgage insurance and HOA when applicable.
                              {savings > 0 && ` $${savings.toLocaleString()} lower per month in Year 1 than the estimated market-rate payment.`}
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
                <div style={{ padding: '12px 20px', borderTop: `1px solid ${C.border}` }}>
                  <p style={{ fontSize: 9, color: '#9CA3AF', lineHeight: 1.7, margin: 0 }}>
                    <strong style={{ color: '#6B7280' }}>Planning assumptions and required disclosures.</strong>{' '}
                    Effective {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}. Expires Dec 30, 2026.{' '}
                    This is a planning illustration, not a commitment to lend. Rates, APR, costs, credits, payments, and program availability must be confirmed for the buyer and property.
                    Property value and appreciation are assumptions, not guarantees. Taxes, insurance, mortgage insurance, HOA dues, and selling costs may change.
                    Temporary buydown payments are funded from a closing deposit; the note rate and qualifying payment do not change, and the payment increases on schedule until it reaches the full note-rate payment.
                    Owner-occupied primary residence. Credit, income, assets, property, and program eligibility remain subject to review. No values shown are an approval or a promise of future market conditions.
                    Illustrated financing uses an assumed credit score of 780. Actual pricing and eligibility depend on the buyer, property, and current lender terms; this is not a credit approval.
                    Rates, APRs, payments, fees, and other financing terms are illustrative and subject to current lender pricing, borrower and property eligibility, and final verification. This illustration is not a Loan Estimate, rate lock, loan approval, or commitment to lend.
                    Equal Housing Opportunity.
                  </p>
                </div>
              </div>
            )}

            {/* Loom Video */}
            {loomId && (
              <div style={{ background: C.white, borderRadius: 14, border: `1px solid ${C.border}`, overflow: 'hidden' }}>
                <div style={{ padding: '14px 20px', background: C.navy, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>Video Walkthrough</div>
                  {page.loom_url && (
                    <a href={page.loom_url} target="_blank" rel="noopener noreferrer"
                      style={{ color: C.accent, fontSize: 13, fontWeight: 600, textDecoration: 'none' }}>
                      Open Full Screen ↗
                    </a>
                  )}
                </div>
                <div style={{ position: 'relative', width: '100%', paddingTop: '56.25%' }}>
                  <iframe
                    src={`https://www.loom.com/embed/${loomId}`}
                    style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 'none' }}
                    title="Video Walkthrough"
                    allow="autoplay; fullscreen"
                    allowFullScreen
                  />
                </div>
              </div>
            )}

            {/* TCA Embed */}
            {page.tca_url ? (
              <div style={{ background: C.white, borderRadius: 14, border: `1px solid ${C.border}`, overflow: 'hidden' }}>
                <div style={{ padding: '14px 20px', background: C.navy }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                    <div style={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>Total Cost Analysis</div>
                    <a href={page.tca_url} target="_blank" rel="noopener noreferrer"
                      style={{ color: C.accent, fontSize: 13, fontWeight: 600, textDecoration: 'none' }}>
                      Open Full Screen ↗
                    </a>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                    <svg width="14" height="16" viewBox="0 0 40 44" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ flexShrink: 0, marginTop: 1 }}><path d="M5 20L20 7L35 20V40H26V29H14V40H5V20Z" stroke="rgba(255,255,255,0.5)" strokeWidth="2.5" fill="none"/><line x1="14" y1="25" x2="26" y2="25" stroke="rgba(255,255,255,0.5)" strokeWidth="2"/><line x1="14" y1="30" x2="26" y2="30" stroke="rgba(255,255,255,0.5)" strokeWidth="2"/></svg>
                    <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.45)', lineHeight: 1.6 }}>Special financing incentive available! This home qualifies for a reduced interest rate or closing cost credit when financed through NEO Home Loans, the preferred lender. Participation is optional; buyers may use any lender of their choice. Contact listing agent or lender for details.</div>
                  </div>
                </div>
                <iframe
                  src={page.tca_url}
                  className="oh-iframe-tca"
                  style={{ width: '100%', border: 'none', display: 'block' }}
                  title="Total Cost Analysis"
                  allow="fullscreen"
                />
              </div>
            ) : null}

            {/* Scenario comparison table — always shown when scenarios exist */}
            {page.rate_scenarios && page.rate_scenarios.length > 0 && (
              <ScenarioTable scenarios={page.rate_scenarios} listPrice={page.list_price} />
            )}

          </div>
        )}

        {/* Tabs — Property Info + Contact */}
        <div style={{ display: 'flex', gap: 0, borderBottom: `2px solid ${C.border}`, marginBottom: 28 }}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id as 'overview' | 'contact')}
              className="oh-tab-btn"
              style={{ border: 'none', background: 'transparent', cursor: 'pointer',
                fontWeight: activeTab === t.id ? 700 : 500,
                color: activeTab === t.id ? C.navy : C.muted,
                borderBottom: `2px solid ${activeTab === t.id ? C.navy : 'transparent'}`, marginBottom: -2 }}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Property Info Tab */}
        {activeTab === 'overview' && (
          <div>
            {page.description ? (
              <div style={{ background: C.white, borderRadius: 14, border: `1px solid ${C.border}`, padding: 24 }}>
                <div style={{ fontWeight: 700, fontSize: 16, color: C.navy, marginBottom: 10 }}>About This Property</div>
                <div style={{ fontSize: 14, color: C.dim, lineHeight: 1.75, whiteSpace: 'pre-wrap' }}>{page.description}</div>
              </div>
            ) : (
              <div style={{ background: C.white, borderRadius: 14, border: `1px solid ${C.border}`, padding: 32, textAlign: 'center', color: C.muted }}>
                No property description provided.
              </div>
            )}
          </div>
        )}

        {/* Contact Tab */}
        {activeTab === 'contact' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {page.apply_url && (
              <div style={{ background: C.white, borderRadius: 16, border: `1px solid ${C.border}`, padding: '24px 28px', textAlign: 'center' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: C.accent, textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 8 }}>Ready to move forward?</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: C.navy, marginBottom: 6 }}>Get Fully Underwritten Approval Today</div>
                <div style={{ fontSize: 13, color: C.muted, marginBottom: 20 }}>Start your mortgage application online in minutes.</div>
                <a href={page.apply_url} target="_blank" rel="noopener noreferrer"
                  style={{ display: 'inline-block', background: C.accent, color: C.navy, fontWeight: 800, fontSize: 15, padding: '14px 36px', borderRadius: 10, textDecoration: 'none' }}>
                  Get Approved →
                </a>
              </div>
            )}
            <div style={{ background: C.navy, borderRadius: 16, padding: '32px 28px 28px', textAlign: 'center' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: C.accent, textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 10 }}>Ready to connect?</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#fff', lineHeight: 1.3, marginBottom: 20 }}>
                Schedule a time to talk with {page.advisor_name?.split(' ')[0] || 'your advisor'}
              </div>
              <div style={{ display: 'flex', gap: 12, marginBottom: 28, textAlign: 'left', flexWrap: 'wrap' }}>
                {[
                  { num: '01', text: 'Walk through the loan scenario and payment breakdown in detail' },
                  { num: '02', text: 'Help you secure below-market interest rates on your next home purchase' },
                ].map(r => (
                  <div key={r.num} style={{ flex: '1 1 200px', background: 'rgba(255,255,255,0.07)', borderRadius: 10, padding: '14px 16px', display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: C.accent, letterSpacing: '0.06em', flexShrink: 0, marginTop: 1 }}>{r.num}</div>
                    <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.85)', lineHeight: 1.5 }}>{r.text}</div>
                  </div>
                ))}
              </div>
              {page.schedule_url && (
                <a href={page.schedule_url} target="_blank" rel="noopener noreferrer"
                  style={{ display: 'inline-block', background: C.accent, color: C.navy, fontWeight: 800, fontSize: 15, padding: '14px 32px', borderRadius: 10, textDecoration: 'none' }}>
                  Schedule a Free Consultation →
                </a>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Always-visible CTAs — Apply Now + Schedule */}
      {(page.apply_url || page.schedule_url) && (
        <div style={{ background: C.bg, padding: '0 20px 40px' }}>
          <div style={{ maxWidth: 900, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
            {page.apply_url && (
              <div style={{ background: C.white, borderRadius: 16, border: `1px solid ${C.border}`, padding: '24px 28px', textAlign: 'center' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: C.accent, textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 8 }}>Ready to move forward?</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: C.navy, marginBottom: 6 }}>Get Fully Underwritten Approval Today</div>
                <div style={{ fontSize: 13, color: C.muted, marginBottom: 20 }}>Start your mortgage application online in minutes.</div>
                <a href={page.apply_url} target="_blank" rel="noopener noreferrer"
                  style={{ display: 'inline-block', background: C.accent, color: C.navy, fontWeight: 800, fontSize: 15, padding: '14px 36px', borderRadius: 10, textDecoration: 'none' }}>
                  Get Approved →
                </a>
              </div>
            )}
            {page.schedule_url && (
              <div style={{ background: C.navy, borderRadius: 16, padding: '32px 28px 28px', textAlign: 'center' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: C.accent, textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 10 }}>Ready to connect?</div>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#fff', lineHeight: 1.3, marginBottom: 20 }}>
                  Schedule a time to talk with {page.advisor_name?.split(' ')[0] || 'your advisor'}
                </div>
                <div style={{ display: 'flex', gap: 12, marginBottom: 28, textAlign: 'left', flexWrap: 'wrap' }}>
                  {[
                    { num: '01', text: 'Walk through the loan scenario and payment breakdown in detail' },
                    { num: '02', text: 'Help you secure below-market interest rates on your next home purchase' },
                  ].map(r => (
                    <div key={r.num} style={{ flex: '1 1 200px', background: 'rgba(255,255,255,0.07)', borderRadius: 10, padding: '14px 16px', display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                      <div style={{ fontSize: 11, fontWeight: 800, color: C.accent, letterSpacing: '0.06em', flexShrink: 0, marginTop: 1 }}>{r.num}</div>
                      <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.85)', lineHeight: 1.5 }}>{r.text}</div>
                    </div>
                  ))}
                </div>
                <a href={page.schedule_url} target="_blank" rel="noopener noreferrer"
                  style={{ display: 'inline-block', background: C.accent, color: C.navy, fontWeight: 800, fontSize: 15, padding: '14px 32px', borderRadius: 10, textDecoration: 'none' }}>
                  Schedule a Free Consultation →
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Legal Disclaimer Footer */}
      <div style={{ background: '#F1F5F9', borderTop: '1px solid #E4E8EC', padding: '20px' }}>
        <div style={{ maxWidth: 900, margin: '0 auto', fontSize: 9, color: '#94A3B8', lineHeight: 1.7 }}>
          {(() => {
            const ctRate = page.callout_text?.match(/([\d.]+)%/)?.[1] ?? null
            const scenarios = page.rate_scenarios ?? []
            const matched = ctRate ? scenarios.find((s:any) => Math.abs(s.buydown_rate - parseFloat(ctRate)) < 0.01) : null
            const rate = ctRate
            const apr = matched?.apr ? matched.apr.toFixed(3) : null
            return (
              <>
                <strong style={{ color: '#64748B' }}>Special Financing Incentive &amp; Mortgage Disclosures</strong><br />
                Special financing incentive available. This property may qualify for a reduced interest rate or closing cost credit when financed through NEO Home Loans. Financing incentives are subject to availability, borrower qualifications, loan approval, and applicable program requirements. Participation is optional, and buyers may use any lender of their choice.<br />
                {(rate || apr) && <>Advertised Interest Rate: {rate ?? 'N/A'}% | Annual Percentage Rate (APR): {apr ?? 'N/A'}%.<br /></>}
                Advertised rates and financing scenarios are illustrative and subject to change without notice. Actual rates, APRs, payments, fees, and financing terms may vary based on borrower qualifications, credit profile, loan program, property eligibility, and market conditions. Advertised rates are not guaranteed and may require discount points, seller contributions, or other financing incentives.<br />
                Loan Scenario &amp; Payment Estimates: The mortgage scenarios displayed on this page are generated using Mortgage Coach Total Cost Analysis (TCA). The TCA provides additional information regarding the assumptions used in each scenario, including applicable loan amounts, down payments, repayment terms, estimated payments, and closing costs. Payment estimates may exclude property taxes, homeowners insurance, mortgage insurance, HOA dues, or other applicable expenses unless expressly included. Actual monthly payments and total borrowing costs may be higher.<br />
                Rate Comparisons: Any comparison rates are illustrative unless otherwise identified and substantiated. Comparisons are intended to demonstrate how different financing assumptions may affect estimated payments and borrowing costs and do not necessarily represent prevailing market rates or financing terms available to all borrowers.<br />
                Financing Incentives: Any advertised reduced interest rate or closing cost credit is subject to the terms of the applicable financing incentive. Incentives may be funded by the seller, lender, or another permitted party, as applicable, and may be subject to contribution limits and other restrictions. Incentives are not guaranteed and may not be combined with other offers. Buyers are not required to use NEO Home Loans or any particular lender to purchase this property.<br />
                This advertisement is not a commitment to lend or a guarantee of loan approval. All loans are subject to underwriting approval, applicable program requirements, and satisfactory property evaluation. Contact the lender for current financing terms and eligibility requirements.<br /><br />
                <strong style={{ color: '#64748B' }}>Copyright, Licensing &amp; Corporate Disclosures</strong><br />
                &copy; 2026 Better Home &amp; Finance Holding Company and/or its affiliates. All rights reserved. Better is a family of companies. Better Mortgage Corporation provides home loans; Better Real Estate, LLC and Better Real Estate California Inc. (California License #02164055) provide real estate services; Better Cover, LLC offers insurance products; Better Settlement Services, LLC provides title and settlement services; and Better Inspect, LLC provides home inspection services. Home lending products are offered by Better Mortgage Corporation, a direct lender. NMLS #330511. 1 World Trade Center, 80th Floor, New York, NY 10007. Better Mortgage Corporation operates under the name Better BMC in New York. Loans made or arranged pursuant to a California Finance Lenders Law License. Licensed by the California Department of Financial Protection and Innovation under the California Residential Mortgage Lending Act. Products are not available in all states. Equal Housing Lender. NMLS Consumer Access: www.nmlsconsumeraccess.org. Better Real Estate, LLC, doing business as BRE, Better Home Services, BRE Services, LLC, and Better Real Estate, operates in California through its wholly owned subsidiary Better Real Estate California Inc. Better Real Estate, LLC maintains its corporate headquarters at 325&ndash;41 Chestnut Street, Suite 826, Philadelphia, PA 19106, and provides access to real estate brokerage services through its nationwide network of partner brokerages and real estate agents. Equal Housing Opportunity. New York State Housing and Anti-Discrimination Notice | New York Standard Operating Procedures | Texas Real Estate Commission: Information About Brokerage Services | Consumer Protection Notice. Better Settlement Services, LLC, 325&ndash;41 Chestnut Street, Suite 803, Philadelphia, PA 19106. Homeowners insurance products are offered through Better Cover, LLC, a Pennsylvania Resident Producer Agency, License #881593, 325&ndash;41 Chestnut Street, Suite 807, Philadelphia, PA 19106. Better Inspect, LLC maintains its corporate headquarters at 325&ndash;41 Chestnut Street, Suite 846, Philadelphia, PA 19106. Better Mortgage Corporation, Better Real Estate, LLC, Better Settlement Services, LLC, Better Cover, LLC, Better Connect, and Better Inspect, LLC are separate operating subsidiaries of Better Home &amp; Finance Holding Company. Each company is a separate legal entity, operated and managed under its own governance structure and applicable legal and regulatory requirements. All trademarks, service marks, trade names, logos, icons, and domain names are proprietary to Better Home &amp; Finance Holding Company or their respective owners. Unauthorized use of proprietary intellectual property is prohibited.
              </>
            )
          })()}
        </div>
      </div>

      <style>{`
        * { box-sizing: border-box; }
        body { margin: 0; font-family: 'Montserrat', system-ui, sans-serif; }
        a { color: inherit; }
        .oh-gallery-img { width: 100%; height: 420px; object-fit: cover; display: block; }
        .oh-price { font-size: 30px; }
        .oh-tab-btn { padding: 10px 22px; font-size: 14px; }
        .oh-iframe-tca { height: 820px; }
        @media (max-width: 600px) {
          .oh-gallery-img { height: 240px; }
          .oh-price { font-size: 22px; }
          .oh-tab-btn { padding: 8px 12px; font-size: 12px; }
          .oh-iframe-tca { height: 500px; }
        }
      `}</style>
    </div>
  )
}
