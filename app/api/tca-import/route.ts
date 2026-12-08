import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'

export const maxDuration = 60

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! })

export async function POST(req: NextRequest) {
  try {
    const { url } = await req.json()
    if (!url || typeof url !== 'string') {
      return NextResponse.json({ error: 'Missing url' }, { status: 400 })
    }

    let parsedUrl: URL
    try {
      parsedUrl = new URL(url)
    } catch {
      return NextResponse.json({ error: 'Invalid URL' }, { status: 400 })
    }
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      return NextResponse.json({ error: 'URL must be http or https' }, { status: 400 })
    }

    // Fetch via Jina.ai for clean markdown rendering of JS-heavy pages
    let pageText = ''
    try {
      const jinaUrl = `https://r.jina.ai/${url}`
      const jinaRes = await fetch(jinaUrl, {
        headers: {
          'Accept': 'text/plain',
          'X-Return-Format': 'markdown',
          'X-Timeout': '25',
        },
        signal: AbortSignal.timeout(28000),
      })
      if (jinaRes.ok) {
        const text = await jinaRes.text()
        pageText = text.length > 60_000 ? text.slice(0, 60_000) : text
      }
    } catch {
      // Jina failed — fall through to direct fetch
    }

    // Fall back to direct fetch if Jina returned nothing
    if (!pageText.trim()) {
      try {
        const directRes = await fetch(url, {
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; NEOBot/1.0)' },
          signal: AbortSignal.timeout(15000),
        })
        if (!directRes.ok) {
          return NextResponse.json(
            { error: `Could not fetch TCA page (status ${directRes.status}). Check the URL and try again.` },
            { status: 422 }
          )
        }
        const html = await directRes.text()
        // Strip tags for a rough plain-text extraction
        pageText = html.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
          .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
          .replace(/<[^>]+>/g, ' ')
          .replace(/\s{2,}/g, ' ')
          .slice(0, 60_000)
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        return NextResponse.json({ error: `Failed to fetch TCA page: ${msg}` }, { status: 422 })
      }
    }

    if (!pageText.trim()) {
      return NextResponse.json({ error: 'TCA page returned empty content' }, { status: 422 })
    }

    const prompt = `You are extracting loan scenario data from a Mortgage Coach TCA (Total Cost Analysis) report. Return ONLY valid JSON with no markdown, no commentary.

The TCA page has a table where each column is one loan scenario (e.g. "Market Rate", "1 Year Lender Subsidy", "2 Year Lender Subsidy", "2-1 Buydown"). Rows contain:
- Purchase Price
- Down Payment
- Loan Amount
- Interest Rate (may show multiple years for buydown: Year 1, Year 2, Year 3+)
- APR
- Term (mos)
- Payment (monthly PITI or P&I — may show multiple years)
- Monthly Savings (vs market rate column)
- Savings(24 mos) or Savings(60 mos) or similar cumulative savings field

Return this exact JSON shape:

{
  "scenarios": [
    {
      "label": "Market Rate",
      "list_price": 325000,
      "down_pct": 5,
      "market_rate": 7.625,
      "buydown_rate": 7.625,
      "market_payment": 2728.55,
      "buydown_payment": 2728.55,
      "apr": 7.892,
      "total_subsidy": 0,
      "piti_schedule": null
    },
    {
      "label": "Seller Advantage Program",
      "list_price": 325000,
      "down_pct": 5,
      "market_rate": 7.625,
      "buydown_rate": 4.625,
      "market_payment": 2728.55,
      "buydown_payment": 2312.44,
      "apr": 6.847,
      "total_subsidy": 9856,
      "piti_schedule": [
        { "rate": 4.625, "pi": 2050.12, "piti": 2312.44 },
        { "rate": 5.625, "pi": 2180.33, "piti": 2442.65 },
        { "rate": 6.625, "pi": 2310.54, "piti": 2572.86 },
        { "rate": 7.625, "pi": 2466.21, "piti": 2728.53 }
      ]
    }
  ],
  "advisor_name": "Skyler Ford",
  "quote_date": "11/19/2026"
}

Rules:
- Each column in the TCA table = one scenario object in the array
- The first column (usually "Market Rate") has market_rate = buydown_rate, total_subsidy = 0, piti_schedule = null
- For buydown columns: buydown_rate = Year 1 interest rate; market_rate = the first column's interest rate
- market_payment = the first column's payment amount (same for all scenarios)
- buydown_payment = that column's Year 1 payment amount
- piti_schedule: for buydown scenarios, include one entry per rate step showing { rate, pi, piti }. If the TCA shows multiple year payments for a buydown (e.g. Year 1, Year 2, Year 3+), include all steps. If only one payment is shown, set piti_schedule = null and the system will auto-generate the schedule.
- For piti_schedule entries: "pi" = P&I portion only, "piti" = full payment including taxes/insurance/MIP. If only total payment is shown, use it for both pi and piti.
- down_pct = (Down Payment / Purchase Price) * 100, rounded to nearest whole number
- total_subsidy = the "Savings(24 mos)" or "Savings(60 mos)" or cumulative savings value for that column if present, else 0
- All dollar amounts are plain numbers (no $ or commas)
- All rate values are plain numbers as percentages (e.g. 7.625, not 0.07625)
- advisor_name: look for the loan officer or advisor name on the page; use null if not found
- quote_date: look for the report date or quote date in MM/DD/YYYY format; use null if not found
- If any field is not found, use null

TCA Page Content:
${pageText}`

    const response = await client.messages.create({
      model: 'claude-haiku-5-5',
      max_tokens: 4096,
      messages: [{ role: 'user', content: prompt }],
    })

    const textBlock = response.content.find((b: any) => b.type === 'text') as any
    const raw = (textBlock?.text ?? '').trim()
    const jsonStr = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim()

    let parsed: { scenarios?: unknown[]; advisor_name?: unknown; quote_date?: unknown }
    try {
      parsed = JSON.parse(jsonStr)
    } catch {
      return NextResponse.json(
        { error: 'Could not parse TCA data. The page may not be a valid Mortgage Coach report.' },
        { status: 422 }
      )
    }

    if (!Array.isArray(parsed.scenarios) || parsed.scenarios.length === 0) {
      return NextResponse.json(
        { error: 'No loan scenarios found in TCA page.' },
        { status: 422 }
      )
    }

    // Normalize labels: strip "Lender " so "1 Year Lender Subsidy" → "1 Year Subsidy"
    const scenarios = (parsed.scenarios as any[]).map(s => ({
      ...s,
      label: typeof s.label === 'string' ? s.label.replace(/\bLender\s+/gi, '') : s.label,
    }))

    return NextResponse.json({
      scenarios,
      advisor_name: parsed.advisor_name ?? null,
      quote_date: parsed.quote_date ?? null,
    })
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
