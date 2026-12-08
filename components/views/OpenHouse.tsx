'use client'
import { useState, useEffect, useRef, useCallback } from 'react'
import { useApp } from '@/lib/appContext'
import { slugify } from '@/lib/openHouseMath'
import { renderRateGraphic } from '@/lib/rateGraphicCanvas'
import ScenarioBuilder from '@/components/ScenarioBuilder'

interface MarketingPartner {
  id: string; name: string; title: string; company: string
  phone: string; email: string; headshot_url: string; logo_url: string
}

const C = {
  navy: '#0A2540', accent: '#5BCBF5', white: '#fff',
  bg: '#F4F6F8', border: '#E4E8EC', muted: '#858889', dim: '#5C6570', text: '#26303B',
  green: '#16a34a', red: '#dc2626',
}

function fmtPrice(n: number) { return '$' + Math.round(n).toLocaleString() }

interface OHPage {
  id: string; slug: string; address: string; city: string; state: string; zip: string
  beds: number; baths: number; sqft: number; list_price: number
  status: string; created_at: string; advisor_name: string
  photos: string[]; lot_size: string; year_built: number; description: string
  advisor_title: string; advisor_email: string; advisor_phone: string
  advisor_photo: string; advisor_nmls: string
  partner_name: string; partner_title: string; partner_email: string
  partner_phone: string; partner_photo: string; partner_nmls: string; partner_logo: string
  tca_url: string
  tca_screenshot: string
  loom_url: string
  callout_text: string | null
  seller_advantage_pdf_url: string | null
  seller_contribution: number | null
  seller_contribution_pct: number | null
  rate_scenarios: RateScenario[] | null
}

interface RateScenario {
  label: string
  down_pct: number
  market_rate: number
  buydown_rate: number
  market_payment: number
  buydown_payment: number
  loan_type: string
  term_years: number
  apr: number
}

function SectionHead({ title, sub }: { title: string; sub?: string }) {
  return (
    <div style={{ marginBottom: 14, paddingBottom: 8, borderBottom: `1px solid ${C.border}` }}>
      <div style={{ fontWeight: 700, fontSize: 14, color: C.navy }}>{title}</div>
      {sub && <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{sub}</div>}
    </div>
  )
}

function Field({ label, name, type = 'text', placeholder = '', half = false, note = '', value, onChange }: {
  label: string; name: string; type?: string; placeholder?: string; half?: boolean; note?: string
  value: string; onChange: (name: string, value: string) => void
}) {
  return (
    <div style={{ flex: half ? '0 0 calc(50% - 6px)' : '1 1 100%', minWidth: 0 }}>
      <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: C.dim, marginBottom: 5, letterSpacing: '0.04em', textTransform: 'uppercase' }}>{label}</label>
      <input
        type="text"
        inputMode={type === 'number' ? 'decimal' : 'text'}
        placeholder={placeholder} value={value}
        onChange={e => onChange(name, e.target.value)}
        style={{ width: '100%', padding: '9px 12px', border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, color: C.text, outline: 'none', background: C.white }}
      />
      {note && <div style={{ fontSize: 11, color: C.muted, marginTop: 3 }}>{note}</div>}
    </div>
  )
}

