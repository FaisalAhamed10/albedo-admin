import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'

export type Line = { slug: string; variant: number; qty: number; price: number }
export type Order = {
  num: number; ref: string; date: string; source: 'sample' | 'store'; lines: Line[]; subtotal: number; shipping: number; total: number; delivery: string
  payment: 'paid' | 'pending' | 'refunded' | 'voided'; fulfilment: 'fulfilled' | 'unfulfilled'; cancelled: boolean; tracking: string; note: string; tags: string[]
  customer: { name: string; email: string; address: string; city: string; zip: string; country: string }
  events: { at: string; text: string; kind: 'event' | 'comment' }[]
}
export type Product = { slug: string; name: string; category: string; variants: { label: string; price: number; sku: string }[]; stock: number[] }
type Db = { orders: Order[]; products: Product[] }
type Ctx = Db & { act: (num: number, body: object, done?: string) => Promise<boolean>; setStock: (slug: string, variant: number, qty: number) => Promise<boolean>; say: (t: string) => void }

const C = createContext<Ctx>(null!)
export const useDb = () => useContext(C)

/** Set for the GitHub Pages build, which has no server behind it. */
export const DEMO = import.meta.env.VITE_DEMO === '1'

async function call(url: string, init?: RequestInit) {
  if (DEMO) return (await import('./demo')).demo(url, init) as any
  const r = await fetch(url, init), d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error || 'The order service did not respond.')
  return d
}
const patch = (url: string, body: object) => call(url, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

export function Provider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<Db | null>(null), [err, setErr] = useState(''), [msg, setMsg] = useState(''), timer = useRef(0), top = useRef(0)
  const say = useCallback((t: string) => { setMsg(t); clearTimeout(timer.current); timer.current = window.setTimeout(() => setMsg(''), 3500) }, [])
  const load = useCallback(async () => {
    try {
      const d: Db = await call('/api/db'), n = d.orders[0]?.num ?? 0
      if (top.current && n > top.current) say(`New order #${n} from ${d.orders[0].customer.name}`)
      top.current = n; setDb(d); setErr('')
    } catch (e) { setErr((e as Error).message) }
  }, [say])
  useEffect(() => {
    load(); const t = setInterval(() => { if (!document.hidden) load() }, 10000), f = () => load()
    addEventListener('focus', f); return () => { clearInterval(t); removeEventListener('focus', f) }
  }, [load])
  const act: Ctx['act'] = async (num, body, done) => {
    try { const o: Order = await patch(`/api/orders/${num}`, body); setDb((d) => d && { ...d, orders: d.orders.map((x) => (x.num === num ? o : x)) }); if (done) say(done); if ('action' in body && body.action === 'cancel') load(); return true }
    catch (e) { say((e as Error).message); return false }
  }
  const setStock: Ctx['setStock'] = async (slug, variant, qty) => {
    try { await patch(`/api/stock/${slug}`, { variant, qty }); setDb((d) => d && { ...d, products: d.products.map((p) => (p.slug === slug ? { ...p, stock: p.stock.map((s, i) => (i === variant ? qty : s)) } : p)) }); say('Stock updated'); return true }
    catch (e) { say((e as Error).message); return false }
  }
  if (!db) return <div className="grid min-h-dvh place-content-center gap-4 text-center" role="status">{err ? <><p>Orders could not be loaded. {err}</p><button className="btn mx-auto" onClick={load}>Try again</button></> : 'Loading orders'}</div>
  return (
    <C.Provider value={{ ...db, act, setStock, say }}>
      {err && <p role="alert" className="noprint fixed inset-x-0 top-0 z-50 bg-[#8C2F1B] py-1.5 text-center text-white">Connection lost. Showing the last data received.</p>}
      {children}
      <div role="status" aria-live="polite" className="noprint pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4">{msg && <p key={msg} className="rise rounded-lg bg-ink px-4 py-2.5 font-medium text-white">{msg}</p>}</div>
    </C.Provider>
  )
}

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })
export const money = (n: number) => inr.format(n)
export const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`
export const when = (d: string) => {
  const x = new Date(d), days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 864e5), t = x.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
  return days === 0 ? `Today at ${t}` : days === 1 ? `Yesterday at ${t}` : `${x.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', ...(x.getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) })} at ${t}`
}
/** Money kept: paid orders that were not refunded or cancelled. */
export const counts = (o: Order) => !o.cancelled && o.payment === 'paid'
export const items = (o: Order) => o.lines.reduce((a, l) => a + l.qty, 0)
export function customers(orders: Order[]) {
  const m = new Map<string, { email: string; name: string; city: string; orders: Order[]; spent: number }>()
  for (const o of orders) { const c = m.get(o.customer.email) ?? { email: o.customer.email, name: o.customer.name, city: o.customer.city, orders: [], spent: 0 }; c.orders.push(o); if (counts(o)) c.spent += o.total; m.set(c.email, c) }
  return [...m.values()].sort((a, b) => b.spent - a.spent)
}
