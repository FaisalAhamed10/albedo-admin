import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Download, Search } from 'lucide-react'
import { DEMO, items, money, plural, useDb, when, type Order } from './data'
import { Confirm, Pay, Ship, Source } from './ui'

const allViews: [string, string, (o: Order) => boolean][] = [
  ['', 'All', () => true], ['unfulfilled', 'Unfulfilled', (o) => !o.cancelled && o.fulfilment === 'unfulfilled'], ['unpaid', 'Unpaid', (o) => o.payment === 'pending'],
  ['fulfilled', 'Fulfilled', (o) => !o.cancelled && o.fulfilment === 'fulfilled'], ['closed', 'Cancelled or refunded', (o) => o.cancelled || o.payment === 'refunded'], ['store', 'From your store', (o) => o.source === 'store'],
]
const views = allViews.filter(([k]) => !DEMO || k !== 'store')
const sorts: Record<string, [string, (a: Order, b: Order) => number]> = { new: ['Newest first', (a, b) => b.num - a.num], old: ['Oldest first', (a, b) => a.num - b.num], high: ['Highest total', (a, b) => b.total - a.total], low: ['Lowest total', (a, b) => a.total - b.total] }
const PER = 25

export default function Orders() {
  const { orders, products, act, say } = useDb(), nav = useNavigate(), [q, setQ] = useSearchParams(), [sel, setSel] = useState<number[]>([]), [ask, setAsk] = useState(false), [busy, setBusy] = useState(false)
  const view = q.get('view') ?? '', term = q.get('q') ?? '', sort = sorts[q.get('sort') ?? ''] ? q.get('sort')! : 'new'
  const put = (o: Record<string, string>) => { const n = new URLSearchParams(q); for (const k in o) if (o[k]) n.set(k, o[k]); else n.delete(k); setQ(n, { replace: true }) }
  const s = term.toLowerCase().replace(/^#/, ''), list = orders.filter(views.find((v) => v[0] === view)?.[2] ?? (() => true)).filter((o) => !s || `${o.num} ${o.ref} ${o.customer.name} ${o.customer.email} ${o.customer.city} ${o.tags.join(' ')}`.toLowerCase().includes(s)).sort(sorts[sort][1])
  const pages = Math.max(1, Math.ceil(list.length / PER)), page = Math.min(pages, Math.max(1, Number(q.get('page')) || 1)), rows = list.slice((page - 1) * PER, page * PER)
  useEffect(() => setSel([]), [view, term, page, sort])
  const ready = sel.filter((n) => { const o = orders.find((x) => x.num === n); return o && !o.cancelled && o.fulfilment === 'unfulfilled' }), all = rows.length > 0 && rows.every((o) => sel.includes(o.num))
  const toggle = (n: number) => setSel((x) => (x.includes(n) ? x.filter((i) => i !== n) : [...x, n]))
  const fulfil = async () => { setBusy(true); setAsk(false); let ok = 0; for (const n of ready) if (await act(n, { action: 'fulfil' })) ok++; setBusy(false); setSel([]); say(`${plural(ok, 'order')} fulfilled`) }
  const csv = () => {
    const name = (l: Order['lines'][0]) => { const p = products.find((x) => x.slug === l.slug)!; return `${l.qty} x ${p.name} (${p.variants[l.variant].label})` }
    const esc = (v: unknown) => { const t = String(v); return `"${(/^[=+\-@\t]/.test(t) ? "'" + t : t).replace(/"/g, '""')}"` }   // neutralise spreadsheet formulas
    const out = [['Order', 'Reference', 'Date', 'Customer', 'Email', 'City', 'Items', 'Total INR', 'Payment', 'Fulfilment', 'Source'], ...list.map((o) => [o.num, o.ref, o.date, o.customer.name, o.customer.email, o.customer.city, o.lines.map(name).join('; '), o.total, o.payment, o.cancelled ? 'cancelled' : o.fulfilment, o.source])].map((r) => r.map(esc).join(',')).join('\r\n')
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + out], { type: 'text/csv' })); a.download = 'albedo-orders.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); say(`Exported ${plural(list.length, 'order')}`)
  }
  return (
    <>
      <div className="flex items-center justify-between gap-3"><h1>Orders</h1><button className="btn" onClick={csv} disabled={!list.length}><Download size={15} aria-hidden />Export</button></div>
      <section className="card mt-4 overflow-hidden" aria-label="Order list">
        <div className="flex gap-1 overflow-x-auto p-2 [scrollbar-width:none]" role="group" aria-label="Views">{views.map(([k, l, f]) => <button key={k} aria-pressed={view === k} onClick={() => put({ view: k, page: '' })} className="min-h-8 shrink-0 rounded-lg px-3 font-medium text-mute hover:bg-soft aria-pressed:bg-[#ECE9E3] aria-pressed:text-ink">{l} <span className="num text-xs">{orders.filter(f).length}</span></button>)}</div>
        <div className="flex flex-wrap gap-2 border-t border-line p-2"><div className="relative min-w-52 flex-1"><Search size={16} aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" /><input type="search" value={term} onChange={(e) => put({ q: e.target.value, page: '' })} aria-label="Filter this list" placeholder="Order number, name, email or city" className="field pl-9!" /></div>
          <select aria-label="Sort" value={sort} onChange={(e) => put({ sort: e.target.value === 'new' ? '' : e.target.value, page: '' })} className="field w-auto!">{Object.entries(sorts).map(([k, v]) => <option key={k} value={k}>{v[0]}</option>)}</select></div>
        {sel.length > 0 && <div className="flex flex-wrap items-center gap-3 border-t border-line bg-soft px-3 py-2"><b>{sel.length} selected</b><button className="btn" disabled={!ready.length || busy} onClick={() => setAsk(true)}>{busy ? 'Fulfilling' : `Mark ${ready.length} as fulfilled`}</button><button className="link" onClick={() => setSel([])}>Clear</button></div>}
        {rows.length === 0 ? <div className="border-t border-line px-4 py-14 text-center"><p className="font-semibold">No orders here</p><p className="mt-1 text-mute">{view === 'store' && !term ? 'Place an order in the store’s demo checkout and it will appear within ten seconds.' : 'Try another view or a shorter search.'}</p></div> : (<>
          <table className="tbl max-md:hidden"><thead><tr><th className="w-10"><input type="checkbox" aria-label="Select all on this page" checked={all} onChange={() => setSel(all ? [] : rows.map((o) => o.num))} /></th><th>Order</th><th>Date</th><th>Customer</th><th className="text-right!">Total</th><th>Payment</th><th>Fulfilment</th><th>Items</th><th className="max-xl:hidden">Source</th></tr></thead>
            <tbody>{rows.map((o) => <tr key={o.num} className={`cursor-pointer ${sel.includes(o.num) ? 'bg-soft' : ''}`} onClick={(e) => { if (!(e.target as Element).closest('a,input,label')) nav(`/orders/${o.num}`) }}><td><input type="checkbox" aria-label={`Select order ${o.num}`} checked={sel.includes(o.num)} onChange={() => toggle(o.num)} /></td><td><Link to={`/orders/${o.num}`} className={`font-semibold hover:underline ${o.cancelled ? 'text-mute line-through' : ''}`}>#{o.num}</Link></td><td className="whitespace-nowrap text-mute">{when(o.date)}</td><td>{o.customer.name}</td><td className="num text-right">{money(o.total)}</td><td><Pay o={o} /></td><td><Ship o={o} /></td><td className="whitespace-nowrap">{plural(items(o), 'item')}</td><td className="max-xl:hidden"><Source o={o} /></td></tr>)}</tbody></table>
          <ul className="divide-y divide-line border-t border-line md:hidden">{rows.map((o) => <li key={o.num} className="flex gap-3 px-3 py-3"><input type="checkbox" className="mt-0.5" aria-label={`Select order ${o.num}`} checked={sel.includes(o.num)} onChange={() => toggle(o.num)} /><Link to={`/orders/${o.num}`} className="min-w-0 flex-1"><span className="flex justify-between gap-3"><b>#{o.num}</b><span className="num font-medium">{money(o.total)}</span></span><span className="mt-0.5 block truncate">{o.customer.name}</span><span className="block text-mute">{when(o.date)}, {plural(items(o), 'item')}</span><span className="mt-2 flex flex-wrap gap-1.5"><Pay o={o} /><Ship o={o} /></span></Link></li>)}</ul></>)}
        <div className="flex items-center justify-between gap-3 border-t border-line p-3 text-mute"><span role="status">{plural(list.length, 'order')}</span>{pages > 1 && <span className="flex items-center gap-2"><button className="btn text-ink" disabled={page < 2} onClick={() => put({ page: page > 2 ? String(page - 1) : '' })}>Previous</button><span className="num">{page} of {pages}</span><button className="btn text-ink" disabled={page >= pages} onClick={() => put({ page: String(page + 1) })}>Next</button></span>}</div>
      </section>
      {ask && <Confirm title={`Fulfil ${plural(ready.length, 'order')}?`} text="They will be marked as sent without tracking numbers. You can undo this on each order." yes="Mark as fulfilled" onYes={fulfil} onNo={() => setAsk(false)} />}
    </>
  )
}
