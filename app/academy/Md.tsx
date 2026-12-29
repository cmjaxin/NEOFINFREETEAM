import type { ReactNode } from 'react'

// Small formatter for the academy's highlighted boxes: # and ## headings, "-" bullets (indented = sub-bullet), **bold**.
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith('**') ? <strong key={i}>{p.slice(2, -2)}</strong> : p))
}

export default function Md({ text }: { text: string }) {
  const out: ReactNode[] = []
  let items: { text: string; subs: string[] }[] = []
  const flush = () => {
    if (!items.length) return
    out.push(
      <ul key={out.length} style={{ margin: '8px 0', paddingLeft: 22, listStyle: 'disc' }}>
        {items.map((it, i) => (
          <li key={i} style={{ marginBottom: 4 }}>
            {inline(it.text)}
            {it.subs.length > 0 && (
              <ul style={{ margin: '4px 0', paddingLeft: 22, listStyle: 'circle' }}>
                {it.subs.map((s, j) => <li key={j}>{inline(s)}</li>)}
              </ul>
            )}
          </li>
        ))}
      </ul>,
    )
    items = []
  }
  for (const line of text.split('\n')) {
    if (line.startsWith('- ')) { items.push({ text: line.slice(2), subs: [] }); continue }
    if (/^\s+- /.test(line) && items.length) { items[items.length - 1].subs.push(line.trim().slice(2)); continue }
    flush()
    if (line.startsWith('## ')) out.push(<h3 key={out.length} style={{ fontSize: 15, fontWeight: 800, margin: '16px 0 4px' }}>{line.slice(3)}</h3>)
    else if (line.startsWith('# ')) out.push(<h2 key={out.length} style={{ fontSize: 20, fontWeight: 900, margin: '0 0 8px' }}>{line.slice(2)}</h2>)
    else if (line.trim()) out.push(<p key={out.length} style={{ margin: '6px 0' }}>{inline(line)}</p>)
  }
  flush()
  return <>{out}</>
}