// ─── Flyer Generator ──────────────────────────────────────────────────────────
function openFlyer(page: OHPage) {
  const NEO = '#0A2540'
  const CYAN = '#5BCBF5'
  const photos = page.photos ?? []
  const hero = photos[0] ?? ''
  const small = [photos[1] ?? '', photos[2] ?? '', photos[3] ?? '']
  const desc = (page.description ?? '').slice(0, 900)
  const price = page.list_price ? fmtPrice(page.list_price) : ''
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

/* ── HERO ── */
.hero {
  position: relative;
  width: 100%; height: 3.1in;
  overflow: hidden;
  background: #CBD5E1;
}
.hero img { width: 100%; height: 100%; object-fit: cover; display: block; }
.hero-fallback {
  width: 100%; height: 100%;
  background: linear-gradient(135deg, ${NEO} 0%, #1a4a7c 100%);
  display: flex; align-items: center; justify-content: center;
  font-size: 72px;
}
.hero-overlay {
  position: absolute; inset: 0;
  background: linear-gradient(to top, rgba(10,37,64,0.88) 0%, rgba(10,37,64,0.1) 55%, transparent 100%);
  -webkit-print-color-adjust: exact; print-color-adjust: exact;
}
.hero-content {
  position: absolute; bottom: 0; left: 0; right: 0;
  padding: 18px 24px 16px;
  display: flex; align-items: flex-end; justify-content: space-between;
}
.hero-address { color: #fff; }
.hero-street { font-size: 22px; font-weight: 900; line-height: 1.1; text-shadow: 0 1px 4px rgba(0,0,0,0.4); }
.hero-city { font-size: 13px; font-weight: 500; opacity: 0.85; margin-top: 3px; }
.hero-logo { display: flex; flex-direction: column; align-items: flex-end; gap: 14px; }
.hero-logo .neo-logo { max-height: 30px; max-width: 110px; object-fit: contain; }
.hero-logo .hero-partner-logo { max-height: 56px; max-width: 180px; object-fit: contain; }

/* ── PRICE BAR ── */
.price-bar {
  height: 0.55in;
  background: ${NEO};
  display: flex; align-items: center;
  padding: 0 24px;
  gap: 0;
  -webkit-print-color-adjust: exact; print-color-adjust: exact;
}
.price-tag { font-size: 11px; font-weight: 700; color: rgba(255,255,255,0.5); text-transform: uppercase; letter-spacing: 0.12em; margin-right: 10px; }
.price-value { font-size: 30px; font-weight: 900; color: ${CYAN}; letter-spacing: -0.01em; }
.price-divider { width: 1px; height: 28px; background: rgba(91,203,245,0.25); margin: 0 20px; flex-shrink: 0; }
.stats-row { display: flex; gap: 0; flex-wrap: nowrap; overflow: hidden; }
.stat-chip {
  font-size: 10px; font-weight: 700; color: rgba(255,255,255,0.85);
  padding: 0 12px; white-space: nowrap;
  border-right: 1px solid rgba(91,203,245,0.2);
}
.stat-chip:last-child { border-right: none; }

/* ── MAIN ── */
.main { display: flex; height: 5.97in; }

/* LEFT COLUMN */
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

/* RIGHT COLUMN */
.right { flex: 0 0 42%; padding: 16px 20px 12px 14px; display: flex; flex-direction: column; gap: 10px; }
.photo-slot { flex: 1; min-height: 0; overflow: hidden; border-radius: 8px; border: 1px solid #E4E8EC; background: #F1F5F9; }
.photo-slot img { width: 100%; height: 100%; object-fit: cover; display: block; border-radius: 8px; }
.photo-empty { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: #CBD5E1; font-size: 28px; }

/* ── CONTACT BAR ── */
.contact-bar {
  height: 0.95in;
  background: ${NEO};
  display: flex; align-items: stretch;
  -webkit-print-color-adjust: exact; print-color-adjust: exact;
}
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

/* ── FOOTER ── */
.footer {
  height: 0.43in;
  background: #F8FAFC;
  border-top: 2px solid ${CYAN};
  display: flex; align-items: center; justify-content: space-between;
  padding: 0 20px;
  -webkit-print-color-adjust: exact; print-color-adjust: exact;
}
.footer-disc { font-size: 4px; color: #9CA3AF; line-height: 1.25; }
.footer-ehl { font-size: 7px; font-weight: 700; color: #9CA3AF; letter-spacing: 0.05em; }
</style>
</head>
<body>

<!-- HERO -->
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

<!-- PRICE BAR -->
<div class="price-bar">
  ${price ? `<span class="price-tag">List Price</span><span class="price-value">${price}</span>` : ''}
  ${(price && stats.length > 0) ? `<div class="price-divider"></div>` : ''}
  ${stats.length > 0 ? `<div class="stats-row">${stats.map(s => `<span class="stat-chip">${s}</span>`).join('')}</div>` : ''}
</div>

<!-- MAIN CONTENT -->
<div class="main">

  <!-- LEFT -->
  <div class="left">
    ${desc ? `
    <div>
      <div class="section-label">About This Property</div>
      <p class="desc-text">${desc.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>
    </div>` : ''}

    <div class="tca-card">
      <div class="tca-header"><div class="tca-header-dot"></div><span class="tca-header-text">Total Cost Analysis</span></div>
      ${page.tca_screenshot ? `<div class="tca-img"><img src="${page.tca_screenshot}" alt="Total Cost Analysis" /></div>` : `<div class="tca-placeholder"><div style="font-size:28px;opacity:0.4">📊</div><div>Upload a TCA screenshot in the listing presentation editor</div></div>`}
    </div>
  </div>

  <!-- RIGHT -->
  <div class="right">
    ${small.map((url, i) => `
    <div class="photo-slot">
      ${url ? `<img src="${url}" alt="Photo ${i + 2}" />` : `<div class="photo-empty">🏠</div>`}
    </div>`).join('')}
  </div>

</div>

<!-- CONTACT BAR -->
<div class="contact-bar">
  ${page.partner_name ? `
  <div class="contact-cell">
    ${page.partner_photo
      ? `<img class="c-photo" src="${page.partner_photo}" alt="${page.partner_name}" />`
      : `<div class="c-init">${(page.partner_name[0] ?? '?').toUpperCase()}</div>`}
    <div class="c-info">
      <div class="c-role">${page.partner_title || 'Listing Agent'}</div>
      <div class="c-name">${page.partner_name}</div>
      <div class="c-detail">${[page.partner_phone, page.partner_email, partnerNmls].filter(Boolean).join('<br>')}</div>
    </div>
  </div>
  <div class="contact-sep"></div>` : ''}


  ${page.advisor_name ? `
  <div class="contact-sep"></div>
  <div class="contact-cell" style="justify-content:flex-end">
    <div class="c-info" style="text-align:right">
      <div class="c-role">${page.advisor_title || 'Mortgage Advisor'} · NEO Home Loans</div>
      <div class="c-name">${page.advisor_name}</div>
      <div class="c-detail">${[page.advisor_phone, page.advisor_email, advisorNmls].filter(Boolean).join('<br>')}</div>
    </div>
    ${page.advisor_photo
      ? `<img class="c-photo" src="${page.advisor_photo}" alt="${page.advisor_name}" />`
      : `<div class="c-init">${(page.advisor_name[0] ?? '?').toUpperCase()}</div>`}
  </div>` : ''}
</div>

<!-- FOOTER -->
<div class="footer">
  <span class="footer-disc">Special financing incentive available! This home qualifies for a reduced interest rate or closing cost credit when financed through NEO Home Loans, the preferred lender. Participation is optional; buyers may use any lender of their choice. Contact listing agent or lender for details. | © 2026 Better Home &amp; Finance Holding Company and/or its affiliates. Better is a family of companies. Better Mortgage Corporation provides home loans; Better Real Estate, LLC and Better Real Estate California Inc License # 02164055 provides real estate services; Better Cover, LLC sells insurance products; and Better Settlement Services provides title insurance services; and Better Inspect, LLC provides home inspection services. All rights reserved. Better BMC operates under the name Better Mortgage Corporation in New York. Home lending products offered by Better Mortgage Corporation. Better Mortgage Corporation is a direct lender. NMLS #330511. 1 World Trade Center, 80th Floor, New York, NY 10007. Loans made or arranged pursuant to a California Finance Lenders Law License. Not available in all states. Equal Housing Lender. NMLS Consumer Access | Better Real Estate, LLC dba BRE, Better Home Services, BRE Services, LLC and Better Real Estate, and operating in the State of California through its wholly owned subsidiary Better Real Estate California Inc., is a licensed real estate brokerage, corporate headquarters at 325-41 Chestnut Street, Suite 826, Philadelphia, PA 19106. Equal Housing Opportunity. All rights reserved. | Better Settlement Services, LLC. 325-41 Chestnut Street, Suite 803, Philadelphia, PA 19106. | Better Cover, LLC, a Pennsylvania Resident Producer Agency. License #881593. 325-41 Chestnut Street, Suite 807, Philadelphia, PA 19106. | Better Inspect, LLC, 325-41 Chestnut Street, Suite 846, Philadelphia, PA 19106. | Better Mortgage Corporation, Better Real Estate, LLC, Better Settlement Services, LLC, Better Cover, LLC, Better Connect, and Better Inspect, LLC are separate operating subsidiaries of Better Home &amp; Finance Holding Company. Products not available in all states. | Licensed by the Department of Financial Protection and Innovation under the California Residential Mortgage Lending Act.</span>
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
function openSellerAdvantage(page: OHPage) {
  const NEO_BIG_LOGO = 'https://8blocks.s3-us-west-1.amazonaws.com/neo/images/logo-big.jpg'
  const advisorNmls = page.advisor_nmls ? `NMLS# ${page.advisor_nmls}` : ''
  const price = Number(page.list_price) > 0 ? '$' + Math.round(page.list_price).toLocaleString() : '$500,000'
  const scheduleUrl: string = ''
  const qrUrl: string = ''
  const ACCENT = '#0A2540'
  const DISC = `Illustrative example only, based on a ${price} purchase price. *APR and **payment estimates exclude taxes and insurance. Actual rate, payment, and closing costs vary by borrower, property, and market conditions at application; not a commitment to lend. ARM payment may adjust after the initial period. Builder promotions shown reflect publicly advertised Utah offers, for illustration only; terms are set by each builder and subject to change. This information is provided for educational and informational purposes only and should not be considered financial, legal, tax, or investment advice. Loan programs, rates, terms, and eligibility requirements are subject to change and may vary based on individual circumstances. Your actual rate, payment, and costs could be higher. Get an official Loan Estimate before choosing a loan. © 2026 Better Home & Finance Holding Company and/or its affiliates. Better Mortgage Corporation provides home loans; Better Real Estate, LLC (CA License # 02164055) provides real estate services; Better Cover, LLC sells insurance products; Better Settlement Services provides title insurance; Better Inspect, LLC provides home inspection services. Home lending products offered by Better Mortgage Corporation. NMLS #330511. 1 World Trade Center, 80th Floor, New York, NY 10007. Not available in all states. Equal Housing Lender. www.nmlsconsumeraccess.org`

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
      ${page.tca_screenshot
        ? `<div class="tca-img-wrap"><img src="${page.tca_screenshot}" alt="Total Cost Analysis" /></div>`
        : `<div class="tca-tbl-wrap"><table class="ct"><thead><tr><th></th><th>Market Rate</th><th>Seller Advantage<br>30 YR Fixed FHA</th><th>Seller Advantage<br>5 YR FHA ARM</th></tr></thead><tbody><tr><td>Purchase Price</td><td>$500,000</td><td>$515,000</td><td>$515,000</td></tr><tr><td>Down Payment</td><td>$17,500</td><td>$18,025</td><td>$18,025</td></tr><tr><td>Loan Amount</td><td>$490,943</td><td>$505,672</td><td>$505,672</td></tr><tr class="r-rate"><td>Interest Rate</td><td>6.375%</td><td>5.490%</td><td>4.750%</td></tr><tr><td>APR</td><td>*7.141%</td><td>*6.244%</td><td>*5.495%</td></tr><tr><td>Term (mos)</td><td>360</td><td>360</td><td>360</td></tr><tr class="r-pay"><td>Payment</td><td>**$3,574.52</td><td>**$3,394.78</td><td>**$3,164.42</td></tr><tr><td>Cash to Close</td><td>$25,590.75</td><td>$26,115.06</td><td>$26,115.06</td></tr><tr class="r-save"><td>Monthly Savings</td><td>$0.00</td><td>$179.74</td><td>$410.10</td></tr><tr><td>Savings (120 mos)</td><td>$0</td><td>$35,015</td><td>$71,964</td></tr><tr><td>Freedom Pt 1</td><td>30.00 yrs</td><td>30.00 yrs</td><td>30.00 yrs</td></tr></tbody></table></div>`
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

// ─── Create / Edit Modal ──────────────────────────────────────────────────────
export function CreateModal({ editing, prefill, onClose, onSaved }: { editing: OHPage | null; prefill?: Partial<OHPage>; onClose: () => void; onSaved: () => void }) {
  const { supabase, profile } = useApp()
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')
  const [photoUploading, setPhotoUploading] = useState(false)
  const [photoUrlSlot, setPhotoUrlSlot] = useState<number | null>(null)
  const [photoUrlInput, setPhotoUrlInput] = useState('')
  const [tcaUploading, setTcaUploading] = useState(false)
  const photoRef = useRef<HTMLInputElement>(null)
  const tcaRef = useRef<HTMLInputElement>(null)
  const [marketingPartners, setMarketingPartners] = useState<MarketingPartner[]>([])
  const [importUrl, setImportUrl] = useState('')
  const [importLoading, setImportLoading] = useState(false)
  const [importError, setImportError] = useState('')
  const [showImport, setShowImport] = useState(false)
  const [showScenarioBuilder, setShowScenarioBuilder] = useState(false)

  useEffect(() => {
    if (!profile?.email) return
    supabase.from('marketing_partners').select('*').eq('owner_email', profile.email).order('name')
      .then(({ data }) => {
        const partners = data ?? []
        setMarketingPartners(partners)
        setForm(f => {
          if (f.partner_name && !f.partner_logo) {
            const match = partners.find(p => p.name === f.partner_name)
            if (match?.logo_url) {
              if ((init as OHPage).id) {
                supabase.from('open_house_pages')
                  .update({ partner_logo: match.logo_url })
                  .eq('id', (init as OHPage).id)
                  .then(() => {})
              }
              return { ...f, partner_logo: match.logo_url }
            }
          }
          return f
        })
      })
  }, [profile?.email])

  const init = editing ?? prefill ?? {} as Partial<OHPage>
  const [form, setForm] = useState({
    address: init.address ?? '',
    city: init.city ?? '',
    state: init.state ?? 'UT',
    zip: init.zip ?? '',
    beds: String(init.beds ?? ''),
    baths: String(init.baths ?? ''),
    sqft: String(init.sqft ?? ''),
    lot_size: init.lot_size ?? '',
    year_built: String(init.year_built ?? ''),
    description: init.description ?? '',
    photos: init.photos ?? [] as string[],
    list_price: init.list_price ? String(init.list_price) : '',
    tca_url: (init as OHPage).tca_url ?? '',
    tca_screenshot: (init as OHPage).tca_screenshot ?? '',
    loom_url: (init as OHPage).loom_url ?? '',
    advisor_name: init.advisor_name || profile?.full_name || '',
    advisor_title: init.advisor_title || profile?.title || '',
    advisor_email: init.advisor_email || profile?.email || '',
    advisor_phone: init.advisor_phone || profile?.phone || '',
    advisor_nmls: init.advisor_nmls || profile?.nmls || '',
    advisor_photo: init.advisor_photo || profile?.headshot_url || '',
    partner_name: (init as OHPage).partner_name ?? '',
    partner_title: (init as OHPage).partner_title ?? '',
    partner_email: (init as OHPage).partner_email ?? '',
    partner_phone: (init as OHPage).partner_phone ?? '',
    partner_nmls: (init as OHPage).partner_nmls ?? '',
    partner_photo: (init as OHPage).partner_photo ?? '',
    partner_logo: (init as OHPage).partner_logo ?? '',
    partner_id: (init as OHPage & { partner_id?: string }).partner_id ?? '',
    seller_contribution: (init as OHPage).seller_contribution ?? 0,
    seller_contribution_pct: (init as OHPage).seller_contribution_pct ?? 0,
    rate_scenarios: (init as OHPage).rate_scenarios ?? null,
    seller_advantage_pdf_url: (init as OHPage).seller_advantage_pdf_url ?? '',
  })
  const [showPartner, setShowPartner] = useState(!!(init as OHPage).partner_name)
  const [partnerSearch, setPartnerSearch] = useState('')
  const [showPartnerDropdown, setShowPartnerDropdown] = useState(false)

  // Sync profile fields when profile loads asynchronously (useState only runs once on mount)
  useEffect(() => {
    if (!profile) return
    setForm(f => ({
      ...f,
      advisor_name: f.advisor_name || profile.full_name || '',
      advisor_title: f.advisor_title || profile.title || '',
      advisor_email: f.advisor_email || profile.email || '',
      advisor_phone: f.advisor_phone || profile.phone || '',
      advisor_nmls: f.advisor_nmls || profile.nmls || '',
      advisor_photo: f.advisor_photo || profile.headshot_url || '',
    }))
  }, [profile?.id])

  function set(k: string, v: unknown) { setForm(f => ({ ...f, [k]: v })) }

  async function runImport() {
    if (!importUrl.trim()) return
    setImportLoading(true)
    setImportError('')
    try {
      const res = await fetch('/api/listing-import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: importUrl.trim() }),
      })
      const data = await res.json()
      if (!res.ok && !data.partial) { setImportError(data.error ?? 'Import failed'); return }
      setForm(f => ({
        ...f,
        ...(data.address    ? { address:    data.address }                     : {}),
        ...(data.city       ? { city:       data.city }                        : {}),
        ...(data.state      ? { state:      data.state }                       : {}),
        ...(data.zip        ? { zip:        data.zip }                         : {}),
        ...(data.list_price != null ? { list_price: String(data.list_price) }  : {}),
        ...(data.beds       != null ? { beds:       String(data.beds) }        : {}),
        ...(data.baths      != null ? { baths:      String(data.baths) }       : {}),
        ...(data.sqft       != null ? { sqft:       String(data.sqft) }        : {}),
        ...(data.lot_size   ? { lot_size:   data.lot_size }                    : {}),
        ...(data.year_built != null ? { year_built: String(data.year_built) }  : {}),
        ...(data.description ? { description: data.description.slice(0, 900) } : {}),
        ...(data.photos?.length > 0 ? { photos: [...new Set(data.photos as string[])] } : {}),
      }))
      const anyFilled = !!(data.address || data.city || data.list_price || data.beds || data.description || data.photos?.length)
      if (data.partial && data.hint) {
        setImportError(data.hint)
      } else if (!anyFilled) {
        setImportError('Could not extract listing details — the page may be blocked or require login. Try pasting the URL again or fill in manually.')
      } else {
        setShowImport(false)
        setImportUrl('')
      }
    } catch (e) {
      setImportError(e instanceof Error ? e.message : 'Network error')
    } finally {
      setImportLoading(false)
    }
  }

  function applyPartner(p: MarketingPartner) {
    setForm(f => ({
      ...f,
      partner_name: p.name,
      partner_title: p.title || 'Listing Agent',
      partner_email: p.email || '',
      partner_phone: p.phone || '',
      partner_nmls: '',
      partner_photo: p.headshot_url || '',
      partner_logo: p.logo_url || '',
    }))
    setPartnerSearch(p.name)
    setShowPartnerDropdown(false)
  }

  const filteredPartners = partnerSearch.length > 0
    ? marketingPartners.filter(p => p.name.toLowerCase().includes(partnerSearch.toLowerCase())).slice(0, 6)
    : marketingPartners.slice(0, 6)

  const slotUploadIndex = useRef<number>(-1)

  async function resizeImage(file: File, maxPx = 1800, quality = 0.82): Promise<Blob> {
    return new Promise(resolve => {
      const img = new Image()
      const url = URL.createObjectURL(file)
      img.onload = () => {
        URL.revokeObjectURL(url)
        const scale = Math.min(1, maxPx / Math.max(img.width, img.height))
        const w = Math.round(img.width * scale)
        const h = Math.round(img.height * scale)
        const canvas = document.createElement('canvas')
        canvas.width = w; canvas.height = h
        canvas.getContext('2d')!.drawImage(img, 0, 0, w, h)
        canvas.toBlob(b => resolve(b ?? file), 'image/jpeg', quality)
      }
      img.src = url
    })
  }

  async function uploadPhotos(files: File[]) {
    setPhotoUploading(true)
    const urls: string[] = []
    for (const file of files) {
      const resized = await resizeImage(file)
      const path = `open-house/${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`
      const { error } = await supabase.storage.from('splice-clips').upload(path, resized, { upsert: true, contentType: 'image/jpeg' })
      if (!error) {
        const { data } = supabase.storage.from('splice-clips').getPublicUrl(path)
        urls.push(data.publicUrl)
      }
    }
    const slot = slotUploadIndex.current
    if (slot >= 0 && urls.length > 0) {
      setForm(f => {
        const p = [...(f.photos as string[])]
        while (p.length <= slot) p.push('')
        p[slot] = urls[0]
        return { ...f, photos: p }
      })
    } else {
      set('photos', [...(form.photos as string[]), ...urls])
    }
    slotUploadIndex.current = -1
    setPhotoUploading(false)
  }

  async function uploadTcaScreenshot(file: File) {
    setTcaUploading(true)
    const resized = await resizeImage(file, 2400, 0.9)
    const path = `open-house/tca-${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`
    const { error } = await supabase.storage.from('splice-clips').upload(path, resized, { upsert: true, contentType: 'image/jpeg' })
    if (!error) {
      const { data } = supabase.storage.from('splice-clips').getPublicUrl(path)
      const publicUrl = data.publicUrl
      set('tca_screenshot', publicUrl)
      // Auto-extract rate data from the TCA screenshot
      try {
        console.log('[TCA] Extracting rates from', publicUrl)
        const res = await fetch('/api/extract-tca', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ screenshot_url: publicUrl })
        })
        const extracted = await res.json()
        console.log('[TCA] Extraction result:', extracted)
        if (res.ok && extracted.scenarios?.length) {
          set('rate_scenarios', extracted.scenarios)
          set('seller_contribution', extracted.seller_contribution ?? 0)
          set('seller_contribution_pct', extracted.seller_contribution_pct ?? 0)
          // Also save directly to Supabase in case user already saved or form state doesn't persist
          if (editing?.id) {
            const { error: sbErr } = await supabase.from('open_house_pages').update({
              rate_scenarios: extracted.scenarios,
              seller_contribution: extracted.seller_contribution ?? 0,
              seller_contribution_pct: extracted.seller_contribution_pct ?? 0,
            }).eq('id', editing.id)
            if (sbErr) console.error('[TCA] Supabase save error:', sbErr)
            else console.log('[TCA] Saved rate data directly to Supabase for id:', editing.id)
          } else {
            console.warn('[TCA] No editing.id — data set in form state only, will save on form submit')
          }
        } else {
          console.warn('[TCA] No scenarios extracted or error:', extracted)
        }
      } catch (e) { console.error('[TCA] Extraction failed:', e) }
    }
    setTcaUploading(false)
  }

  function triggerSlotUpload(i: number) {
    slotUploadIndex.current = i
    photoRef.current?.click()
  }

  async function save() {
    if (!form.address) {
      setMsg('Address is required.')
      return
    }
    setSaving(true)
    setMsg('')
    const payload = {
      address: form.address,
      city: form.city,
      state: form.state,
      zip: form.zip,
      beds: form.beds ? Number(form.beds) : null,
      baths: form.baths ? Number(form.baths) : null,
      sqft: form.sqft ? Number(form.sqft) : null,
      lot_size: form.lot_size,
      year_built: form.year_built ? Number(form.year_built) : null,
      description: form.description,
      photos: form.photos,
      list_price: Number(String(form.list_price).replace(/,/g, '')) || 0,
      tca_url: form.tca_url || null,
      tca_screenshot: form.tca_screenshot || null,
      loom_url: form.loom_url || null,
      advisor_name: form.advisor_name,
      advisor_title: form.advisor_title,
      advisor_email: form.advisor_email,
      advisor_phone: form.advisor_phone,
      advisor_nmls: form.advisor_nmls,
      advisor_photo: form.advisor_photo,
      partner_name: showPartner ? form.partner_name : '',
      partner_title: showPartner ? form.partner_title : '',
      partner_email: showPartner ? form.partner_email : '',
      partner_phone: showPartner ? form.partner_phone : '',
      partner_nmls: showPartner ? form.partner_nmls : '',
      partner_photo: showPartner ? form.partner_photo : '',
      partner_logo: showPartner ? form.partner_logo : '',
      partner_id: form.partner_id || null,
      seller_contribution: form.seller_contribution || null,
      seller_contribution_pct: form.seller_contribution_pct || null,
      rate_scenarios: form.rate_scenarios || null,
      seller_advantage_pdf_url: form.seller_advantage_pdf_url || null,
      page_type: 'listing',
      bntouch_user_id: (profile as any)?.bntouch_user_id ?? null,
      updated_at: new Date().toISOString(),
    }

    async function attempt(p: Record<string, unknown>) {
      if (editing) {
        const res = await supabase.from('open_house_pages').update(p).eq('id', editing.id).select('id')
        return res
      } else {
        const slug = slugify(form.address + ' ' + form.city)
        return supabase.from('open_house_pages').insert({ ...p, slug, status: 'active', created_by: profile!.id })
      }
    }
    let res = await attempt(payload as Record<string, unknown>)
    // If any new optional columns don't exist yet in the DB, strip them and retry
    if (res.error?.code === '42703') {
      const { tca_url: _a, tca_screenshot: _b, seller_contribution: _c, seller_contribution_pct: _d, rate_scenarios: _e, ...corePayload } = payload
      res = await attempt(corePayload as Record<string, unknown>)
    }
    if (res.error) { setMsg(`Save failed: ${res.error.message} (${res.error.code})`); setSaving(false); return }
    // UPDATE matched 0 rows — likely an RLS mismatch. This shouldn't happen but is a safety net.
    if (editing && res.data && res.data.length === 0) {
      setMsg('Save failed: no row updated. Check that you own this listing.')
      setSaving(false)
      return
    }
    setSaving(false)
    onSaved()
  }

  return (
    <>
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: C.bg, borderRadius: 16, width: '100%', maxWidth: 680, maxHeight: '92vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 24px', background: C.navy, flexShrink: 0 }}>
          <div style={{ color: '#fff', fontWeight: 800, fontSize: 17 }}>{editing ? 'Edit Listing Presentation' : 'New Listing Presentation'}</div>
          <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.12)', border: 'none', borderRadius: 8, padding: '6px 12px', color: '#fff', cursor: 'pointer', fontSize: 14 }}>✕</button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 24 }}>

          {/* Property Info */}
          <section>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <SectionHead title="Property" />
              <button type="button" onClick={() => { setShowImport(v => !v); setImportError('') }}
                style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: 8, padding: '6px 12px', fontSize: 12, fontWeight: 700, color: '#1D4ED8', cursor: 'pointer' }}>
                ✨ Import from listing link
              </button>
            </div>
            {showImport && (
              <div style={{ marginBottom: 16, padding: 16, background: '#F8FAFC', border: '1px solid #E4E8EC', borderRadius: 10 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#374151', marginBottom: 4 }}>Paste a Zillow, Realtor.com, or MLS listing URL</div>
                <div style={{ fontSize: 11, color: '#6B7280', marginBottom: 8 }}>Realtor.com recommended for best results</div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input type="url" placeholder="https://www.zillow.com/homedetails/..."
                    value={importUrl} onChange={e => setImportUrl(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && runImport()}
                    style={{ flex: 1, padding: '8px 12px', border: '1.5px solid #E4E8EC', borderRadius: 8, fontSize: 13, outline: 'none', fontFamily: 'inherit' }} />
                  <button type="button" onClick={runImport} disabled={importLoading || !importUrl.trim()}
                    style={{ padding: '8px 16px', background: importLoading ? '#93C5D7' : '#0A2540', color: '#fff', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: importLoading ? 'default' : 'pointer', whiteSpace: 'nowrap' }}>
                    {importLoading ? 'Scanning…' : 'Fill it in →'}
                  </button>
                </div>
                {importError && <div style={{ marginTop: 8, fontSize: 12, borderRadius: 6, padding: '7px 10px',
  color: importError.startsWith('⚠') ? '#92400E' : '#B0504A',
  background: importError.startsWith('⚠') ? '#FFFBEB' : '#FBF1F0',
  border: `1px solid ${importError.startsWith('⚠') ? '#FCD34D' : '#EAD6D1'}`,
}}>{importError}</div>}
                <div style={{ marginTop: 7, fontSize: 10.5, color: '#9CA3AF' }}>AI scans the page and fills address, price, beds, baths, sqft, description, and photos. Review before saving.</div>
              </div>
            )}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <Field label="Street Address *" name="address" placeholder="123 Main St" value={form.address} onChange={set} />
              <Field label="City" name="city" placeholder="Salt Lake City" half value={form.city} onChange={set} />
              <Field label="State" name="state" placeholder="UT" half value={form.state} onChange={set} />
              <Field label="Zip" name="zip" placeholder="84101" half value={form.zip} onChange={set} />
              <div style={{ flex: '0 0 calc(50% - 6px)', minWidth: 0 }}>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: C.dim, marginBottom: 5, letterSpacing: '0.04em', textTransform: 'uppercase' }}>List Price</label>
                <div style={{ display: 'flex', alignItems: 'center', border: `1px solid ${C.border}`, borderRadius: 8, background: C.white, overflow: 'hidden' }}>
                  <span style={{ padding: '9px 10px 9px 12px', fontSize: 14, color: C.muted, fontWeight: 600, userSelect: 'none' }}>$</span>
                  <input type="text" inputMode="decimal" placeholder="750,000" value={String(form.list_price ?? '')}
                    onChange={e => set('list_price', e.target.value)}
                    style={{ flex: 1, padding: '9px 12px 9px 0', border: 'none', outline: 'none', fontSize: 14, color: C.text, background: 'transparent' }} />
                </div>
              </div>
              <Field label="Beds" name="beds" type="number" placeholder="4" half value={String(form.beds ?? '')} onChange={set} />
              <Field label="Baths" name="baths" type="number" placeholder="2.5" half value={String(form.baths ?? '')} onChange={set} />
              <Field label="Sq Ft" name="sqft" type="number" placeholder="2400" half value={String(form.sqft ?? '')} onChange={set} />
              <Field label="Lot Size" name="lot_size" placeholder="0.25 acres" half value={form.lot_size} onChange={set} />
              <Field label="Year Built" name="year_built" type="number" placeholder="2005" half value={String(form.year_built ?? '')} onChange={set} />
            </div>
            <div style={{ marginTop: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 5 }}>
                <label style={{ fontSize: 11.5, fontWeight: 700, color: C.dim, letterSpacing: '0.04em', textTransform: 'uppercase' }}>Description</label>
                <span style={{ fontSize: 11, color: form.description.length > 900 ? C.red : C.muted }}>{form.description.length} / 900</span>
              </div>
              <textarea
                placeholder="Describe the property…"
                value={form.description}
                onChange={e => set('description', e.target.value.slice(0, 900))}
                rows={3}
                style={{ width: '100%', padding: '9px 12px', border: `1px solid ${form.description.length >= 900 ? C.red : C.border}`, borderRadius: 8, fontSize: 14, color: C.text, outline: 'none', background: C.white, resize: 'vertical' }}
              />
            </div>
          </section>

          {/* Photos */}
          <section>
            <SectionHead title="Photos" sub="Photo 1 is the hero. Photos 2–4 appear in the right column of the flyer." />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
              {[0, 1, 2, 3].map(i => {
                const photos = form.photos as string[]
                const url = photos[i] ?? ''
                const labels = [
                  'Photo 1 — Hero (full-width flyer banner)',
                  'Photo 2 — Flyer right column, top',
                  'Photo 3 — Flyer right column, middle',
                  'Photo 4 — Flyer right column, bottom',
                ]
                return (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div
                      style={{ width: 80, height: 56, borderRadius: 8, overflow: 'hidden', flexShrink: 0, border: `2px solid ${i === 0 ? C.accent : C.border}`, background: C.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      onDragOver={e => { e.preventDefault(); (e.currentTarget as HTMLDivElement).style.border = `2px solid ${C.accent}` }}
                      onDragLeave={e => { (e.currentTarget as HTMLDivElement).style.border = `2px solid ${i === 0 ? C.accent : C.border}` }}
                      onDrop={e => {
                        e.preventDefault();
                        (e.currentTarget as HTMLDivElement).style.border = `2px solid ${i === 0 ? C.accent : C.border}`
                        const srcIdx = Number(e.dataTransfer.getData('photoIndex'))
                        if (isNaN(srcIdx)) return
                        const p = [...(form.photos as string[])]
                        const dragged = p[srcIdx]
                        const prev = p[i] ?? ''
                        p[i] = dragged
                        if (prev) p[srcIdx] = prev; else p.splice(srcIdx, 1)
                        set('photos', p)
                      }}
                    >
                      {url ? <img src={url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" /> : <span style={{ fontSize: 20, opacity: 0.3 }}>🏠</span>}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 11, fontWeight: 600, color: i === 0 ? C.navy : C.muted, marginBottom: 4 }}>{labels[i]}</div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button onClick={() => triggerSlotUpload(i)} disabled={photoUploading}
                          style={{ padding: '5px 12px', border: `1px solid ${C.border}`, borderRadius: 6, background: C.white, color: C.dim, fontSize: 12, cursor: 'pointer', fontWeight: 500 }}>
                          {photoUploading ? '…' : url ? 'Replace' : 'Upload'}
                        </button>
                        <button onClick={() => { setPhotoUrlSlot(i); setPhotoUrlInput(url) }}
                          style={{ padding: '5px 12px', border: `1px solid ${C.border}`, borderRadius: 6, background: C.white, color: C.dim, fontSize: 12, cursor: 'pointer', fontWeight: 500 }}>
                          URL
                        </button>
                        {url && <button onClick={() => { const p = [...(form.photos as string[])]; p[i] = ''; set('photos', p) }} style={{ padding: '5px 10px', border: 'none', borderRadius: 6, background: '#FEF2F2', color: '#DC2626', fontSize: 12, cursor: 'pointer' }}>Remove</button>}
                      </div>
                      {photoUrlSlot === i && (
                        <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                          <input
                            value={photoUrlInput}
                            onChange={e => setPhotoUrlInput(e.target.value)}
                            onKeyDown={e => {
                              if (e.key === 'Enter' && photoUrlInput.trim()) {
                                const p = [...(form.photos as string[])]
                                p[i] = photoUrlInput.trim()
                                set('photos', p)
                                setPhotoUrlSlot(null)
                                setPhotoUrlInput('')
                              }
                            }}
                            placeholder="Paste image URL…"
                            style={{ flex: 1, padding: '5px 10px', border: `1px solid ${C.border}`, borderRadius: 6, fontSize: 12 }}
                            autoFocus
                          />
                          <button onClick={() => {
                            if (!photoUrlInput.trim()) return
                            const p = [...(form.photos as string[])]
                            p[i] = photoUrlInput.trim()
                            set('photos', p)
                            setPhotoUrlSlot(null)
                            setPhotoUrlInput('')
                          }} style={{ padding: '5px 12px', background: C.navy, color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, cursor: 'pointer', fontWeight: 600 }}>
                            Set
                          </button>
                          <button onClick={() => { setPhotoUrlSlot(null); setPhotoUrlInput('') }}
                            style={{ padding: '5px 10px', border: `1px solid ${C.border}`, borderRadius: 6, background: C.white, color: C.muted, fontSize: 12, cursor: 'pointer' }}>
                            ✕
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
            <div style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>Additional Gallery Photos</div>
            <div style={{ fontSize: 11, color: C.muted, marginBottom: 8 }}>Drag any photo into a slot above to set it as hero or flyer photo.</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {(form.photos as string[]).slice(4).map((url, i) => (
                <div key={i + 4} style={{ position: 'relative', cursor: 'grab' }}
                  draggable
                  onDragStart={e => e.dataTransfer.setData('photoIndex', String(i + 4))}
                >
                  <img src={url} style={{ width: 72, height: 52, objectFit: 'cover', borderRadius: 7, border: `1px solid ${C.border}` }} alt="" />
                  <button onClick={() => { const p = [...(form.photos as string[])]; p.splice(4 + i, 1); set('photos', p) }}
                    style={{ position: 'absolute', top: -5, right: -5, width: 16, height: 16, background: C.red, border: 'none', borderRadius: '50%', color: '#fff', fontSize: 9, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
                </div>
              ))}
              <button onClick={() => { slotUploadIndex.current = -1; photoRef.current?.click() }} disabled={photoUploading}
                style={{ width: 72, height: 52, border: `2px dashed ${C.border}`, borderRadius: 7, background: C.white, color: C.muted, fontSize: 11, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 1 }}>
                {photoUploading ? '…' : <><span style={{ fontSize: 16 }}>+</span><span>Photo</span></>}
              </button>
            </div>
            <input ref={photoRef} type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={e => e.target.files && uploadPhotos(Array.from(e.target.files))} />
          </section>

          {/* Financing Scenarios */}
          <section>
            <SectionHead title="Financing Scenarios" sub="Build rate scenarios with live PITI math — they appear on the buyer-facing listing page." />

            {/* Existing scenarios list with edit/delete */}
            {(form.rate_scenarios ?? []).length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 10 }}>
                {(form.rate_scenarios as any[]).map((s: any, i: number) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', background: C.bg, borderRadius: 8, border: `1px solid ${C.border}` }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: C.navy }}>{s.label || `Scenario ${i + 1}`}</div>
                      <div style={{ fontSize: 11, color: C.muted }}>
                        {s.market_rate?.toFixed(3)}% note · {s.buydown_rate !== s.market_rate ? `${s.buydown_rate?.toFixed(3)}% yr1 · ` : ''}
                        {s.loan_type} {s.down_pct}% down
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => { setShowScenarioBuilder(true) }}
                      style={{ padding: '5px 12px', border: `1px solid ${C.border}`, borderRadius: 6, background: C.white, color: C.dim, fontSize: 12, cursor: 'pointer', fontWeight: 600 }}>
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const updated = [...(form.rate_scenarios as any[])]
                        updated.splice(i, 1)
                        set('rate_scenarios', updated)
                      }}
                      style={{ padding: '5px 10px', border: 'none', borderRadius: 6, background: '#FEF2F2', color: '#DC2626', fontSize: 12, cursor: 'pointer', fontWeight: 600 }}>
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: C.dim, marginBottom: 5, letterSpacing: '0.04em', textTransform: 'uppercase' }}>TCA URL</label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    value={form.tca_url}
                    onChange={e => set('tca_url', e.target.value)}
                    placeholder="https://report.mortgagecoach.com/v2/classic/#…"
                    style={{ flex: 1, minWidth: 220, padding: '8px 10px', border: `1px solid ${C.border}`, borderRadius: 6, fontSize: 13, fontFamily: 'inherit', color: C.dim, outline: 'none' }}
                  />
                  {form.tca_url && (
                    <TcaImportBtn
                      tcaUrl={form.tca_url}
                      listPrice={Number(form.list_price) || 0}
                      onImport={(scenarios) => set('rate_scenarios', scenarios)}
                    />
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowScenarioBuilder(true)}
                style={{ alignSelf: 'flex-start', padding: '8px 16px', background: C.navy, border: 'none', borderRadius: 8, color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
              >
                {(form.rate_scenarios ?? []).length ? '+ Add / Edit Scenarios' : '+ Build Scenarios Manually'}
              </button>
            </div>
          </section>

          {/* TCA Link + Screenshot */}
          <section>
            <SectionHead title="Video Walkthrough" sub="Paste a Loom share URL to embed a video on the online page." />
            <Field label="Loom Video URL" name="loom_url" placeholder="https://www.loom.com/share/…" value={form.loom_url} onChange={set} />
          </section>

          <section>
            <SectionHead title="Seller Advantage PDF" sub="Custom PDF shown on the Seller Advantage tab. Leave blank to use the default." />
            <Field label="Seller Advantage PDF URL" name="seller_advantage_pdf_url" placeholder="https://…supabase.co/storage/…/SellerAdvantage.pdf" value={form.seller_advantage_pdf_url ?? ''} onChange={set} />
          </section>

          <section>
            <SectionHead title="MortgageCoach TCA" sub="Screenshot appears on the printed flyer." />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* TCA Screenshot for Flyer */}
              <div>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: C.dim, marginBottom: 5, letterSpacing: '0.04em', textTransform: 'uppercase' }}>TCA Screenshot (for flyer)</label>
                <div style={{ fontSize: 11, color: C.muted, marginBottom: 10 }}>Take a screenshot of your MortgageCoach report and upload it here — it prints on the left side of the flyer.</div>
                {form.tca_screenshot ? (
                  <div style={{ position: 'relative', display: 'inline-block' }}>
                    <img src={form.tca_screenshot} alt="TCA Screenshot" style={{ width: '100%', maxHeight: 200, objectFit: 'contain', objectPosition: 'top left', borderRadius: 8, border: `1px solid ${C.border}`, display: 'block' }} />
                    <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                      <button onClick={() => tcaRef.current?.click()} disabled={tcaUploading}
                        style={{ padding: '6px 14px', border: `1px solid ${C.border}`, borderRadius: 6, background: C.white, color: C.dim, fontSize: 12, cursor: 'pointer', fontWeight: 500 }}>
                        {tcaUploading ? 'Uploading…' : 'Replace'}
                      </button>
                      <button onClick={() => set('tca_screenshot', '')}
                        style={{ padding: '6px 12px', border: 'none', borderRadius: 6, background: '#FEF2F2', color: C.red, fontSize: 12, cursor: 'pointer' }}>
                        Remove
                      </button>
                    </div>
                  </div>
                ) : (
                  <button onClick={() => tcaRef.current?.click()} disabled={tcaUploading}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 6, width: '100%', height: 100, border: `2px dashed ${C.border}`, borderRadius: 10, background: C.white, color: C.muted, cursor: 'pointer', fontSize: 13 }}>
                    {tcaUploading ? <span>Uploading…</span> : <><span style={{ fontSize: 28 }}>📊</span><span>Upload TCA Screenshot</span></>}
                  </button>
                )}
                <input ref={tcaRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => { if (e.target.files?.[0]) uploadTcaScreenshot(e.target.files[0]) }} />
              </div>
            </div>
          </section>

          {/* Advisor */}
          <section>
            <SectionHead title="Your Contact Info" sub="Auto-filled from your profile — edit here to override for this listing" />
            <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', marginBottom: 14 }}>
              <div style={{ flexShrink: 0 }}>
                {form.advisor_photo ? (
                  <img src={form.advisor_photo} alt="Headshot" style={{ width: 72, height: 72, borderRadius: '50%', objectFit: 'cover', border: `3px solid ${C.accent}` }} />
                ) : (
                  <div style={{ width: 72, height: 72, borderRadius: '50%', background: 'rgba(91,203,245,0.15)', border: `2px dashed ${C.accent}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, color: C.accent }}>
                    {form.advisor_name?.[0] ?? '?'}
                  </div>
                )}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 16, fontWeight: 800, color: C.navy }}>{form.advisor_name || 'Your Name'}</div>
                <div style={{ fontSize: 13, color: C.dim }}>{form.advisor_title || 'Your Title'}</div>
                <div style={{ fontSize: 12, color: C.muted }}>{form.advisor_email}</div>
                {form.advisor_nmls && <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>NMLS# {form.advisor_nmls}</div>}
                <div style={{ fontSize: 11, color: C.accent, marginTop: 4, fontWeight: 600 }}>✓ Auto-filled from your profile</div>
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <Field label="Name" name="advisor_name" placeholder="Your Name" half value={form.advisor_name} onChange={set} />
              <Field label="Title" name="advisor_title" placeholder="Mortgage Advisor" half value={form.advisor_title} onChange={set} />
              <Field label="Email" name="advisor_email" placeholder="you@neohomeloans.com" half value={form.advisor_email} onChange={set} />
              <Field label="Phone" name="advisor_phone" placeholder="(801) 555-0100" half value={form.advisor_phone} onChange={set} />
              <Field label="NMLS#" name="advisor_nmls" placeholder="123456" half value={form.advisor_nmls} onChange={set} />
              <Field label="Headshot URL" name="advisor_photo" placeholder="https://…" half value={form.advisor_photo} onChange={set} />
            </div>
          </section>

          {/* Partner / Realtor */}
          <section>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: showPartner ? 14 : 0, paddingBottom: showPartner ? 8 : 0, borderBottom: showPartner ? `1px solid ${C.border}` : 'none' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14, color: C.navy }}>Listing Agent / Partner</div>
                <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>Optionally add a realtor or co-advisor to the contact page</div>
              </div>
              <button onClick={() => { setShowPartner(v => !v); if (showPartner) setPartnerSearch('') }}
                style={{ padding: '7px 14px', borderRadius: 8, border: `1px solid ${C.border}`, background: showPartner ? C.red : C.navy, color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer', flexShrink: 0 }}>
                {showPartner ? 'Remove Partner' : '+ Add Partner'}
              </button>
            </div>
            {showPartner && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {/* Partner portal link preview (derived from name via marketingPartners) */}
                {form.partner_name && marketingPartners.some(p => p.name === form.partner_name) && (() => {
                  const matched = marketingPartners.find(p => p.name === form.partner_name)
                  if (!matched) return null
                  const slug = matched.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
                  return (
                    <div style={{ fontSize: 11, color: C.muted, background: '#F4F6F8', borderRadius: 8, padding: '8px 12px' }}>
                      Partner portal: <a href={`/partner/${slug}`} target="_blank" rel="noopener noreferrer" style={{ color: C.accent, fontWeight: 600 }}>View →</a>
                    </div>
                  )
                })()}
                <div style={{ position: 'relative' }}>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: C.dim, marginBottom: 5, letterSpacing: '0.04em', textTransform: 'uppercase' }}>Select from your Marketing Partners</label>
                  <input
                    placeholder={marketingPartners.length === 0 ? 'No partners saved yet' : 'Search partners…'}
                    value={partnerSearch}
                    onChange={e => { setPartnerSearch(e.target.value); setShowPartnerDropdown(true) }}
                    onFocus={() => setShowPartnerDropdown(true)}
                    style={{ width: '100%', padding: '9px 12px', border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, color: C.text, outline: 'none', background: C.white }}
                  />
                  {showPartnerDropdown && filteredPartners.length > 0 && (
                    <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: C.white, border: `1px solid ${C.border}`, borderRadius: 8, zIndex: 200, boxShadow: '0 4px 20px rgba(0,0,0,0.12)', overflow: 'hidden', marginTop: 4 }}>
                      {filteredPartners.map(p => (
                        <button key={p.id} onMouseDown={() => applyPartner(p)}
                          style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left' }}>
                          {p.headshot_url ? (
                            <img src={p.headshot_url} style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} alt="" />
                          ) : (
                            <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(91,203,245,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, color: C.accent, fontWeight: 700, flexShrink: 0 }}>
                              {p.name[0]}
                            </div>
                          )}
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 700, color: C.navy }}>{p.name}</div>
                            <div style={{ fontSize: 11, color: C.muted }}>{p.title}{p.company ? ` · ${p.company}` : ''}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                {form.partner_name && (
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '10px 14px', background: C.bg, borderRadius: 8 }}>
                    {form.partner_photo ? (
                      <img src={form.partner_photo} style={{ width: 48, height: 48, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} alt="" />
                    ) : (
                      <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'rgba(91,203,245,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, color: C.accent, fontWeight: 700, flexShrink: 0 }}>
                        {form.partner_name[0]}
                      </div>
                    )}
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: C.navy }}>{form.partner_name}</div>
                      <div style={{ fontSize: 12, color: C.muted }}>{form.partner_title}</div>
                    </div>
                  </div>
                )}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                  <Field label="Partner Name" name="partner_name" placeholder="Jane Smith" half value={form.partner_name} onChange={set} />
                  <Field label="Partner Title" name="partner_title" placeholder="Listing Agent" half value={form.partner_title} onChange={set} />
                  <Field label="Partner Email" name="partner_email" placeholder="jane@realty.com" half value={form.partner_email} onChange={set} />
                  <Field label="Partner Phone" name="partner_phone" placeholder="(801) 555-0200" half value={form.partner_phone} onChange={set} />
                  <Field label="Partner NMLS# (if applicable)" name="partner_nmls" placeholder="Optional" half value={form.partner_nmls} onChange={set} />
                  <Field label="Partner Headshot URL" name="partner_photo" placeholder="https://…" half value={form.partner_photo} onChange={set} />
                  <Field label="Partner Logo URL" name="partner_logo" placeholder="https://… (brokerage logo for flyer)" half value={form.partner_logo} onChange={set} />
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Footer */}
        <div style={{ padding: '14px 24px', borderTop: `1px solid ${C.border}`, background: C.white, display: 'flex', gap: 10, alignItems: 'center', flexShrink: 0 }}>
          {msg && <div style={{ flex: 1, fontSize: 13, color: C.red }}>{msg}</div>}
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 10 }}>
            <button onClick={onClose} style={{ padding: '10px 18px', borderRadius: 9, border: `1px solid ${C.border}`, background: C.white, color: C.dim, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>Cancel</button>
            <button onClick={save} disabled={saving}
              style={{ padding: '10px 22px', borderRadius: 9, border: 'none', background: C.navy, color: '#fff', fontSize: 14, fontWeight: 700, cursor: 'pointer', opacity: saving ? 0.7 : 1 }}>
              {saving ? 'Saving…' : editing ? 'Save Changes' : 'Create Page'}
            </button>
          </div>
        </div>
      </div>
    </div>

    {showScenarioBuilder && (
      <ScenarioBuilder
        listPrice={Number(form.list_price) || 0}
        existingScenarios={form.rate_scenarios ?? []}
        onSave={(scenarios) => set('rate_scenarios', scenarios)}
        onClose={() => setShowScenarioBuilder(false)}
        zip={form.zip}
        state={form.state}
      />
    )}
  </>
  )
}

// ─── TCA Import Button ───────────────────────────────────────────────────────
function TcaImportBtn({ tcaUrl, listPrice, onImport }: { tcaUrl: string; listPrice: number; onImport: (s: any[]) => void }) {
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')
  const [done, setDone] = useState(0)

  async function run() {
    if (!tcaUrl) return
    setLoading(true); setErr(''); setDone(0)
    try {
      const res = await fetch('/api/tca-import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: tcaUrl }),
      })
      const data = await res.json()
      if (!res.ok) { setErr(data.error ?? 'Import failed'); return }
      if (!data.scenarios?.length) { setErr('No scenarios found — make sure the URL is a Mortgage Coach TCA report'); return }
      const scenarios = data.scenarios.map((s: any) => ({
        ...s,
        list_price: s.list_price || listPrice || null,
      }))
      onImport(scenarios)
      setDone(scenarios.length)
    } catch (e: any) {
      setErr(e.message ?? 'Network error — check your connection and try again')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ width: '100%' }}>
      <button type="button" onClick={run} disabled={loading || !tcaUrl}
        style={{ padding: '10px 20px', background: (loading || !tcaUrl) ? '#94A3B8' : '#0E6E9E', border: 'none', borderRadius: 8, color: '#fff', fontSize: 13, fontWeight: 700, cursor: (loading || !tcaUrl) ? 'default' : 'pointer', width: '100%' }}>
        {loading ? '⏳ Scanning TCA — this takes ~15 seconds…' : '⚡ Build from TCA'}
      </button>
      {err && (
        <div style={{ marginTop: 8, padding: '10px 12px', background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 8, fontSize: 12, color: '#DC2626', fontWeight: 600 }}>
          ⚠️ {err}
        </div>
      )}
      {done > 0 && (
        <div style={{ marginTop: 8, padding: '8px 12px', background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: 8, fontSize: 12, color: '#16A34A', fontWeight: 700 }}>
          ✓ {done} scenario{done > 1 ? 's' : ''} imported — hit Save to keep them
        </div>
      )}
    </div>
  )
}

// ─── Page Card ────────────────────────────────────────────────────────────────
// ─── Create Open House from Listing Modal ────────────────────────────────────
function CreateOpenHouseModal({ listing, editing, onClose, onCreated }: { listing: OHPage; editing?: OHPage; onClose: () => void; onCreated: (slug: string) => void }) {
  const { supabase, profile } = useApp()
  const src = editing ?? listing
  const [photos, setPhotos] = useState<string[]>(src.photos ?? [])
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')
  const photoRef = useRef<HTMLInputElement>(null)
  const [form, setForm] = useState({
    list_price: src.list_price ? String(src.list_price) : '',
    beds: src.beds ? String(src.beds) : '',
    baths: src.baths ? String(src.baths) : '',
    sqft: src.sqft ? String(src.sqft) : '',
    lot_size: src.lot_size ?? '',
    year_built: src.year_built ? String(src.year_built) : '',
    description: src.description ?? '',
    loom_url: editing?.loom_url ?? '',
    callout_text: editing?.callout_text ?? '',
    tca_url: src.tca_url ?? '',
    rate_scenarios: src.rate_scenarios ?? null as any[] | null,
  })
  function set(k: string, v: any) { setForm(f => ({ ...f, [k]: v })) }

  async function resizeImage(file: File, maxPx = 1800, quality = 0.82): Promise<Blob> {
    return new Promise(resolve => {
      const img = new Image()
      const url = URL.createObjectURL(file)
      img.onload = () => {
        const scale = Math.min(1, maxPx / Math.max(img.width, img.height))
        const w = Math.round(img.width * scale), h = Math.round(img.height * scale)
        const canvas = document.createElement('canvas')
        canvas.width = w; canvas.height = h
        canvas.getContext('2d')!.drawImage(img, 0, 0, w, h)
        canvas.toBlob(b => resolve(b!), 'image/jpeg', quality)
        URL.revokeObjectURL(url)
      }
      img.src = url
    })
  }

  async function handleFiles(files: FileList) {
    setUploading(true)
    const uploaded: string[] = []
    for (const file of Array.from(files)) {
      const resized = await resizeImage(file)
      const path = `open-house/${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`
      const { error } = await supabase.storage.from('splice-clips').upload(path, resized, { upsert: true, contentType: 'image/jpeg' })
      if (!error) {
        const { data } = supabase.storage.from('splice-clips').getPublicUrl(path)
        uploaded.push(data.publicUrl)
      }
    }
    setPhotos(prev => [...prev, ...uploaded])
    setUploading(false)
  }

  async function save() {
    if (!profile) return
    setSaving(true); setMsg('')
    const payload = {
      beds: form.beds ? Number(form.beds) : null,
      baths: form.baths ? Number(form.baths) : null,
      sqft: form.sqft ? Number(form.sqft) : null,
      list_price: Number(String(form.list_price).replace(/,/g, '')) || null,
      description: form.description,
      lot_size: form.lot_size,
      year_built: form.year_built ? Number(form.year_built) : null,
      photos,
      loom_url: form.loom_url || null,
      callout_text: form.callout_text || null,
      tca_url: form.tca_url || null,
      rate_scenarios: form.rate_scenarios || null,
    }
    if (editing) {
      const { error } = await supabase.from('open_house_pages').update(payload).eq('id', editing.id)
      setSaving(false)
      if (error) { setMsg('Failed: ' + error.message); return }
      onCreated(editing.slug)
    } else {
      const slug = 'oh-' + slugify(listing.address + ' ' + listing.city) + '-' + Date.now().toString(36)
      const { error } = await supabase.from('open_house_pages').insert({
        slug, page_type: 'open_house', status: 'active', created_by: profile.id,
        address: listing.address, city: listing.city, state: listing.state, zip: listing.zip,
        advisor_name: listing.advisor_name, advisor_title: listing.advisor_title,
        advisor_email: listing.advisor_email, advisor_phone: listing.advisor_phone,
        advisor_nmls: listing.advisor_nmls, advisor_photo: listing.advisor_photo,
        partner_name: listing.partner_name, partner_title: listing.partner_title,
        partner_email: listing.partner_email, partner_phone: listing.partner_phone,
        partner_photo: listing.partner_photo, partner_nmls: listing.partner_nmls,
        partner_logo: listing.partner_logo,
        tca_screenshot: listing.tca_screenshot, ...payload,
      })
      setSaving(false)
      if (error) { setMsg('Failed: ' + error.message); return }
      onCreated(slug)
    }
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }} onClick={onClose}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(10,37,64,0.65)', backdropFilter: 'blur(4px)' }} />
      <div style={{ position: 'relative', background: '#fff', borderRadius: 20, width: '100%', maxWidth: 520, padding: 32, boxShadow: '0 24px 60px rgba(0,0,0,0.3)', maxHeight: '90vh', overflowY: 'auto' }}
        onClick={e => e.stopPropagation()}>
        <button onClick={onClose} style={{ position: 'absolute', top: 16, right: 18, background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: C.muted }}>×</button>

        <div style={{ fontSize: 11, fontWeight: 700, color: C.accent, textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 6 }}>{editing ? 'Edit Open House' : 'Create Open House'}</div>
        <div style={{ fontSize: 20, fontWeight: 800, color: C.navy, marginBottom: 4 }}>{listing.address}</div>
        <div style={{ fontSize: 13, color: C.muted, marginBottom: 24 }}>{editing ? 'Update property details, video, or callout banner.' : 'All contact and partner info will be copied from this listing. Edit property details below if needed.'}</div>

        {/* Editable property fields */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
          {[
            { label: 'List Price', key: 'list_price', placeholder: '750,000' },
            { label: 'Beds', key: 'beds', placeholder: '4' },
            { label: 'Baths', key: 'baths', placeholder: '2.5' },
            { label: 'Sq Ft', key: 'sqft', placeholder: '2400' },
            { label: 'Lot Size', key: 'lot_size', placeholder: '0.25 acres' },
            { label: 'Year Built', key: 'year_built', placeholder: '2005' },
          ].map(f => (
            <div key={f.key} style={{ flex: '1 1 calc(33% - 8px)', minWidth: 110 }}>
              <label style={{ display: 'block', fontSize: 10, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>{f.label}</label>
              <input type="text" inputMode="decimal" value={form[f.key as keyof typeof form] as string} placeholder={f.placeholder}
                onChange={e => set(f.key, e.target.value)}
                style={{ width: '100%', padding: '8px 10px', border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 13, color: C.navy, outline: 'none', boxSizing: 'border-box' }} />
            </div>
          ))}
        </div>
        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', fontSize: 10, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>Description</label>
          <textarea value={form.description} placeholder="Describe the property…" rows={3}
            onChange={e => set('description', e.target.value)}
            style={{ width: '100%', padding: '8px 10px', border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 13, color: C.navy, outline: 'none', resize: 'vertical', fontFamily: 'inherit', boxSizing: 'border-box' }} />
        </div>

        {/* Photo upload */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: C.navy, marginBottom: 10 }}>Photos <span style={{ fontWeight: 400, color: C.muted }}>(add or keep existing)</span></div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 10 }}>
            {photos.map((url, i) => (
              <div key={i} style={{ position: 'relative', borderRadius: 8, overflow: 'hidden', aspectRatio: '4/3', background: C.bg }}>
                <img src={url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                <button onClick={() => setPhotos(p => p.filter((_, j) => j !== i))}
                  style={{ position: 'absolute', top: 4, right: 4, width: 18, height: 18, background: '#EF4444', border: 'none', borderRadius: '50%', color: '#fff', fontSize: 10, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
              </div>
            ))}
            <button onClick={() => photoRef.current?.click()} disabled={uploading}
              style={{ aspectRatio: '4/3', background: C.bg, border: `2px dashed ${C.border}`, borderRadius: 8, cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: C.muted, fontSize: 12, fontWeight: 600, gap: 4 }}>
              <span style={{ fontSize: 22 }}>+</span>
              {uploading ? 'Uploading…' : 'Add Photos'}
            </button>
          </div>
          <input ref={photoRef} type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={e => e.target.files && handleFiles(e.target.files)} />
        </div>

        {/* Video + Callout */}
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', fontSize: 10, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>Loom Video URL</label>
          <input type="text" value={form.loom_url} placeholder="https://www.loom.com/share/…"
            onChange={e => set('loom_url', e.target.value)}
            style={{ width: '100%', padding: '8px 10px', border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 13, color: C.navy, outline: 'none', boxSizing: 'border-box' }} />
        </div>
        <div style={{ marginBottom: 24 }}>
          <label style={{ display: 'block', fontSize: 10, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>Rate Section Subheading</label>
          <input type="text" value={form.callout_text} placeholder="e.g. This home qualifies for a lender-paid buydown — no seller contribution required."
            onChange={e => set('callout_text', e.target.value)}
            style={{ width: '100%', padding: '8px 10px', border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 13, color: C.navy, outline: 'none', boxSizing: 'border-box' }} />
          <div style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>Appears below the headline in the financing section. Leave blank for a default.</div>
        </div>

        {/* TCA URL + Build from TCA */}
        <div style={{ marginBottom: 24, padding: '16px 18px', background: '#F0F9FF', borderRadius: 12, border: '1px solid #BAE6FD' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: C.navy, marginBottom: 10 }}>⚡ Financing Scenarios</div>
          <label style={{ display: 'block', fontSize: 10, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>TCA URL</label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
            <input type="text" value={form.tca_url} placeholder="https://report.mortgagecoach.com/v2/classic/#…"
              onChange={e => set('tca_url', e.target.value)}
              style={{ flex: 1, minWidth: 200, padding: '8px 10px', border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 12, color: C.navy, outline: 'none', boxSizing: 'border-box' as const }} />
            <TcaImportBtn
              tcaUrl={form.tca_url}
              listPrice={Number(String(form.list_price).replace(/,/g, '')) || 0}
              onImport={(scenarios) => set('rate_scenarios', scenarios)}
            />
          </div>
          {(form.rate_scenarios ?? []).length > 0 && (
            <div style={{ fontSize: 11, color: '#16A34A', fontWeight: 700 }}>
              ✓ {(form.rate_scenarios as any[]).length} scenario{(form.rate_scenarios as any[]).length > 1 ? 's' : ''} loaded — will save with this page
            </div>
          )}
        </div>

        {msg && <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 8, padding: '10px 14px', marginBottom: 16, fontSize: 13, color: '#DC2626' }}>{msg}</div>}

        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={onClose} style={{ flex: 1, padding: '12px 0', background: C.bg, border: `1px solid ${C.border}`, borderRadius: 10, fontSize: 14, fontWeight: 600, color: C.dim, cursor: 'pointer' }}>Cancel</button>
          <button onClick={save} disabled={saving || uploading}
            style={{ flex: 2, padding: '12px 0', background: C.navy, border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 800, color: '#fff', cursor: 'pointer' }}>
            {saving ? 'Saving…' : editing ? 'Save Changes →' : 'Create Open House →'}
          </button>
        </div>
      </div>
    </div>
  )
}

function RateGraphicModal({ page, onClose }: { page: OHPage; onClose: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [values, setValues] = useState({
    rate: '', apr: '', promo_payment: '', promo_date: '',
    advisor_name: page.advisor_name ?? '',
    advisor_title: page.advisor_title ?? '',
    advisor_nmls: page.advisor_nmls ?? '',
    advisor_phone: page.advisor_phone ?? '',
  })
  const [rendering, setRendering] = useState(false)

  const qrUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/listing-presentation/${page.slug}`
    : `/listing-presentation/${page.slug}`

  const render = useCallback(async () => {
    const canvas = canvasRef.current
    if (!canvas) return
    setRendering(true)
    try {
      canvas.width = 1080; canvas.height = 1080
      await renderRateGraphic(canvas, { ...values, property_image: page.photos?.[0] }, {
        bgUrl: page.photos?.[0],
        qrUrl,
        overlayOpacity: 0.55,
      })
    } finally {
      setRendering(false)
    }
  }, [values, page, qrUrl])

  useEffect(() => { render() }, [render])

  function set(k: string, v: string) { setValues(prev => ({ ...prev, [k]: v })) }

  function download() {
    const canvas = canvasRef.current
    if (!canvas) return
    const a = document.createElement('a')
    a.href = canvas.toDataURL('image/png')
    a.download = `rate-graphic-${page.slug}.png`
    a.click()
  }

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '7px 10px', border: `1px solid ${C.border}`,
    borderRadius: 8, fontSize: 13, color: C.navy, outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box',
  }
  const labelStyle: React.CSSProperties = {
    display: 'block', fontSize: 10, fontWeight: 700, color: C.muted,
    textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 3,
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: C.white, borderRadius: 16, width: '100%', maxWidth: 900, maxHeight: '92vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 0 }}>
        <div style={{ padding: '20px 24px 16px', borderBottom: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: 17, color: C.navy }}>Rate Graphic</div>
            <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{page.address} — QR links to listing page</div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: C.muted }}>✕</button>
        </div>
        <div style={{ display: 'flex', gap: 24, padding: 24, flexWrap: 'wrap' }}>
          {/* Preview */}
          <div style={{ flex: '0 0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
            <div style={{ position: 'relative', width: 360, height: 360, borderRadius: 12, overflow: 'hidden', background: '#0A2540' }}>
              <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
              {rendering && (
                <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(10,37,64,0.5)', color: '#fff', fontSize: 13 }}>
                  Rendering…
                </div>
              )}
            </div>
            <button onClick={download} style={{ padding: '10px 28px', background: C.navy, border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 700, color: '#fff', cursor: 'pointer' }}>
              Download PNG
            </button>
          </div>
          {/* Fields */}
          <div style={{ flex: 1, minWidth: 240, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label style={labelStyle}>Interest Rate</label>
                <input style={inputStyle} value={values.rate} placeholder="6.750%" onChange={e => set('rate', e.target.value)} />
              </div>
              <div>
                <label style={labelStyle}>APR</label>
                <input style={inputStyle} value={values.apr} placeholder="7.125%" onChange={e => set('apr', e.target.value)} />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label style={labelStyle}>Monthly Payment</label>
                <input style={inputStyle} value={values.promo_payment} placeholder="$2,345" onChange={e => set('promo_payment', e.target.value)} />
              </div>
              <div>
                <label style={labelStyle}>Rate Date</label>
                <input style={inputStyle} value={values.promo_date} placeholder="Jan 1, 2026" onChange={e => set('promo_date', e.target.value)} />
              </div>
            </div>
            <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 12, marginTop: 4 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10 }}>Advisor Footer</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={labelStyle}>Name</label>
                  <input style={inputStyle} value={values.advisor_name} onChange={e => set('advisor_name', e.target.value)} />
                </div>
                <div>
                  <label style={labelStyle}>Title</label>
                  <input style={inputStyle} value={values.advisor_title} onChange={e => set('advisor_title', e.target.value)} />
                </div>
                <div>
                  <label style={labelStyle}>NMLS</label>
                  <input style={inputStyle} value={values.advisor_nmls} onChange={e => set('advisor_nmls', e.target.value)} />
                </div>
                <div>
                  <label style={labelStyle}>Phone</label>
                  <input style={inputStyle} value={values.advisor_phone} onChange={e => set('advisor_phone', e.target.value)} />
                </div>
              </div>
            </div>
            <div style={{ background: 'rgba(91,203,245,0.08)', border: '1px solid rgba(91,203,245,0.3)', borderRadius: 10, padding: '10px 14px', fontSize: 12, color: C.dim }}>
              <span style={{ fontWeight: 700 }}>QR Code</span> auto-links to the gated listing page for <strong>{page.address}</strong>.
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function PageCard({ page, onEdit, onDelete }: { page: OHPage; onEdit: () => void; onDelete: () => void }) {
  const { supabase, profile } = useApp()
  const url = `/listing-presentation/${page.slug}`
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [showCreateOH, setShowCreateOH] = useState(false)
  const [editingOH, setEditingOH] = useState<OHPage | null>(null)
  const [confirmDeleteOH, setConfirmDeleteOH] = useState<OHPage | null>(null)
  const [showRateGraphic, setShowRateGraphic] = useState(false)
  const [createdSlug, setCreatedSlug] = useState<string | null>(null)
  const [linkedOH, setLinkedOH] = useState<OHPage[]>([])
  const [showSRPicker, setShowSRPicker] = useState(false)
  const [srSlots, setSrSlots] = useState<OHPage[]>([])
  const [srLoading, setSrLoading] = useState(false)
  const [srSaving, setSrSaving] = useState(false)

  async function openSRPicker() {
    setShowSRPicker(true)
    if (srSlots.length > 0) return
    setSrLoading(true)
    const { data } = await supabase.from('open_house_pages').select('*')
      .eq('created_by', profile!.id).eq('page_type', 'sign_rider').order('slug')
    setSrSlots((data ?? []) as OHPage[])
    setSrLoading(false)
  }

  async function pushToSignRider(slot: OHPage) {
    setSrSaving(true)
    // Find linked open house for this listing by address
    const { data: ohRows } = await supabase.from('open_house_pages').select('*')
      .eq('address', page.address).eq('page_type', 'open_house').eq('status', 'active').limit(1)
    const src: OHPage = ohRows && ohRows.length > 0 ? ohRows[0] as OHPage : page
    await supabase.from('open_house_pages').update({
      address:        src.address,
      city:           src.city,
      state:          src.state,
      zip:            src.zip,
      beds:           src.beds,
      baths:          src.baths,
      sqft:           src.sqft,
      lot_size:       src.lot_size,
      year_built:     src.year_built,
      description:    src.description,
      list_price:     src.list_price,
      photos:         src.photos,
      tca_url:        (src as any).tca_url ?? null,
      tca_screenshot: (src as any).tca_screenshot ?? null,
      loom_url:       (src as any).loom_url ?? null,
      callout_text:   (src as any).callout_text ?? null,
      rate_scenarios: (src as any).rate_scenarios ?? null,
      advisor_name:   src.advisor_name,
      advisor_title:  src.advisor_title,
      advisor_email:  src.advisor_email,
      advisor_phone:  src.advisor_phone,
      advisor_nmls:   src.advisor_nmls,
      advisor_photo:  src.advisor_photo,
      partner_name:   src.partner_name,
      partner_title:  src.partner_title,
      partner_email:  src.partner_email,
      partner_phone:  src.partner_phone,
      partner_nmls:   src.partner_nmls,
      partner_photo:  src.partner_photo,
      partner_logo:   src.partner_logo,
      updated_at:     new Date().toISOString(),
    }).eq('id', slot.id)
    setSrSaving(false)
    setShowSRPicker(false)
  }

  async function deleteOH(oh: OHPage) {
    const { error } = await supabase.from('open_house_pages').delete().eq('id', oh.id)
    if (error) {
      // Fall back to soft-delete if hard delete is blocked by RLS
      const { error: softErr } = await supabase.from('open_house_pages').update({ status: 'deleted' }).eq('id', oh.id)
      if (softErr) { alert('Delete failed: ' + softErr.message); return }
    }
    setLinkedOH(prev => prev.filter(o => o.id !== oh.id))
    setConfirmDeleteOH(null)
  }

  useEffect(() => {
    supabase.from('open_house_pages').select('*')
      .eq('page_type', 'open_house').eq('status', 'active').eq('address', page.address)
      .then(({ data }) => setLinkedOH((data ?? []) as OHPage[]))
  }, [page.address, createdSlug])
  return (
    <div style={{ background: C.white, borderRadius: 14, border: `1px solid ${C.border}`, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
      {page.photos && page.photos.length > 0 ? (
        <img src={page.photos[0]} alt={page.address} style={{ width: '100%', height: 160, objectFit: 'cover' }} />
      ) : (
        <div style={{ height: 100, background: 'linear-gradient(135deg, #0A2540, #1a4a7c)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36 }}>🏡</div>
      )}
      <div style={{ padding: 16, flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div style={{ fontWeight: 700, fontSize: 20, color: C.navy }}>{page.list_price ? fmtPrice(page.list_price) : 'Price TBD'}</div>
        <div style={{ fontSize: 13, fontWeight: 600, color: C.dim, marginTop: 2 }}>{page.address}</div>
        <div style={{ fontSize: 12, color: C.muted }}>{page.city}{page.city && page.state ? ', ' : ''}{page.state}</div>
        <div style={{ display: 'flex', gap: 12, marginTop: 8, fontSize: 12, color: C.muted }}>
          {page.beds ? <span>{page.beds} bd</span> : null}
          {page.baths ? <span>{page.baths} ba</span> : null}
          {page.sqft ? <span>{page.sqft.toLocaleString()} sqft</span> : null}
        </div>
        <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
          {page.tca_url && (
            <div style={{ fontSize: 11, background: 'rgba(91,203,245,0.1)', borderRadius: 6, padding: '3px 8px', color: C.navy, fontWeight: 600 }}>
              ✓ TCA linked
            </div>
          )}
          {page.tca_screenshot && (
            <div style={{ fontSize: 11, background: 'rgba(22,163,74,0.1)', borderRadius: 6, padding: '3px 8px', color: C.green, fontWeight: 600 }}>
              ✓ Flyer screenshot
            </div>
          )}
        </div>

        {confirmDelete ? (
          <div style={{ marginTop: 'auto', paddingTop: 14, background: '#FEF2F2', borderRadius: 10, padding: 12, border: '1px solid #FECACA' }}>
            <div style={{ fontSize: 12, color: '#991B1B', fontWeight: 600, marginBottom: 10 }}>Delete this listing?</div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={onDelete}
                style={{ flex: 1, padding: '8px 0', background: '#EF4444', border: 'none', borderRadius: 8, fontSize: 12, color: '#fff', cursor: 'pointer', fontWeight: 700 }}>
                Yes, Delete
              </button>
              <button onClick={() => setConfirmDelete(false)}
                style={{ flex: 1, padding: '8px 0', background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 12, color: C.dim, cursor: 'pointer', fontWeight: 600 }}>
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div style={{ marginTop: 'auto', paddingTop: 14, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <a href={`${url}?preview=1`} target="_blank" rel="noopener noreferrer"
              style={{ flex: 1, padding: '8px 0', background: C.navy, borderRadius: 8, color: '#fff', fontSize: 12, fontWeight: 700, textAlign: 'center', textDecoration: 'none' }}>
              View Page
            </a>
            <button onClick={() => setShowCreateOH(true)}
              style={{ padding: '8px 12px', background: 'rgba(91,203,245,0.08)', border: `1px solid rgba(91,203,245,0.35)`, borderRadius: 8, fontSize: 12, color: C.navy, cursor: 'pointer', fontWeight: 700 }}>
              + Open House
            </button>
            <button onClick={openSRPicker}
              style={{ padding: '8px 12px', background: 'rgba(91,203,245,0.08)', border: `1px solid rgba(91,203,245,0.35)`, borderRadius: 8, fontSize: 12, color: C.navy, cursor: 'pointer', fontWeight: 700 }}>
              🪧 Sign Rider
            </button>
            {linkedOH.map(oh => (
              <span key={oh.id} style={{ display: 'contents' }}>
                <button onClick={() => setEditingOH(oh)}
                  style={{ padding: '8px 12px', background: 'rgba(91,203,245,0.08)', border: `1px solid rgba(91,203,245,0.35)`, borderRadius: 8, fontSize: 12, color: C.navy, cursor: 'pointer', fontWeight: 700 }}>
                  ✏️ Edit OH
                </button>
                <button onClick={() => setConfirmDeleteOH(oh)}
                  style={{ padding: '8px 12px', background: '#FEF2F2', border: `1px solid #FECACA`, borderRadius: 8, fontSize: 12, color: C.red, cursor: 'pointer', fontWeight: 600 }}>
                  🗑 OH
                </button>
              </span>
            ))}
            <button onClick={() => setShowRateGraphic(true)}
              style={{ padding: '8px 12px', background: 'rgba(91,203,245,0.08)', border: `1px solid rgba(91,203,245,0.35)`, borderRadius: 8, fontSize: 12, color: C.navy, cursor: 'pointer', fontWeight: 700 }}>
              Rate Graphic
            </button>
            <button onClick={() => openSellerAdvantage(page)}
              style={{ padding: '8px 12px', background: 'rgba(91,203,245,0.08)', border: `1px solid rgba(91,203,245,0.35)`, borderRadius: 8, fontSize: 12, color: C.navy, cursor: 'pointer', fontWeight: 700 }}>
              🏷 SA Handout
            </button>
            <button onClick={onEdit}
              style={{ padding: '8px 12px', background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 12, color: C.dim, cursor: 'pointer', fontWeight: 600 }}>
              Edit
            </button>
            <button onClick={() => setConfirmDelete(true)}
              style={{ padding: '8px 12px', background: '#FEF2F2', border: `1px solid #FECACA`, borderRadius: 8, fontSize: 12, color: C.red, cursor: 'pointer', fontWeight: 600 }}>
              Delete
            </button>
          </div>
        )}
      </div>
      {showCreateOH && !createdSlug && (
        <CreateOpenHouseModal
          listing={page}
          onClose={() => setShowCreateOH(false)}
          onCreated={slug => setCreatedSlug(slug)}
        />
      )}
      {editingOH && (
        <CreateOpenHouseModal
          listing={page}
          editing={editingOH}
          onClose={() => setEditingOH(null)}
          onCreated={() => setEditingOH(null)}
        />
      )}
      {confirmDeleteOH && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
          onClick={() => setConfirmDeleteOH(null)}>
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(10,37,64,0.65)', backdropFilter: 'blur(4px)' }} />
          <div style={{ position: 'relative', background: '#fff', borderRadius: 20, width: '100%', maxWidth: 360, padding: 28, boxShadow: '0 24px 60px rgba(0,0,0,0.3)' }}
            onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: 16, fontWeight: 800, color: C.navy, marginBottom: 8 }}>Delete Open House?</div>
            <div style={{ fontSize: 13, color: C.muted, marginBottom: 20 }}>This will remove the open house page for <strong>{confirmDeleteOH.address}</strong>. The listing page will not be affected.</div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setConfirmDeleteOH(null)}
                style={{ flex: 1, padding: '10px 0', background: C.bg, border: `1px solid ${C.border}`, borderRadius: 10, fontSize: 13, color: C.dim, cursor: 'pointer', fontWeight: 600 }}>
                Cancel
              </button>
              <button onClick={() => deleteOH(confirmDeleteOH)}
                style={{ flex: 1, padding: '10px 0', background: '#EF4444', border: 'none', borderRadius: 10, fontSize: 13, color: '#fff', cursor: 'pointer', fontWeight: 700 }}>
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
      {showRateGraphic && <RateGraphicModal page={page} onClose={() => setShowRateGraphic(false)} />}
      {showSRPicker && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
          onClick={() => setShowSRPicker(false)}>
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(10,37,64,0.65)', backdropFilter: 'blur(4px)' }} />
          <div style={{ position: 'relative', background: '#fff', borderRadius: 20, width: '100%', maxWidth: 420, maxHeight: '80vh', display: 'flex', flexDirection: 'column', boxShadow: '0 24px 60px rgba(0,0,0,0.3)', overflow: 'hidden' }}
            onClick={e => e.stopPropagation()}>
            <div style={{ background: C.navy, padding: '18px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ color: '#fff', fontWeight: 800, fontSize: 15 }}>Push to Sign Rider</div>
                <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: 12, marginTop: 2 }}>{page.address}</div>
              </div>
              <button onClick={() => setShowSRPicker(false)} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: 8, padding: '6px 10px', color: '#fff', cursor: 'pointer', fontSize: 14 }}>✕</button>
            </div>
            <div style={{ overflowY: 'auto', flex: 1 }}>
              {srLoading ? (
                <div style={{ padding: 24, textAlign: 'center', color: C.muted }}>Loading slots…</div>
              ) : srSlots.length === 0 ? (
                <div style={{ padding: 24, textAlign: 'center', color: C.muted }}>No sign rider slots found. Set them up in the Sign Riders tab.</div>
              ) : srSlots.map((slot, i) => {
                const slotNum = Number(slot.slug.split('-').pop())
                const inUse = slot.address && !slot.address.startsWith('Sign Rider ')
                return (
                  <button key={slot.id} disabled={srSaving} onClick={() => pushToSignRider(slot)}
                    style={{ width: '100%', textAlign: 'left', padding: '12px 20px', background: 'transparent', border: 'none', borderBottom: `1px solid ${C.border}`, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13, color: C.navy }}>Slot {slotNum || i + 1}</div>
                      <div style={{ fontSize: 11, color: inUse ? C.muted : '#9CA3AF', marginTop: 1 }}>{inUse ? slot.address : 'Empty'}</div>
                    </div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: inUse ? '#D97706' : C.accent, background: inUse ? '#FEF3C7' : 'rgba(91,203,245,0.1)', borderRadius: 6, padding: '3px 8px', flexShrink: 0 }}>
                      {srSaving ? '…' : inUse ? 'Replace' : 'Use'}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}
      {createdSlug && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
          onClick={() => { setCreatedSlug(null); setShowCreateOH(false) }}>
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(10,37,64,0.65)', backdropFilter: 'blur(4px)' }} />
          <div style={{ position: 'relative', background: '#fff', borderRadius: 20, width: '100%', maxWidth: 400, padding: 36, boxShadow: '0 24px 60px rgba(0,0,0,0.3)', textAlign: 'center' }}
            onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: 48, marginBottom: 14 }}>🎉</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: C.navy, marginBottom: 8 }}>Open House Created!</div>
            <div style={{ fontSize: 13, color: C.muted, marginBottom: 24, lineHeight: 1.6 }}>Your open house page is live and ready to share.</div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => { setCreatedSlug(null); setShowCreateOH(false) }}
                style={{ flex: 1, padding: '12px 0', background: C.bg, border: `1px solid ${C.border}`, borderRadius: 10, fontSize: 14, fontWeight: 600, color: C.dim, cursor: 'pointer' }}>
                Done
              </button>
              <a href={`/open-house/${createdSlug}`} target="_blank" rel="noopener noreferrer"
                style={{ flex: 2, padding: '12px 0', background: C.navy, borderRadius: 10, fontSize: 14, fontWeight: 800, color: '#fff', textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                View Open House →
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Clients Tab ──────────────────────────────────────────────────────────────
function ClientsTab() {
  const { supabase, profile } = useApp()
  const [leads, setLeads] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!profile?.id) return
    supabase
      .from('page_leads')
      .select('*')
      .eq('advisor_user_id', profile.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => { setLeads(data ?? []); setLoading(false) })
  }, [profile?.id])

  if (loading) return <div style={{ color: C.muted, padding: 40, textAlign: 'center' }}>Loading…</div>

  if (!leads.length) return (
    <div style={{ background: C.white, borderRadius: 16, border: `1px solid ${C.border}`, padding: 56, textAlign: 'center' }}>
      <div style={{ fontSize: 48, marginBottom: 12 }}>📋</div>
      <div style={{ fontSize: 18, fontWeight: 700, color: C.navy, marginBottom: 8 }}>No leads yet</div>
      <div style={{ fontSize: 14, color: C.muted }}>When visitors fill out the form on your listing pages, they&apos;ll show up here.</div>
    </div>
  )

  return (
    <div>
      <div style={{ fontSize: 12, color: C.muted, marginBottom: 16 }}>{leads.length} lead{leads.length !== 1 ? 's' : ''} total</div>
      <div style={{ background: C.white, borderRadius: 14, border: `1px solid ${C.border}`, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ background: C.navy, color: '#fff' }}>
              {['Name', 'Email', 'Phone', 'Listing', 'Source', 'Date'].map(h => (
                <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {leads.map((l, i) => (
              <tr key={l.id} style={{ borderTop: `1px solid ${C.border}`, background: i % 2 === 0 ? '#fff' : C.bg }}>
                <td style={{ padding: '10px 14px', fontWeight: 700, color: C.navy }}>{l.name}</td>
                <td style={{ padding: '10px 14px' }}><a href={`mailto:${l.email}`} style={{ color: C.accent, textDecoration: 'none', fontWeight: 600 }}>{l.email}</a></td>
                <td style={{ padding: '10px 14px' }}><a href={`tel:${l.phone}`} style={{ color: C.navy, textDecoration: 'none' }}>{l.phone}</a></td>
                <td style={{ padding: '10px 14px', color: C.dim, maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.address || '—'}</td>
                <td style={{ padding: '10px 14px', color: C.muted, fontSize: 11 }}>{l.page_type || '—'}</td>
                <td style={{ padding: '10px 14px', color: C.muted, fontSize: 11, whiteSpace: 'nowrap' }}>
                  {l.created_at ? new Date(l.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ─── Stats Tab ─────────────────────────────────────────────────────────────────
function StatsTab() {
  const { supabase, profile } = useApp()
  const [ohPages, setOhPages] = useState<any[]>([])
  const [viewCounts, setViewCounts] = useState<Record<string, number>>({})
  const [leadCounts, setLeadCounts] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!profile?.id) return
    async function load() {
      const { data: pages } = await supabase
        .from('open_house_pages')
        .select('id, slug, address, city, state, list_price, photos, status, created_at')
        .eq('created_by', profile!.id)
        .eq('page_type', 'open_house')
        .eq('status', 'active')
        .order('created_at', { ascending: false })

      setOhPages(pages ?? [])

      if ((pages ?? []).length > 0) {
        const slugs = (pages ?? []).map((p: any) => p.slug)
        const ids = (pages ?? []).map((p: any) => p.id)

        const [{ data: views }, { data: leads }] = await Promise.all([
          supabase.from('page_views').select('slug').in('slug', slugs),
          supabase.from('page_leads').select('page_id').in('page_id', ids),
        ])

        const vc: Record<string, number> = {}
        for (const v of views ?? []) vc[v.slug] = (vc[v.slug] ?? 0) + 1
        setViewCounts(vc)

        const lc: Record<string, number> = {}
        for (const l of leads ?? []) if (l.page_id) lc[l.page_id] = (lc[l.page_id] ?? 0) + 1
        setLeadCounts(lc)
      }
      setLoading(false)
    }
    load()
  }, [profile?.id])

  if (loading) return <div style={{ color: C.muted, padding: 40, textAlign: 'center' }}>Loading…</div>

  if (!ohPages.length) return (
    <div style={{ background: C.white, borderRadius: 16, border: `1px solid ${C.border}`, padding: 56, textAlign: 'center' }}>
      <div style={{ fontSize: 48, marginBottom: 12 }}>📊</div>
      <div style={{ fontSize: 18, fontWeight: 700, color: C.navy, marginBottom: 8 }}>No open house pages yet</div>
      <div style={{ fontSize: 14, color: C.muted }}>Create open house pages and stats will appear here as people visit.</div>
    </div>
  )

  const totalViews = Object.values(viewCounts).reduce((a, b) => a + b, 0)
  const totalLeads = Object.values(leadCounts).reduce((a, b) => a + b, 0)

  return (
    <div>
      {/* Summary cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 14, marginBottom: 24 }}>
        {[
          { label: 'Total Page Views', value: totalViews, icon: '👁️' },
          { label: 'Total Leads', value: totalLeads, icon: '📋' },
          { label: 'Active Listings', value: ohPages.length, icon: '🏡' },
          { label: 'Conversion Rate', value: totalViews > 0 ? `${((totalLeads / totalViews) * 100).toFixed(1)}%` : '—', icon: '📈' },
        ].map(s => (
          <div key={s.label} style={{ background: C.white, borderRadius: 12, border: `1px solid ${C.border}`, padding: '16px 18px' }}>
            <div style={{ fontSize: 22, marginBottom: 6 }}>{s.icon}</div>
            <div style={{ fontSize: 24, fontWeight: 900, color: C.navy }}>{s.value}</div>
            <div style={{ fontSize: 11, color: C.muted, marginTop: 3, fontWeight: 600 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Per-listing breakdown */}
      <div style={{ background: C.white, borderRadius: 14, border: `1px solid ${C.border}`, overflow: 'hidden' }}>
        <div style={{ padding: '12px 16px', background: C.navy, color: '#fff', fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
          Per Listing
        </div>
        {ohPages.map((p: any, i: number) => {
          const views = viewCounts[p.slug] ?? 0
          const lcount = leadCounts[p.id] ?? 0
          const cvr = views > 0 ? ((lcount / views) * 100).toFixed(1) + '%' : '—'
          return (
            <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 16px', borderTop: i === 0 ? 'none' : `1px solid ${C.border}`, flexWrap: 'wrap' }}>
              {p.photos?.[0]
                ? <img src={p.photos[0]} alt={p.address} style={{ width: 48, height: 40, borderRadius: 6, objectFit: 'cover', flexShrink: 0 }} />
                : <div style={{ width: 48, height: 40, borderRadius: 6, background: C.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0 }}>🏡</div>
              }
              <div style={{ flex: 1, minWidth: 140 }}>
                <div style={{ fontWeight: 700, fontSize: 13, color: C.navy }}>{p.address}</div>
                <div style={{ fontSize: 11, color: C.muted }}>{[p.city, p.state].filter(Boolean).join(', ')}</div>
              </div>
              <div style={{ display: 'flex', gap: 20, flexShrink: 0 }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 20, fontWeight: 900, color: C.navy }}>{views}</div>
                  <div style={{ fontSize: 10, color: C.muted, fontWeight: 600 }}>Views</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 20, fontWeight: 900, color: C.navy }}>{lcount}</div>
                  <div style={{ fontSize: 10, color: C.muted, fontWeight: 600 }}>Leads</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 20, fontWeight: 900, color: lcount > 0 ? '#16a34a' : C.navy }}>{cvr}</div>
                  <div style={{ fontSize: 10, color: C.muted, fontWeight: 600 }}>CVR</div>
                </div>
              </div>
              <a href={`/open-house/${p.slug}`} target="_blank" rel="noopener noreferrer"
                style={{ fontSize: 11, color: C.accent, fontWeight: 700, textDecoration: 'none', flexShrink: 0 }}>
                View ↗
              </a>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── Main View ────────────────────────────────────────────────────────────────
export default function OpenHouseView() {
  const { supabase, profile, pendingEditId, pendingEditType, setPendingEdit } = useApp()
  const [pages, setPages] = useState<OHPage[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [editingPage, setEditingPage] = useState<OHPage | null>(null)
  const [activeTab, setActiveTab] = useState<'properties' | 'clients' | 'stats'>('properties')

  async function load() {
    if (!profile?.id) return
    const { data } = await supabase.from('open_house_pages').select('*').eq('status', 'active').eq('created_by', profile.id).eq('page_type', 'listing').order('created_at', { ascending: false })
    setPages((data ?? []) as OHPage[])
    setLoading(false)
  }

  useEffect(() => { load() }, [profile?.id])

  useEffect(() => {
    if (!pendingEditId || pendingEditType !== 'listing') return
    const match = pages.find(p => p.id === pendingEditId)
    if (match) {
      setEditingPage(match)
      setPendingEdit(null, null)
    }
  }, [pendingEditId, pendingEditType, pages])

  async function deletePage(page: OHPage) {
    setPages(prev => prev.filter(p => p.id !== page.id))
    const { error } = await supabase.from('open_house_pages').delete().eq('id', page.id)
    if (error) {
      // Hard delete failed (likely RLS) — soft-delete instead
      const { error: softErr } = await supabase.from('open_house_pages').update({ status: 'deleted' }).eq('id', page.id)
      if (softErr) {
        alert(`Delete failed: ${softErr.message}`)
        load()
      }
    }
  }

  const TABS = [
    { id: 'properties', label: 'Properties' },
    { id: 'clients', label: 'Clients' },
    { id: 'stats', label: 'Stats' },
  ] as const

  return (
    <div style={{ padding: '28px 36px', background: C.bg, minHeight: '100vh' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ fontSize: 24, fontWeight: 800, color: C.navy }}>Properties</div>
          <div style={{ fontSize: 14, color: C.muted, marginTop: 4 }}>Manage listings, track clients, and view page stats</div>
        </div>
        {activeTab === 'properties' && (
          <button onClick={() => setShowCreate(true)}
            style={{ padding: '10px 20px', background: C.navy, border: 'none', borderRadius: 10, color: '#fff', fontSize: 14, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 18 }}>+</span> New Listing
          </button>
        )}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 0, borderBottom: `2px solid ${C.border}`, marginBottom: 24 }}>
        {TABS.map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)}
            style={{ padding: '10px 20px', border: 'none', background: 'transparent', cursor: 'pointer', fontSize: 14, fontWeight: activeTab === t.id ? 700 : 500, color: activeTab === t.id ? C.navy : C.muted, borderBottom: `2px solid ${activeTab === t.id ? C.navy : 'transparent'}`, marginBottom: -2 }}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Properties tab */}
      {activeTab === 'properties' && (
        loading ? (
          <div style={{ color: C.muted, padding: 32, textAlign: 'center' }}>Loading…</div>
        ) : pages.length === 0 ? (
          <div style={{ background: C.white, borderRadius: 16, border: `1px solid ${C.border}`, padding: 56, textAlign: 'center' }}>
            <div style={{ fontSize: 52, marginBottom: 16 }}>🏡</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: C.navy, marginBottom: 8 }}>No listing pages yet</div>
            <div style={{ fontSize: 14, color: C.muted, marginBottom: 24 }}>Create a listing presentation page to share with agents.</div>
            <button onClick={() => setShowCreate(true)}
              style={{ padding: '12px 28px', background: C.navy, border: 'none', borderRadius: 10, color: '#fff', fontSize: 15, fontWeight: 700, cursor: 'pointer' }}>
              Create Your First Page
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 20 }}>
            {pages.map(p => (
              <PageCard key={p.id} page={p} onEdit={() => setEditingPage(p)} onDelete={() => deletePage(p)} />
            ))}
          </div>
        )
      )}

      {activeTab === 'clients' && <ClientsTab />}
      {activeTab === 'stats' && <StatsTab />}

      {(showCreate || editingPage) && (
        <CreateModal
          editing={editingPage}
          onClose={() => { setShowCreate(false); setEditingPage(null) }}
          onSaved={() => { setShowCreate(false); setEditingPage(null); load() }}
        />
      )}
    </div>
  )
}
