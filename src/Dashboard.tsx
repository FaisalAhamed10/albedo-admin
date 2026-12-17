import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { counts, items, money, plural, useDb, type Order } from './data'
import { OrderRows, Thumb } from './ui'

const DAY = 864e5
const short = (n: number) => (n >= 1e5 ? `₹${(n / 1e5).toFixed(n % 1e5 ? 1 : 0)}L` : n >= 1000 ? `₹${+(n / 1000).toFixed(1)}K` : `₹${n}`)

type Pt = { label: string; now: number; before: number }
/** Sales per day, with the previous period behind it. Arrow keys move the reading. */
function SalesChart({ data, days }: { data: Pt[]; days: number }) {
  const box = useRef<HTMLDivElement>(null), [w, setW] = useState(700), [at, setAt] = useState<number | null>(null), id = useId()
  useEffect(() => { const ro = new ResizeObserver(([e]) => setW(e.contentRect.width)); ro.observe(box.current!); return () => ro.disconnect() }, [])
  const H = 250, L = 48, R = 10, T = 12, B = 26, peak = Math.max(1000, ...data.flatMap((d) => [d.now, d.before]))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * 10 ** Math.floor(Math.log10(peak / 4))).find((s) => s * 4 >= peak) ?? peak / 4, max = step * 4
  const x = (i: number) => L + (i / Math.max(1, data.length - 1)) * (w - L - R), y = (v: number) => T + (1 - v / max) * (H - T - B)
  const path = (k: 'now' | 'before') => data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(d[k]).toFixed(1)}`).join('')
  const every = Math.ceil(data.length / Math.max(2, Math.floor((w - L) / 90))), d = at === null ? null : data[at]
  const key = (e: KeyboardEvent) => { const m = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (m) { e.preventDefault(); setAt((a) => Math.min(data.length - 1, Math.max(0, (a ?? data.length) + m))) } }
  return (
    <div>
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-mute"><span className="flex items-center gap-2"><svg width="18" height="4" aria-hidden><path d="M0 2H18" stroke="#A8641C" strokeWidth="2.5" /></svg>Last {days} days</span><span className="flex items-center gap-2"><svg width="18" height="4" aria-hidden><path d="M0 2H18" stroke="#6F7F95" strokeWidth="2" strokeDasharray="4 3" /></svg>Previous {days} days</span></div>
      <div ref={box} tabIndex={0} role="group" aria-label={`Line chart of sales per day for the last ${days} days. Use the left and right arrow keys to read each day.`} onKeyDown={key} onBlur={() => setAt(null)} onPointerLeave={() => setAt(null)} onPointerMove={(e) => { const r = box.current!.getBoundingClientRect(); setAt(Math.min(data.length - 1, Math.max(0, Math.round(((e.clientX - r.left - L) / (w - L - R)) * (data.length - 1))))) }} className="relative mt-3 touch-pan-y rounded-md">
        <svg width={w} height={H} aria-hidden className="block max-w-full"><defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1"><stop stopColor="#A8641C" stopOpacity=".16" /><stop offset="1" stopColor="#A8641C" stopOpacity="0" /></linearGradient></defs>
          {[0, 1, 2, 3, 4].map((i) => <g key={i}><line x1={L} x2={w - R} y1={y(i * step)} y2={y(i * step)} stroke={i ? '#ECE9E3' : '#BDB7AB'} /><text x={L - 8} y={y(i * step) + 4} textAnchor="end" fontSize="12" fill="#66625A">{short(i * step)}</text></g>)}
          {data.map((p, i) => (data.length - 1 - i) % every === 0 && <text key={i} x={x(i)} y={H - 6} textAnchor={i === data.length - 1 ? 'end' : 'middle'} fontSize="12" fill="#66625A">{p.label}</text>)}
          <path d={path('before')} fill="none" stroke="#6F7F95" strokeWidth="1.75" strokeDasharray="4 4" strokeLinejoin="round" />
          <path d={`${path('now')}L${x(data.length - 1)} ${y(0)}L${x(0)} ${y(0)}Z`} fill={`url(#${id})`} /><path d={path('now')} fill="none" stroke="#A8641C" strokeWidth="2.25" strokeLinejoin="round" />
          {d && <g><line x1={x(at!)} x2={x(at!)} y1={T} y2={H - B} stroke="#1F1E1B" strokeOpacity=".35" /><circle cx={x(at!)} cy={y(d.before)} r="4.5" fill="#6F7F95" stroke="#fff" strokeWidth="2" /><circle cx={x(at!)} cy={y(d.now)} r="5" fill="#A8641C" stroke="#fff" strokeWidth="2" /></g>}
        </svg>
        {d && <div aria-live="polite" className="pointer-events-none absolute top-2 z-10 w-40 rounded-lg bg-ink px-3 py-2 text-xs text-white" style={{ left: Math.min(Math.max(0, x(at!) + (x(at!) > w / 2 ? -172 : 12)), w - 160) }}><p className="font-semibold">{d.label}</p><p className="num mt-1 flex justify-between"><span>Sales</span>{money(d.now)}</p><p className="num flex justify-between text-[#CFC9BE]"><span>Previous</span>{money(d.before)}</p></div>}
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { orders, products } = useDb(), [days, setDays] = useState(30)
  const end = new Date().setHours(24, 0, 0, 0), from = end - days * DAY, prev = from - days * DAY
  const t = (o: Order) => +new Date(o.date), cur = orders.filter((o) => t(o) >= from), old = orders.filter((o) => t(o) >= prev && t(o) < from), sum = (l: Order[]) => l.filter(counts).reduce((a, o) => a + o.total, 0)
  const avg = (l: Order[]) => { const k = l.filter(counts); return k.length ? sum(k) / k.length : 0 }
  const back = (l: Order[]) => { const m = new Set(l.map((o) => o.customer.email)); return m.size ? ([...m].filter((e) => orders.filter((o) => o.customer.email === e).length > 1).length / m.size) * 100 : 0 }
  const tiles = [['Sales', sum(cur), sum(old), money], ['Orders', cur.length, old.length, String], ['Average order', avg(cur), avg(old), money], ['Returning customers', back(cur), back(old), (n: number) => `${Math.round(n)}%`]] as const
  const data = Array.from({ length: days }, (_, i) => { const a = from + i * DAY, s = (b: number) => sum(orders.filter((o) => t(o) >= b && t(o) < b + DAY)); return { label: new Date(a).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), now: s(a), before: s(a - days * DAY) } })
  const best = products.map((p) => { const ls = cur.filter(counts).flatMap((o) => o.lines).filter((l) => l.slug === p.slug); return { p, n: ls.reduce((a, l) => a + l.qty, 0), v: ls.reduce((a, l) => a + l.qty * l.price, 0) } }).sort((a, b) => b.v - a.v), top = Math.max(1, best[0].v)
  const ship = orders.filter((o) => !o.cancelled && o.fulfilment === 'unfulfilled'), due = orders.filter((o) => o.payment === 'pending'), low = products.flatMap((p) => p.variants.map((v, i) => ({ p, v, n: p.stock[i] }))).filter((x) => x.n < 10)
  const todo = [[ship.length, 'order', 'to fulfil', '/orders?view=unfulfilled'], [due.length, 'payment', 'to collect', '/orders?view=unpaid'], [low.length, 'product size', 'low on stock', '/products']] as const
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1>Home</h1>
        <div role="group" aria-label="Date range" className="flex rounded-lg bg-white p-0.5 ring-1 ring-ink/10">{[7, 30].map((n) => <button key={n} aria-pressed={days === n} onClick={() => setDays(n)} className="min-h-8 rounded-md px-3 font-medium aria-pressed:bg-ink aria-pressed:text-white">Last {n} days</button>)}</div></div>
      <ul className="mt-4 grid gap-3 sm:grid-cols-3">{todo.map(([n, w, r, to]) => <li key={to}><Link to={to} className="card flex min-h-12 items-center gap-2 px-4 hover:bg-soft"><b className="num">{n}</b> {w}{n === 1 ? '' : 's'} {r}</Link></li>)}</ul>
      <section aria-label="Sales overview" className="card mt-4">
        <dl className="grid grid-cols-2 lg:grid-cols-4">{tiles.map(([l, a, b, f]) => { const c = b ? ((a - b) / b) * 100 : 0, up = c >= 0; return (
          <div key={l} className="p-4"><dt className="text-mute">{l}</dt><dd className="mt-1 flex flex-wrap items-baseline gap-x-2 text-xl font-semibold tracking-tight">{f(a)}{b > 0 && Math.abs(c) >= 0.5 && <span className={`inline-flex items-center text-xs font-medium tracking-normal ${up ? 'text-[#1D4B26]' : 'text-[#8C2F1B]'}`}>{up ? <ArrowUpRight size={14} aria-hidden /> : <ArrowDownRight size={14} aria-hidden />}<span className="sr">{up ? 'up' : 'down'} </span>{Math.abs(Math.round(c))}%<span className="sr"> on the previous period</span></span>}</dd></div>) })}</dl>
        <div className="border-t border-line p-4"><h2 className="mb-3">Sales per day</h2><SalesChart data={data} days={days} />
          <details className="mt-3"><summary className="link inline-block">View as a table</summary><div className="mt-3 max-h-64 overflow-y-auto"><table className="tbl num"><thead><tr><th>Day</th><th>Sales</th><th>Previous period</th></tr></thead><tbody>{data.map((d) => <tr key={d.label}><td>{d.label}</td><td>{money(d.now)}</td><td>{money(d.before)}</td></tr>)}</tbody></table></div></details></div>
      </section>
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        <section className="card overflow-hidden"><div className="flex items-center justify-between p-4"><h2>Recent orders</h2><Link to="/orders" className="link">View all</Link></div><div className="border-t border-line"><OrderRows list={orders.slice(0, 6)} /></div></section>
        <section className="card p-4"><h2>Sales by product, last {days} days</h2>
          <ul className="mt-4 space-y-3.5">{best.map(({ p, n, v }) => <li key={p.slug} className="flex items-center gap-3"><Thumb slug={p.slug} className="h-10 w-10" /><div className="min-w-0 flex-1"><p className="flex justify-between gap-3"><span className="truncate">{p.name}</span><span className="num font-medium">{money(v)}</span></p><div className="mt-1.5 flex items-center gap-3"><span className="h-2 flex-1"><span className="block h-full min-w-px rounded-r bg-bronze" style={{ width: `${(v / top) * 100}%` }} /></span><span className="w-14 text-right text-xs text-mute">{n} sold</span></div></div></li>)}</ul>
          <p className="mt-4 text-xs text-mute">Product value before delivery. Refunded and unpaid orders are left out.</p></section>
      </div>
      <p className="sr">{plural(cur.reduce((a, o) => a + items(o), 0), 'item')} ordered in this period</p>
    </>
  )
}
