'use client'
const SELLER_ADVANTAGE_PDF_URL = 'https://qrkwcdyqqozkvenwuoun.supabase.co/storage/v1/object/public/splice-clips/Seller%20Advantage%20Program.pdf'
// Per-advisor overrides — keyed by lowercase advisor_name substring
const SA_PDF_BY_ADVISOR: Record<string, string> = {
  'miles': 'https://mettlehq.com/wp-content/uploads/2026/12/Seller-Advantage-Program-2.pdf',
  'lauren': 'https://mettlehq.com/wp-content/uploads/2026/12/Seller-Advantage-Program-2.pdf',
}
function getSaPdfUrl(page: { seller_advantage_pdf_url?: string | null; advisor_name?: string }): string {
  if (page.seller_advantage_pdf_url) return page.seller_advantage_pdf_url
  if (page.advisor_name) {
    const lower = page.advisor_name.toLowerCase()
    for (const [key, url] of Object.entries(SA_PDF_BY_ADVISOR)) {
      if (lower.includes(key)) return url
    }
  }
  return SELLER_ADVANTAGE_PDF_URL
}

import React, { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { BetterDisclaimer } from '@/lib/disclaimer'

const C = {
  navy: '#0A2540', accent: '#5BCBF5', white: '#fff',
  bg: '#F4F6F8', border: '#E4E8EC', muted: '#6B7280',
  dim: '#374151', text: '#1F2937',
}

function fmtPrice(n: number) {
  return '$' + Math.round(n).toLocaleString()
}

function cleanLabel(label: string): string {
  return label.replace(/\bLender\s+/gi, '')
}

function getYearCards(s: any): Array<{ yearLabel: string; rate: number; pi: number; piti: number; isLast: boolean }> {
  const sched: Array<{ rate: number; pi: number; piti: number }> = s.piti_schedule ?? []
  if (sched.length === 0) {
    return [
      { yearLabel: s.buydown_rate !== s.market_rate ? 'Year 1' : 'Your Rate', rate: s.buydown_rate, pi: s.buydown_payment, piti: s.buydown_payment, isLast: s.buydown_rate === s.market_rate },
      ...(s.buydown_rate !== s.market_rate ? [{ yearLabel: 'Year 2+', rate: s.market_rate, pi: s.market_payment, piti: s.market_payment, isLast: true }] : []),
    ]
  }
  const deduped: typeof sched = []
  for (const entry of sched) {
    if (deduped.length === 0 || Math.abs(entry.rate - deduped[deduped.length - 1].rate) > 0.0001) deduped.push(entry)
  }
  return deduped.map((entry, i) => {
    const isLast = i === deduped.length - 1
    const yearLabel = isLast ? (deduped.length === 1 ? 'Your Rate' : `Year ${i + 1}+`) : `Year ${i + 1}`
    return { yearLabel, rate: entry.rate, pi: entry.pi, piti: entry.piti, isLast }
  })
}

type Scenario = { label: string; down_pct: number; market_rate: number; buydown_rate: number; market_payment: number; buydown_payment: number; loan_type: string; term_years: number; apr: number; piti_schedule?: Array<{rate: number; pi: number; piti: number}> }

function ScenarioTable({ scenarios, listPrice }: { scenarios: Scenario[]; listPrice?: number }) {
  const NEO = '#0A2540'; const CYAN = '#5BCBF5'; const BORDER = '#E4E8EC'
  const fmtPmt = (n: number) => n > 0 ? '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—'
  const fmtDollar = (n: number) => n > 0 ? '$' + Math.round(n).toLocaleString() : '—'
  const fmtPct = (n: number) => n > 0 ? n.toFixed(3) + '%' : '—'
  const allCards = scenarios.map(s => getYearCards(s))
  const maxYears = Math.max(...allCards.map(c => c.length))
  const rows: Array<{ label: string; values: React.ReactNode[] }> = []
  rows.push({ label: 'Loan Type', values: scenarios.map(s => [s.loan_type, s.term_years ? `${s.term_years}-Year` : ''].filter(Boolean).join(' · ') || '—') })
  rows.push({ label: 'Down Payment', values: scenarios.map(s => {
    if (!s.down_pct) return '—'
    return listPrice ? fmtDollar(listPrice * s.down_pct / 100) + ` (${s.down_pct}%)` : `${s.down_pct}%`
  })})
  rows.push({ label: 'Note Rate', values: scenarios.map(s => fmtPct(s.market_rate)) })
  for (let yi = 0; yi < maxYears; yi++) {
    const isFirst = yi === 0
    rows.push({
      label: maxYears === 1 ? 'Monthly Payment' : (yi === maxYears - 1 ? `Year ${yi + 1}+ Payment` : `Year ${yi + 1} Payment`),
      values: allCards.map((cards) => {
        const card = cards[yi]
        if (!card) return '—'
        const pmt = card.pi > 0 ? card.pi : card.piti
        return (<span><span style={{ fontWeight: isFirst && !card.isLast ? 800 : 600 }}>{fmtPmt(pmt)}</span><span style={{ fontSize: 10, color: '#6B7280', marginLeft: 4 }}>@ {fmtPct(card.rate)}</span></span>)
      }),
    })
  }
  rows.push({ label: 'APR', values: scenarios.map(s => fmtPct(s.apr)) })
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
              <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: '#6B7280', background: '#F8FAFC', borderBottom: `2px solid ${BORDER}`, minWidth: 160, whiteSpace: 'nowrap' }}>&nbsp;</th>
              {scenarios.map((s, i) => {
                const isBuydown = s.buydown_rate !== s.market_rate
                return (
                  <th key={i} style={{ padding: '12px 16px', textAlign: 'center', fontSize: 12, fontWeight: 800, color: isBuydown ? '#fff' : NEO, background: isBuydown ? NEO : '#F8FAFC', borderBottom: `2px solid ${BORDER}`, borderLeft: `1px solid ${BORDER}`, minWidth: 160, whiteSpace: 'nowrap' }}>
                    <div>{cleanLabel(s.label)}</div>
                    {isBuydown && <div style={{ fontSize: 20, fontWeight: 900, color: CYAN, lineHeight: 1.1, marginTop: 4 }}>{s.buydown_rate.toFixed(3)}%</div>}
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, ri) => (
              <tr key={ri} style={{ background: ri % 2 === 0 ? '#fff' : '#F8FAFC' }}>
                <td style={{ padding: '10px 16px', fontSize: 11, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: `1px solid ${BORDER}`, whiteSpace: 'nowrap' }}>{row.label}</td>
                {row.values.map((val, ci) => (
                  <td key={ci} style={{ padding: '10px 16px', textAlign: 'center', fontWeight: 600, color: NEO, borderBottom: `1px solid ${BORDER}`, borderLeft: `1px solid ${BORDER}` }}>{val}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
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
      <div style={{ width: '100%', height: 320, background: '#E4E8EC', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 16 }}>
        <div style={{ fontSize: 48, opacity: 0.3 }}>🏡</div>
      </div>
    )
  }
  return (
    <div style={{ position: 'relative', borderRadius: 16, overflow: 'hidden' }}>
      <img src={photos[idx]} alt={address} className="lp-gallery-img" style={{ width: '100%', objectFit: 'cover', display: 'block' }} />
      {photos.length > 1 && (
        <div>
          <button onClick={() => setIdx(i => (i - 1 + photos.length) % photos.length)}
            style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', background: 'rgba(0,0,0,0.5)', border: 'none', borderRadius: '50%', width: 36, height: 36, color: '#fff', fontSize: 18, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>‹</button>
          <button onClick={() => setIdx(i => (i + 1) % photos.length)}
            style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'rgba(0,0,0,0.5)', border: 'none', borderRadius: '50%', width: 36, height: 36, color: '#fff', fontSize: 18, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>›</button>
          <div style={{ position: 'absolute', bottom: 12, left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: 6 }}>
            {photos.map((_, i) => (
              <button key={i} onClick={() => setIdx(i)}
                style={{ width: i === idx ? 20 : 8, height: 8, borderRadius: 99, background: i === idx ? '#fff' : 'rgba(255,255,255,0.5)', border: 'none', cursor: 'pointer', transition: 'all 0.2s', padding: 0 }} />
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

// ─── Shared flyer helpers ─────────────────────────────────────────────────────
function buildScenarioTableHtml(scenarios: Scenario[], listPrice?: number): string {
  if (!scenarios || scenarios.length === 0) return ''
  const NEO = '#0A2540'; const CYAN = '#5BCBF5'; const BORDER = '#E4E8EC'
  const fp = (n: number) => n > 0 ? '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—'
  const fd = (n: number) => n > 0 ? '$' + Math.round(n).toLocaleString() : '—'
  const fpc = (n: number) => n > 0 ? n.toFixed(3) + '%' : '—'

  // Deduplicate piti_schedule by rate to get year blocks
  function yearCards(s: Scenario) {
    const sched = s.piti_schedule ?? []
    if (sched.length === 0) {
      const hb = s.buydown_rate !== s.market_rate
      if (!hb) return [{ label: 'Your Rate', rate: s.market_rate, pmt: s.buydown_payment, isLast: true }]
      return [
        { label: 'Year 1', rate: s.buydown_rate, pmt: s.buydown_payment, isLast: false },
        { label: 'Year 2+', rate: s.market_rate, pmt: s.market_payment, isLast: true },
      ]
    }
    const deduped: typeof sched = []
    for (const e of sched) {
      if (deduped.length === 0 || Math.abs(e.rate - deduped[deduped.length - 1].rate) > 0.0001) deduped.push(e)
    }
    return deduped.map((e, i) => {
      const isLast = i === deduped.length - 1
      const pmt = e.pi > 0 ? e.pi : e.piti
      return { label: isLast ? (deduped.length === 1 ? 'Your Rate' : `Year ${i + 1}+`) : `Year ${i + 1}`, rate: e.rate, pmt, isLast }
    })
  }

  const allCards = scenarios.map(yearCards)
  const maxYears = Math.max(...allCards.map(c => c.length))
  const hasAnyBuydown = scenarios.some(s => s.buydown_rate !== s.market_rate)
  const marketPmt = scenarios[0]?.market_payment ?? 0

  const thCols = scenarios.map((s, i) => {
    const isBd = s.buydown_rate !== s.market_rate
    const lbl = s.label.replace(/\bLender\s+/gi, '')
    return `<th style="padding:7px 10px;text-align:center;font-size:9px;font-weight:800;color:${isBd ? '#fff' : NEO};background:${isBd ? NEO : '#F8FAFC'};border-bottom:1.5px solid ${BORDER};border-left:1px solid ${BORDER};white-space:nowrap;-webkit-print-color-adjust:exact;print-color-adjust:exact;">
      ${lbl}${isBd ? `<div style="font-size:16px;font-weight:900;color:${CYAN};line-height:1.1;margin-top:2px;">${s.buydown_rate.toFixed(3)}%</div>` : ''}
    </th>`
  }).join('')

  function dataRow(label: string, vals: string[], highlight = false) {
    const cells = vals.map(v => `<td style="padding:6px 10px;text-align:center;font-size:9px;font-weight:${highlight ? 700 : 500};color:${NEO};border-bottom:1px solid ${BORDER};border-left:1px solid ${BORDER};">${v}</td>`).join('')
    return `<tr style="background:${highlight ? '#EBF8FF' : '#fff'};">
      <td style="padding:6px 10px;font-size:8px;font-weight:700;color:#6B7280;text-transform:uppercase;letter-spacing:0.05em;border-bottom:1px solid ${BORDER};white-space:nowrap;">${label}</td>${cells}
    </tr>`
  }

  let rows = ''
  rows += dataRow('Loan Type', scenarios.map(s => [s.loan_type, s.term_years ? `${s.term_years}-Yr` : ''].filter(Boolean).join(' ')))
  rows += dataRow('Down Payment', scenarios.map(s => !s.down_pct ? '—' : (listPrice ? fd(listPrice * s.down_pct / 100) + ` (${s.down_pct}%)` : `${s.down_pct}%`)))
  rows += dataRow('Note Rate', scenarios.map(s => fpc(s.market_rate)))
  for (let yi = 0; yi < maxYears; yi++) {
    const isFirst = yi === 0
    const rowLabel = maxYears === 1 ? 'Monthly Payment' : (yi === maxYears - 1 ? `Year ${yi + 1}+ Payment` : `Year ${yi + 1} Payment`)
    const vals = allCards.map(cards => {
      const card = cards[yi]
      if (!card) return '—'
      return `<span style="font-weight:${isFirst && !card.isLast ? 800 : 600}">${fp(card.pmt)}</span> <span style="font-size:7px;color:#6B7280;">@ ${fpc(card.rate)}</span>`
    })
    rows += dataRow(rowLabel, vals, isFirst)
  }
  rows += dataRow('APR', scenarios.map(s => fpc(s.apr)))
  const hasTempBuydownHtml = scenarios.some(s => s.buydown_rate < s.market_rate && s.piti_schedule && s.piti_schedule.length > 1)
  if (hasAnyBuydown) {
    rows += dataRow(hasTempBuydownHtml ? 'Yr 1 Mo. Savings vs Market' : 'Mo. Savings vs Market', scenarios.map(s => {
      const sv = marketPmt - s.buydown_payment
      return sv > 0 ? `<span style="color:#16A34A;font-weight:700;">$${sv.toLocaleString()}/mo</span>` : '—'
    }))
  }

  return `
  <div style="border:1px solid ${BORDER};border-radius:8px;overflow:hidden;-webkit-print-color-adjust:exact;print-color-adjust:exact;">
    <div style="background:${NEO};padding:7px 12px;display:flex;align-items:center;gap:8px;-webkit-print-color-adjust:exact;print-color-adjust:exact;">
      <div style="width:6px;height:6px;border-radius:50%;background:${CYAN};flex-shrink:0;"></div>
      <span style="font-size:9px;font-weight:800;color:#fff;text-transform:uppercase;letter-spacing:0.1em;">Financing Scenarios</span>
    </div>
    <div style="overflow-x:auto;">
      <table style="width:100%;border-collapse:collapse;">
        <thead>
          <tr>
            <th style="padding:7px 10px;text-align:left;font-size:8px;font-weight:700;color:#6B7280;background:#F8FAFC;border-bottom:1.5px solid ${BORDER};white-space:nowrap;">&nbsp;</th>
            ${thCols}
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  </div>`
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
<title>Listing — ${page.address}</title>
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
.tca-card { flex: 1; border: 1px solid #E4E8EC; border-radius: 8px; overflow: hidden; display: flex; flex-direction: column; min-height: 0; }
.tca-header { background: ${NEO}; padding: 7px 12px; display: flex; align-items: center; gap: 8px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.tca-header-dot { width: 6px; height: 6px; border-radius: 50%; background: ${CYAN}; flex-shrink: 0; }
.tca-header-text { font-size: 9px; font-weight: 800; color: #fff; text-transform: uppercase; letter-spacing: 0.1em; }
.tca-img { flex: 1; overflow: hidden; min-height: 0; }
.tca-img img { width: 100%; height: 100%; object-fit: contain; object-position: top; display: block; }
.tca-placeholder { flex: 1; display: flex; align-items: center; justify-content: center; background: #F8FAFC; flex-direction: column; gap: 8px; color: #94A3B8; font-size: 11px; text-align: center; padding: 20px; }
.right { flex: 0 0 42%; padding: 16px 20px 12px 14px; display: flex; flex-direction: column; gap: 10px; }
.photo-slot { flex: 1; min-height: 0; overflow: hidden; border-radius: 8px; border: 1px solid #E4E8EC; background: #F1F5F9; }
.photo-slot img { width: 100%; height: 100%; object-fit: cover; display: block; border-radius: 8px; }
.photo-empty { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: #CBD5E1; font-size: 28px; }
.contact-bar { height: 0.95in; background: ${NEO}; display: flex; align-items: stretch; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.contact-cell { flex: 1; display: flex; align-items: center; gap: 14px; padding: 0 22px; }
.contact-sep { width: 1px; background: rgba(91,203,245,0.18); margin: 14px 0; flex-shrink: 0; }
.contact-center { flex: 0 0 auto; display: flex; align-items: center; justify-content: center; padding: 0 18px; }
.contact-center img { max-height: 36px; max-width: 120px; object-fit: contain; }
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
      : `<div style="border:1px solid #E4E8EC;border-radius:8px;flex:1;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:8px;color:#94A3B8;font-size:11px;text-align:center;padding:20px;background:#F8FAFC;"><div style="font-size:28px;opacity:0.4">📊</div><div>No financing scenarios added yet</div></div>`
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

// ─── Seller Advantage Handout ─────────────────────────────────────────────────
function openSellerAdvantage(page: PageData) {
  const NEO_BIG_LOGO = 'https://8blocks.s3-us-west-1.amazonaws.com/neo/images/logo-big.jpg'
  const advisorNmls = page.advisor_nmls ? `NMLS# ${page.advisor_nmls}` : ''
  const price = Number(page.list_price) > 0 ? '$' + Math.round(page.list_price).toLocaleString() : '$500,000'
  const scheduleUrl = page.schedule_url ?? ''
  const qrTarget = scheduleUrl || `https://neofinfree.com/listing/${page.slug}`
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(qrTarget)}&size=300x300&margin=2&color=000000`
  const ACCENT = '#0A2540'
  const DISC = `Illustrative example only, based on a ${price} purchase price. *APR and **payment estimates exclude taxes and insurance. Actual rate, payment, and closing costs vary by borrower, property, and market conditions at application; not a commitment to lend. ARM payment may adjust after the initial period. Builder promotions shown reflect publicly advertised Utah offers, for illustration only; terms are set by each builder and subject to change. This information is provided for educational and informational purposes only and should not be considered financial, legal, tax, or investment advice. Loan programs, rates, terms, and eligibility requirements are subject to change and may vary based on individual circumstances. Your actual rate, payment, and costs could be higher. Get an official Loan Estimate before choosing a loan.`

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Seller Advantage — ${page.address || 'Handout'}</title><style>
*{box-sizing:border-box;margin:0;padding:0}
@page{size:letter portrait;margin:0}
@media print{.page{page-break-after:always}.page:last-child{page-break-after:avoid}}
html,body{width:8.5in;font-family:'Arial',Helvetica,sans-serif;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:8.5in;height:11in;display:flex;flex-direction:column;overflow:hidden}
.logo-bar{display:flex;align-items:center;gap:12px;padding:12px 36px 10px;flex-shrink:0;border-bottom:1px solid #E5E7EB}
.lb-partner{max-height:44px;max-width:180px;object-fit:contain}
.lb-sep{font-size:18px;color:#bbb;font-weight:200;padding:0 2px}
.lb-neo{max-height:32px;width:auto;object-fit:contain}
.photo-block{position:relative;height:2.75in;flex-shrink:0;overflow:hidden;background:#B0C4D8}
.photo-block img{width:100%;height:100%;object-fit:cover;display:block}
.title-box{position:absolute;bottom:0;left:0;background:rgba(255,255,255,0.93);padding:14px 24px 16px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.title-text{font-size:38px;font-weight:900;color:#111;line-height:1;letter-spacing:-0.01em}
.title-text em{font-style:italic;font-weight:300}
.p1-body{flex:1;display:flex;flex-direction:column;padding:18px 36px 0;min-height:0}
.two-col{display:grid;grid-template-columns:1fr 1fr;gap:28px;margin-bottom:16px}
.sec-head{font-size:9.5px;font-weight:900;letter-spacing:0.13em;text-transform:uppercase;color:${ACCENT};margin-bottom:6px}
.body-p{font-size:11px;line-height:1.72;color:#1a1a1a}
.bg-top{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-bottom:6px}
.bg-bot{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:16px}
.bc{background:#F3F4F6;border-radius:4px;padding:12px 14px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.bc-brand{font-size:8px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:${ACCENT};margin-bottom:5px}
.bc-rate{font-size:28px;font-weight:900;color:#111;line-height:1;margin-bottom:7px;letter-spacing:-0.01em}
.bc-desc{font-size:9.5px;line-height:1.62;color:#444}
.two-col-grow{display:grid;grid-template-columns:1fr 1fr;gap:28px;flex:1;align-content:start;padding-bottom:12px}
.p2-body{flex:1;display:flex;flex-direction:column;padding:18px 36px 0;min-height:0}
.benefits-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px 32px;margin-bottom:16px}
.ben-block .sec-head{margin-bottom:5px}
.tca-sec{flex:1;display:flex;flex-direction:column;min-height:0;margin-bottom:14px}
.tca-sec .sec-head{margin-bottom:5px;flex-shrink:0}
.tca-sec .body-p{margin-bottom:10px;flex-shrink:0}
.tca-img-wrap{flex:1;min-height:0;overflow:hidden;border:1px solid #E5E7EB;border-radius:4px;display:flex;align-items:center}
.tca-img-wrap img{width:100%;height:100%;object-fit:contain;display:block}
.tca-tbl-wrap{flex:1;min-height:0;overflow:hidden;border:1px solid #E5E7EB;border-radius:4px}
table.ct{width:100%;border-collapse:collapse;font-size:11.5px}
.ct thead{border-bottom:2px solid #D1D5DB}
.ct th{font-size:9px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#6B7280;padding:9px 14px;text-align:center;vertical-align:bottom}
.ct th:first-child{text-align:left;width:32%}
.ct td{padding:8px 14px;border-bottom:1px solid #E5E7EB;color:#111;text-align:center;vertical-align:middle}
.ct td:first-child{text-align:left;color:#374151}
.ct .r-rate td{font-weight:700;color:#B91C1C}.ct .r-rate td:first-child{font-weight:400;color:#374151}
.ct .r-pay td{font-weight:800;color:#B91C1C;font-size:12.5px}.ct .r-pay td:first-child{font-weight:400;color:#374151;font-size:11.5px}
.ct .r-save td{color:#B91C1C;font-weight:700}.ct .r-save td:first-child{font-weight:400;color:#374151}
.q-block{border-left:3px solid #0A2540;padding-left:14px;display:flex;flex-direction:column;gap:8px;margin-bottom:14px;flex-shrink:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.q-line{font-size:11px;font-style:italic;color:#111;line-height:1.45}
.talk-line{font-size:11px;color:#1a1a1a;line-height:1.55;margin-bottom:12px;flex-shrink:0}
.contact-row{display:flex;align-items:flex-start;gap:16px;flex-shrink:0;padding-bottom:12px}
.contact-photo{width:72px;height:72px;flex-shrink:0;border-radius:50%;object-fit:cover;border:2px solid #E5E7EB}
.contact-init{width:72px;height:72px;flex-shrink:0;border-radius:50%;background:#0A2540;display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:900;color:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.contact-qr{width:72px;height:72px;flex-shrink:0}
.contact-qr img{width:100%;height:100%;display:block}
.contact-info{flex:1}
.contact-sched{font-size:12.5px;font-weight:800;color:#111;line-height:1.3;margin-bottom:3px}
.contact-url{font-size:11px;color:#1D4ED8;margin-bottom:6px}
.contact-detail{font-size:11px;color:#374151;line-height:1.65}
.disc-row{border-top:1px solid #E5E7EB;padding:6px 0 8px;flex-shrink:0}
.disc{font-size:5.5px;color:#9CA3AF;line-height:1.5}
</style></head><body>
<div class="page">
  <div class="logo-bar">
    ${page.partner_logo ? `<img class="lb-partner" src="${page.partner_logo}" alt="${page.partner_name}" /><span class="lb-sep">×</span>` : ''}
    <img class="lb-neo" src="${NEO_BIG_LOGO}" alt="NEO Home Loans" />
  </div>
  <div class="photo-block">
    ${(page.photos ?? [])[0] ? `<img src="${(page.photos ?? [])[0]}" alt="Home" />` : ''}
    <div class="title-box"><div class="title-text"><em>Seller</em> Advantage</div></div>
  </div>
  <div class="p1-body">
    <div class="two-col">
      <div><div class="sec-head">Affordability, Not Price</div><p class="body-p">At today's rates, the buyer pool doesn't shrink because homes cost too much. It shrinks because the monthly payment doesn't pencil. A buyer who qualifies at 5% is gone at 6.5%+ before they ever see the address.</p></div>
      <div><div class="sec-head">Builders Solved This First</div><p class="body-p">Builders rebuilt their marketing around that single filter. They stopped leading with square footage and price. They started leading with a rate, because that's the number that actually decides whether a buyer can say yes.</p></div>
    </div>
    <div style="margin-bottom:10px"><div class="sec-head">What Builders Are Marketing Right Now</div><p class="body-p">Live promotions from builders active in Utah markets today. None lead with a discounted price. Every one leads with a number that makes the payment work.</p></div>
    <div class="bg-top">
      <div class="bc"><div class="bc-brand">Edge Homes</div><div class="bc-rate">1.99%</div><div class="bc-desc">Interest rate incentive on homes that complete and close within a set window, paired with a no-cost refinance guarantee if rates drop further.</div></div>
      <div class="bc"><div class="bc-brand">McArthur Homes</div><div class="bc-rate">4.75%</div><div class="bc-desc">Marketed directly against the market average of 6.5%, quantified for the buyer as "$352/month savings" on a specific community.</div></div>
      <div class="bc"><div class="bc-brand">Bach Homes</div><div class="bc-rate">4.99%</div><div class="bc-desc">"End of Summer Savings" campaign, positioned against buyers "still reading about high rates" as a permanent fixed-rate offer.</div></div>
    </div>
    <div class="bg-bot">
      <div class="bc"><div class="bc-brand">Visionary Homes</div><div class="bc-rate">4.99%</div><div class="bc-desc">"Built Around What Matters" leads with "save $450/month," not a price, on select quick move-in inventory.</div></div>
      <div class="bc"><div class="bc-brand">David Weekley Homes</div><div class="bc-rate">2.99%–4.99%</div><div class="bc-desc">"Summer Savings Event" advertising a starting rate as low as 2.99% (6.275% APR) on select ARM financing, stacked with move-in package incentives.</div></div>
    </div>
    <div class="two-col-grow">
      <div><div class="sec-head">Where Does the Money Come From?</div><p class="body-p">Not from cutting price. Builders protect their price and their comps, and redirect incentive dollars into buying down the buyer's rate instead. A resale seller who cuts price to move a slow listing does the opposite. It drags the number every future buyer and appraiser compares the neighborhood against.</p></div>
      <div><div class="sec-head">The Seller Advantage Program</div><p class="body-p">A seller-funded credit that buys down the buyer's rate, temporarily or for the life of the loan, advertised on the listing the same way a builder advertises a community.</p></div>
    </div>
  </div>
</div>
<div class="page">
  <div class="logo-bar">
    ${page.partner_logo ? `<img class="lb-partner" src="${page.partner_logo}" alt="${page.partner_name}" /><span class="lb-sep">×</span>` : ''}
    <img class="lb-neo" src="${NEO_BIG_LOGO}" alt="NEO Home Loans" />
  </div>
  <div class="p2-body">
    <div class="benefits-grid">
      <div class="ben-block"><div class="sec-head">More Eyeballs</div><p class="body-p">A below-market rate is scroll-stopping, sharable ad copy, giving buyers a reason to click your listing instead of scrolling past it.</p></div>
      <div class="ben-block"><div class="sec-head">A Wider Buyer Pool</div><p class="body-p">Lowering the payment re-qualifies buyers who were priced out at market rate, without changing your asking price at all.</p></div>
      <div class="ben-block"><div class="sec-head">Faster Sale, Stronger Price</div><p class="body-p">Buyers compare payment, not sticker price. More qualified buyers touring sooner means less time on market and less pressure to negotiate price down later.</p></div>
      <div class="ben-block"><div class="sec-head">Answers the Builder Down the Street</div><p class="body-p">Buyers cross-shopping your listing against new construction are already comparing rates. Now you can meet that pitch head-on instead of losing them to it.</p></div>
    </div>
    <div class="tca-sec">
      <div class="sec-head">See It in Action</div>
      <p class="body-p">A static example on a ${price} purchase: the same buyer, multiple ways to finance it.</p>
      ${(page.rate_scenarios && page.rate_scenarios.length > 0)
        ? buildScenarioTableHtml(page.rate_scenarios as Scenario[], page.list_price)
        : `<div style="border:1px solid #E5E7EB;border-radius:4px;padding:20px;text-align:center;color:#94A3B8;font-size:11px;">No financing scenarios added yet</div>`
      }
    </div>
    <div class="q-block">
      <div class="q-line">Why have builders pivoted to selling a rate and a payment instead of a price?</div>
      <div class="q-line">Where are the incentive dollars funding that buydown actually coming from?</div>
      <div class="q-line">What happens to your next listing when it uses that same strategy?</div>
      <div class="q-line">Are you willing to do something different to solve today's #1 real estate problem?</div>
    </div>
    <p class="talk-line">Talk with ${page.partner_name ? 'your ' + page.partner_name + ' lending partner' : 'your lending partner'} about structuring a Seller Advantage offer on your next listing.</p>
    <div class="contact-row">
      ${page.advisor_photo ? `<img class="contact-photo" src="${page.advisor_photo}" alt="${page.advisor_name}" />` : `<div class="contact-init">${(page.advisor_name?.[0] ?? 'N').toUpperCase()}</div>`}
      ${scheduleUrl ? `<div class="contact-qr"><img src="${qrUrl}" alt="QR" /></div>` : ''}
      <div class="contact-info">
        ${scheduleUrl ? `<div class="contact-sched">Schedule your Financial Transition Plan with ${page.advisor_name || 'your advisor'}</div><div class="contact-url">${scheduleUrl.replace(/^https?:\/\//, '')}</div>` : `<div class="contact-sched">${page.advisor_name || 'Your NEO Mortgage Advisor'}</div>`}
        <div class="contact-detail">${page.advisor_name ? `${page.advisor_name}, ${page.advisor_title || 'Mortgage Advisor'}${advisorNmls ? ', ' + advisorNmls : ''}` : (page.advisor_title || 'Mortgage Advisor')}<br>${[page.advisor_phone, page.advisor_email].filter(Boolean).join(' · ')}</div>
      </div>
    </div>
    <div class="disc-row"><p class="disc">${DISC}</p></div>
  </div>
</div>
<script>window.onload=function(){window.print()}</script>
</body></html>`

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
  advisor_name: string; advisor_title: string; advisor_email: string
  advisor_phone: string; advisor_photo: string; advisor_nmls: string
  partner_name: string; partner_title: string; partner_email: string
  partner_phone: string; partner_photo: string; partner_nmls: string; partner_logo: string
  tca_url: string | null
  tca_screenshot: string | null
  loom_url: string | null
  schedule_url: string | null
  bntouch_user_id: string | null
  callout_text: string | null
  seller_contribution: number | null
  seller_contribution_pct: number | null
  rate_scenarios: Array<{
    label: string; down_pct: number; market_rate: number; buydown_rate: number
    market_payment: number; buydown_payment: number; loan_type: string; term_years: number; apr: number
  }> | null
  seller_advantage_pdf_url: string | null
  show_seller_advantage_pdf: boolean | null
}

export default function ListingPresentationPage({ slug }: { slug: string }) {
  const [page, setPage] = useState<PageData | null>(null)
  const [loading, setLoading] = useState(true)
  const [mounted, setMounted] = useState(false)
  const [dbError, setDbError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'overview' | 'tca' | 'contact'>('tca')
  const [pdfOpen, setPdfOpen] = useState(true)
  const [showApply, setShowApply] = useState(false)
  useEffect(() => { setMounted(true) }, [])
  useEffect(() => {
    const sb = createClient()
    sb.from('open_house_pages')
      .select('*')
      .eq('slug', slug)
      .limit(1)
      .then(({ data, error }) => {
        if (error) { setDbError(`DB error: ${error.message}`); setLoading(false); return }
        if (!data || data.length === 0) { setDbError(`No page found for "${slug}"`); setLoading(false); return }
        if (data[0].status !== 'active') { setDbError('Page not active'); setLoading(false); return }
        const row = data[0]
        const pageData: PageData = {
          partner_name: '', partner_title: '', partner_email: '', partner_phone: '',
          partner_photo: '', partner_nmls: '', partner_logo: '', tca_url: null, tca_screenshot: null, loom_url: null, schedule_url: null, bntouch_user_id: null,
          ...row,
        } as PageData

        // Fetch advisor profile for schedule_url + always get latest partner logo
        const fetchExtras = async () => {
          const [profileRes, partnerRes] = await Promise.all([
            row.created_by
              ? sb.from('profiles').select('schedule_url, bntouch_user_id, headshot_url, full_name, title, email, phone, nmls').eq('id', row.created_by).single()
              : Promise.resolve({ data: null }),
            pageData.partner_name
              ? sb.from('marketing_partners').select('logo_url, name')
              : Promise.resolve({ data: null }),
          ])
          const profileData = profileRes.data as { schedule_url?: string; bntouch_user_id?: string; headshot_url?: string; full_name?: string; title?: string; email?: string; phone?: string; nmls?: string } | null
          const scheduleUrl = profileData?.schedule_url ?? null
          const bntouchUserId = profileData?.bntouch_user_id ?? null
          let finalData = {
            ...pageData,
            schedule_url: scheduleUrl,
            bntouch_user_id: bntouchUserId,
            advisor_photo: pageData.advisor_photo || profileData?.headshot_url || '',
            advisor_name: pageData.advisor_name || profileData?.full_name || '',
            advisor_title: pageData.advisor_title || profileData?.title || '',
            advisor_email: pageData.advisor_email || profileData?.email || '',
            advisor_phone: pageData.advisor_phone || profileData?.phone || '',
            advisor_nmls: pageData.advisor_nmls || profileData?.nmls || '',
          }
          if (partnerRes.data) {
            const match = (partnerRes.data as { name: string; logo_url: string }[]).find(p =>
              p.name.toLowerCase().trim() === pageData.partner_name.toLowerCase().trim()
            )
            if (match?.logo_url) finalData = { ...finalData, partner_logo: match.logo_url }
          }
          setPage(finalData)
        }
        fetchExtras()
        setLoading(false)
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
        <div style={{ color: C.muted, marginTop: 8 }}>This listing may have been removed.</div>
        {dbError && <div style={{ marginTop: 16, padding: 12, background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 8, fontSize: 12, color: '#991B1B', textAlign: 'left', fontFamily: 'monospace', wordBreak: 'break-all' }}>{dbError}</div>}
      </div>
    </div>
  )

  const loomId = page.loom_url ? loomIdFromUrl(page.loom_url) : null

  const TABS = [
    { id: 'overview', label: 'Property' },
    { id: 'tca', label: 'Seller Advantage' },
    { id: 'contact', label: 'Contact' },
  ] as const

  return (
    <div style={{ minHeight: '100vh', background: C.bg, fontFamily: "'Montserrat', system-ui, sans-serif" }}>
      {/* Header */}
      <header style={{ background: C.navy, padding: '14px 0' }}>
        <div style={{ maxWidth: 900, margin: '0 auto', padding: '0 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          {page.partner_logo && (
            <img src={page.partner_logo} alt={page.partner_name} style={{ maxHeight: 52, maxWidth: 180, objectFit: 'contain' }} />
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <img src="https://8blocks.s3.us-west-1.amazonaws.com/neo/images/logo-allwhite.png" alt="NEO Home Loans" style={{ height: 32, width: 'auto' }} />
            <button onClick={() => openFlyer(page)}
              style={{ background: C.accent, color: C.navy, border: 'none', borderRadius: 8, padding: '8px 16px', fontSize: 13, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>
              ↓ Download Flyer
            </button>
          </div>
        </div>
      </header>

      <div style={{ maxWidth: 900, margin: '0 auto', padding: '24px 20px 60px' }}>

        {/* Photos */}
        <PhotoGallery photos={page.photos ?? []} address={page.address} />

        {/* Price + Address + Stats */}
        <div style={{ marginTop: 20 }}>
          <div className="lp-price" style={{ fontWeight: 800, color: C.navy, lineHeight: 1 }}>{Number(page.list_price) > 0 ? fmtPrice(page.list_price) : 'Price Upon Request'}</div>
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

          {/* Partner card (first) */}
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

          {/* Advisor card (second) */}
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
                  {page.advisor_email && <a href={`mailto:${page.advisor_email}?subject=Listing — ${page.address}`} style={{ fontSize: 11, color: C.muted, textDecoration: 'none', wordBreak: 'break-all' }}>{page.advisor_email}</a>}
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

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 0, borderBottom: `2px solid ${C.border}`, marginBottom: 28 }}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id)}
              className="lp-tab-btn"
              style={{ border: 'none', background: 'transparent', cursor: 'pointer',
                fontWeight: activeTab === t.id ? 700 : 500,
                color: activeTab === t.id ? C.navy : C.muted,
                borderBottom: `2px solid ${activeTab === t.id ? C.navy : 'transparent'}`, marginBottom: -2 }}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Property Tab */}
        {activeTab === 'overview' && (
          <div>
            {page.description && (
              <div style={{ background: C.white, borderRadius: 14, border: `1px solid ${C.border}`, padding: 24 }}>
                <div style={{ fontWeight: 700, fontSize: 16, color: C.navy, marginBottom: 10 }}>About This Property</div>
                <div style={{ fontSize: 14, color: C.dim, lineHeight: 1.75, whiteSpace: 'pre-wrap' }}>{page.description}</div>
              </div>
            )}
          </div>
        )}

        {/* Seller Advantage Tab */}
        {activeTab === 'tca' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

            {/* PDF Presentation */}
            {(page.show_seller_advantage_pdf !== false) && (() => {
              const pdfUrl = getSaPdfUrl(page)
              return (
                <div style={{ background: C.white, borderRadius: 14, border: `1px solid ${C.border}`, overflow: 'hidden' }}>
                  <div style={{ padding: '14px 20px', background: C.navy, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>Seller Advantage Program</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                      <a href={pdfUrl} target="_blank" rel="noopener noreferrer"
                        style={{ color: C.accent, fontSize: 13, fontWeight: 600, textDecoration: 'none' }}>
                        Open Full Screen ↗
                      </a>
                      <button
                        onClick={() => setPdfOpen(o => !o)}
                        style={{
                          background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)',
                          color: '#fff', borderRadius: 7, padding: '4px 12px', fontSize: 12,
                          fontWeight: 700, cursor: 'pointer',
                        }}
                      >
                        {pdfOpen ? 'Hide ▲' : 'Show ▼'}
                      </button>
                    </div>
                  </div>
                  {pdfOpen && (
                    <iframe
                      src={pdfUrl + '#toolbar=0&navpanes=0&scrollbar=1'}
                      className="lp-iframe-pdf"
                      style={{ width: '100%', border: 'none', display: 'block' }}
                      title="Seller Advantage Presentation"
                    />
                  )}
                </div>
              )
            })()}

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

            {/* Rate Scenarios — shown when scenarios are manually entered */}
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
                        <div style={{ background: C.navy, padding: '20px 24px' }}>
                          <div style={{ fontSize: 13, fontWeight: 800, color: C.accent, letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: hasBuydown ? 20 : 0 }}>
                            {hasBuydown ? cleanLabel(s.label) : 'Market Rate'}
                          </div>
                          {hasBuydown && (
                            <div style={{ display: 'flex', gap: 0, flexWrap: 'wrap' }}>
                              <div style={{ flex: '1 1 140px', paddingRight: 28, borderRight: '1px solid rgba(255,255,255,0.12)', marginRight: 28 }}>
                                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.55)', fontWeight: 600, marginBottom: 4 }}>Year 1 payment-equivalent*</div>
                                <div style={{ fontSize: 48, fontWeight: 900, color: C.accent, lineHeight: 1, letterSpacing: '-0.03em' }}>{s.buydown_rate.toFixed(3)}%</div>
                                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.45)', marginTop: 4 }}>First 12 payments</div>
                              </div>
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
                        <div style={{ padding: '20px 24px', background: '#fff', flex: 1 }}>
                          <div style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12 }}>Estimated total monthly housing</div>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 10 }}>
                            {cards.map((card, ci) => {
                              const isBuydownYear = !card.isLast && hasBuydown
                              const pmt = card.pi > 0 ? card.pi : card.piti
                              const pmtStr = pmt.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                              const payCount = ci < buydownYears || !hasBuydown ? '12 payments' : `${totalMonths - buydownYears * 12} payments`
                              return (
                                <div key={ci} style={{ background: isBuydownYear ? C.navy : '#F4F6F8', borderRadius: 12, padding: '18px 20px', border: isBuydownYear ? 'none' : `1.5px solid ${C.border}` }}>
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
              </div>
            )}

            {/* Scenario comparison table */}
            {page.rate_scenarios && page.rate_scenarios.length > 0 && (
              <ScenarioTable scenarios={page.rate_scenarios as Scenario[]} listPrice={page.list_price} />
            )}

            {/* TCA Embed */}
            {page.tca_url ? (
              <div style={{ background: C.white, borderRadius: 14, border: `1px solid ${C.border}`, overflow: 'hidden' }}>
                <div style={{ background: C.navy }}>
                  <div style={{ padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>Total Cost Analysis</div>
                    <a href={page.tca_url} target="_blank" rel="noopener noreferrer"
                      style={{ color: C.accent, fontSize: 13, fontWeight: 600, textDecoration: 'none' }}>
                      Open Full Screen ↗
                    </a>
                  </div>
                  <div style={{ padding: '0 20px 12px', display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                    <svg width="14" height="16" viewBox="0 0 40 44" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ flexShrink: 0, marginTop: 1 }}><path d="M5 20L20 7L35 20V40H26V29H14V40H5V20Z" stroke="rgba(255,255,255,0.5)" strokeWidth="2.5" fill="none"/><line x1="14" y1="25" x2="26" y2="25" stroke="rgba(255,255,255,0.5)" strokeWidth="2"/><line x1="14" y1="30" x2="26" y2="30" stroke="rgba(255,255,255,0.5)" strokeWidth="2"/></svg>
                    <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.45)', lineHeight: 1.6 }}>Special financing incentive available! This home qualifies for a reduced interest rate or closing cost credit when financed through NEO Home Loans, the preferred lender. Participation is optional; buyers may use any lender of their choice. Contact listing agent or lender for details.</div>
                  </div>
                </div>
                <iframe
                  src={page.tca_url}
                  className="lp-iframe-tca"
                  style={{ width: '100%', border: 'none', display: 'block' }}
                  title="Total Cost Analysis"
                  allow="fullscreen"
                />
              </div>
            ) : null}

          </div>
        )}

        {/* Contact Tab */}
        {activeTab === 'contact' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

            {/* Apply to Purchase CTA */}
            <div style={{ background: C.white, borderRadius: 16, border: `1px solid ${C.border}`, padding: '24px 28px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: C.accent, textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 6 }}>Ready to move forward?</div>
                <div style={{ fontSize: 17, fontWeight: 800, color: C.navy, lineHeight: 1.3 }}>Get Fully Underwritten Approval Today</div>
                <div style={{ fontSize: 13, color: C.muted, marginTop: 4 }}>Get pre-approved in minutes.</div>
              </div>
              <button onClick={() => setShowApply(true)}
                style={{ background: C.navy, color: '#fff', fontWeight: 800, fontSize: 14, padding: '13px 26px', borderRadius: 10, border: 'none', cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0 }}>
                Get Approved →
              </button>
            </div>

            {/* Schedule CTA */}
            <div style={{ background: C.navy, borderRadius: 16, padding: '32px 28px 28px', textAlign: 'center' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: C.accent, textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 10 }}>Ready to connect?</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#fff', lineHeight: 1.3, marginBottom: 20 }}>
                Schedule a time to talk with {page.advisor_name?.split(' ')[0] || 'your advisor'}
              </div>
              <div style={{ display: 'flex', gap: 12, marginBottom: 28, textAlign: 'left', flexWrap: 'wrap' }}>
                {[
                  { num: '01', text: 'Answer all your questions about the Seller Advantage program' },
                  { num: '02', text: 'Help you secure below-market interest rates on your new home purchase' },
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

        {/* Apply to Purchase Modal */}
        {showApply && <ApplyModal address={page.address} bntouchUserId={page.bntouch_user_id} onDismiss={() => setShowApply(false)} />}
      </div>

      {/* Legal Disclaimer Footer */}
      <div style={{ background: '#F1F5F9', borderTop: '1px solid #E4E8EC', padding: '20px' }}>
        <div style={{ maxWidth: 900, margin: '0 auto', fontSize: 9, color: '#94A3B8', lineHeight: 1.7 }}>
          {(() => {
            const ctRate = page.callout_text?.match(/([\d.]+)%/)?.[1] ?? null
            const scenarios = page.rate_scenarios ?? []
            const matched = ctRate ? scenarios.find((s:any) => Math.abs(s.buydown_rate - parseFloat(ctRate)) < 0.01) : scenarios.reduce((min:any,s:any) => (!min || s.buydown_rate < min.buydown_rate) ? s : min, null as any)
            const rate = ctRate ?? (matched ? matched.buydown_rate.toFixed(3) : null)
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
                <strong style={{ color: '#64748B' }}>Planning assumptions and required disclosures.</strong> This is a planning illustration, not a commitment to lend. Rates, APR, costs, credits, payments, and program availability must be confirmed for the buyer and property.
                Property value and appreciation are assumptions, not guarantees. Taxes, insurance, mortgage insurance, HOA dues, and selling costs may change.
                Temporary buydown payments are funded from a closing deposit; the note rate and qualifying payment do not change, and the payment increases on schedule until it reaches the full note-rate payment.
                Owner-occupied primary residence. Credit, income, assets, property, and program eligibility remain subject to review. No values shown are an approval or a promise of future market conditions.
                Illustrated financing uses an assumed credit score of 780. Actual pricing and eligibility depend on the buyer, property, and current lender terms; this is not a credit approval.
                Rates, APRs, payments, fees, and other financing terms are illustrative and subject to current lender pricing, borrower and property eligibility, and final verification. This illustration is not a Loan Estimate, rate lock, loan approval, or commitment to lend. Equal Housing Opportunity.<br /><br />
                <strong style={{ color: '#64748B' }}>Copyright, Licensing &amp; Corporate Disclosures</strong><br />
              </>
            )
          })()}
          <BetterDisclaimer style={{ marginTop: 16 }} />
        </div>
      </div>

      <style>{`
        * { box-sizing: border-box; }
        body { margin: 0; font-family: 'Montserrat', system-ui, sans-serif; }
        a { color: inherit; }
        .lp-gallery-img { width: 100%; height: 340px; object-fit: cover; display: block; }
        .lp-price { font-size: 30px; }
        .lp-tab-btn { padding: 10px 22px; font-size: 14px; }
        .lp-contact-grid { max-width: 480px; }
        .lp-iframe-pdf { height: 700px; }
        .lp-iframe-tca { height: 820px; }
        .lp-agent-col { width: 220px; }
        @media (max-width: 600px) {
          .lp-gallery-img { height: 220px; }
          .lp-price { font-size: 22px; }
          .lp-tab-btn { padding: 8px 12px; font-size: 12px; }
          .lp-contact-grid { max-width: 100%; }
          .lp-iframe-pdf { height: 420px; }
          .lp-iframe-tca { height: 500px; }
          .lp-agent-col { width: 100%; }
        }
      `}</style>
    </div>
  )
}

// ─── Apply to Purchase Modal ──────────────────────────────────────────────────
function ApplyModal({ address, bntouchUserId, onDismiss }: { address: string; bntouchUserId: string | null; onDismiss: () => void }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const iframeRef = useRef<HTMLIFrameElement | null>(null)
  const formRef = useRef<HTMLFormElement | null>(null)
  const userId = bntouchUserId || '10543'

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) { setError('Please enter your name.'); return }
    if (!email.trim() || !email.includes('@')) { setError('Please enter a valid email.'); return }
    if (!phone.trim() || phone.replace(/\D/g, '').length < 10) { setError('Please enter a valid phone number.'); return }
    setError(''); setSubmitting(true)
    if (formRef.current) formRef.current.submit()
    setTimeout(() => { setSubmitted(true); setSubmitting(false) }, 1200)
  }

  const C2 = { navy: '#0A2540', accent: '#5BCBF5', bg: '#F4F6F8', border: '#E4E8EC', muted: '#6B7280' }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
      onClick={onDismiss}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(10,37,64,0.7)', backdropFilter: 'blur(4px)' }} />
      <div style={{ position: 'relative', background: '#fff', borderRadius: 20, width: '100%', maxWidth: 420, padding: 32, boxShadow: '0 24px 60px rgba(0,0,0,0.3)' }}
        onClick={e => e.stopPropagation()}>
        <button onClick={onDismiss} style={{ position: 'absolute', top: 16, right: 16, background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: C2.muted, lineHeight: 1 }}>×</button>
        {submitted ? (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <div style={{ fontSize: 44, marginBottom: 14 }}>🎉</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: C2.navy, marginBottom: 10 }}>Application Received!</div>
            <div style={{ fontSize: 14, color: C2.muted, lineHeight: 1.6, marginBottom: 24 }}>Our team will reach out within 1 business day to walk you through next steps.</div>
            <button onClick={onDismiss} style={{ background: C2.navy, color: '#fff', border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 14, padding: '12px 28px', cursor: 'pointer' }}>Done</button>
          </div>
        ) : (
          <>
            <div style={{ fontSize: 11, fontWeight: 700, color: C2.accent, textTransform: 'uppercase', letterSpacing: '0.14em', marginBottom: 8 }}>Purchase Application</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: C2.navy, marginBottom: 4 }}>Get Fully Underwritten Approval Today</div>
            <div style={{ fontSize: 13, color: C2.muted, marginBottom: 24, lineHeight: 1.5 }}>Fill out below and a NEO advisor will reach out to get you started.</div>
            {error && <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 8, padding: '10px 14px', marginBottom: 16, fontSize: 13, color: '#DC2626' }}>{error}</div>}
            <form ref={formRef} onSubmit={handleSubmit} action="https://www.bntouchmortgage.net/api/webform/" method="POST" target="bnt_apply_iframe">
              <input type="hidden" name="user_id" value={userId} />
              <input type="hidden" name="source" value={`Apply to Purchase — ${address}`} />
              <input type="hidden" name="lead_source" value="Web — Listing Apply Form" />
              <input type="hidden" name="first_name" value={name.split(' ')[0] || name} />
              <input type="hidden" name="last_name" value={name.split(' ').slice(1).join(' ') || ''} />
              <input type="hidden" name="email_address" value={email} />
              <input type="hidden" name="phone" value={phone} />
              <input type="hidden" name="comments" value={`Purchase inquiry for: ${address}`} />
              {[
                { label: 'Full Name', val: name, set: setName, ph: 'Jane Smith', type: 'text' },
                { label: 'Email Address', val: email, set: setEmail, ph: 'you@email.com', type: 'email' },
                { label: 'Phone Number', val: phone, set: setPhone, ph: '(555) 555-5555', type: 'tel' },
              ].map(f => (
                <div key={f.label} style={{ marginBottom: 14 }}>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: C2.navy, marginBottom: 5, letterSpacing: '0.04em', textTransform: 'uppercase' }}>{f.label}</label>
                  <input type={f.type} value={f.val} placeholder={f.ph}
                    onChange={e => f.set(e.target.value)}
                    style={{ width: '100%', padding: '11px 14px', border: `1px solid ${C2.border}`, borderRadius: 8, fontSize: 14, fontFamily: 'inherit', outline: 'none', color: '#111', boxSizing: 'border-box' }} />
                </div>
              ))}
              <button type="submit" disabled={submitting}
                style={{ width: '100%', padding: '14px 0', background: C2.navy, color: '#fff', border: 'none', borderRadius: 10, fontWeight: 800, fontSize: 15, cursor: submitting ? 'not-allowed' : 'pointer', marginTop: 6, opacity: submitting ? 0.7 : 1 }}>
                {submitting ? 'Submitting…' : 'Submit Application →'}
              </button>
            </form>
            <iframe ref={iframeRef} name="bnt_apply_iframe" title="BNTouch Apply" style={{ display: 'none' }} />
            <div style={{ fontSize: 10, color: C2.muted, textAlign: 'center', marginTop: 14, lineHeight: 1.5 }}>
              By submitting, you agree to be contacted by a NEO Home Loans advisor. Message &amp; data rates may apply.
            </div>
          </>
        )}
      </div>
    </div>
  )
}
