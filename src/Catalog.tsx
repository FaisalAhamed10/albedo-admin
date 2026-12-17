import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { customers, money, plural, useDb, when, type Product } from './data'
import { Badge, OrderRows, Thumb } from './ui'

function Stock({ p, i }: { p: Product; i: number }) {
  const { setStock } = useDb(), [v, setV] = useState<string | null>(null), n = p.stock[i]
  return (
    <form className="flex items-center gap-2" onSubmit={async (e) => { e.preventDefault(); if (v !== null && await setStock(p.slug, i, v.trim() === '' ? NaN : Number(v))) setV(null) }}>
      <input type="number" min={0} max={99999} step={1} aria-label={`Stock for ${p.name}, ${p.variants[i].label}`} value={v ?? n} onChange={(e) => setV(e.target.value)} className="field num w-24!" />
      {v !== null && v !== String(n) ? <button className="btn btn-dark">Save</button> : n === 0 ? <Badge tone="attention" mark="empty">Sold out</Badge> : n < 10 ? <Badge tone="warn" mark="empty">Low</Badge> : <Badge tone="good" mark="full">In stock</Badge>}
    </form>
  )
}
export function Products() {
  const { products } = useDb()
  return (
    <>
      <h1>Products</h1><p className="mt-1 text-mute">Stock goes down when an order arrives from the store. Names and prices are set in the store’s own code.</p>
      <div className="mt-4 grid gap-3">{products.map((p) => (
        <section key={p.slug} className="card p-4 sm:flex sm:gap-5"><div className="flex gap-4 sm:w-72"><Thumb slug={p.slug} className="h-16 w-16" /><div><h2>{p.name}</h2><p className="text-mute">{p.category}, {plural(p.stock.reduce((a, b) => a + b, 0), 'unit')}</p></div></div>
          <ul className="flex-1 divide-y divide-line max-sm:mt-3">{p.variants.map((v, i) => <li key={v.sku} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2"><span className="w-28 font-medium">{v.label}</span><span className="w-24 text-mute max-lg:hidden">{v.sku}</span><span className="num w-16">{money(v.price)}</span><span className="sm:ml-auto sm:w-52"><Stock p={p} i={i} /></span></li>)}</ul></section>))}</div>
    </>
  )
}
export function Customers() {
  const { orders } = useDb(), [q, setQ] = useState(''), list = customers(orders).filter((c) => `${c.name} ${c.email} ${c.city}`.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <>
      <h1>Customers</h1>
      <section className="card mt-4 overflow-hidden" aria-label="Customer list"><div className="p-2"><input type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search customers" placeholder="Name, email or city" className="field" /></div>
        {list.length ? <table className="tbl"><thead><tr><th>Customer</th><th className="max-sm:hidden">City</th><th>Orders</th><th className="text-right!">Spent</th></tr></thead><tbody>{list.map((c) => <tr key={c.email}><td><Link to={`/customers/${encodeURIComponent(c.email)}`} className="font-semibold hover:underline">{c.name}</Link><span className="block truncate text-mute max-sm:max-w-40">{c.email}</span></td><td className="max-sm:hidden">{c.city}</td><td className="num">{c.orders.length}</td><td className="num text-right">{money(c.spent)}</td></tr>)}</tbody></table> : <p className="border-t border-line px-4 py-14 text-center text-mute">No customer matches “{q}”.</p>}</section>
    </>
  )
}
export function CustomerPage() {
  const { email } = useParams(), { orders } = useDb(), c = customers(orders).find((x) => x.email === email)
  if (!c) return <div className="card p-10 text-center"><h1>Customer not found</h1><Link to="/customers" className="btn mt-5">All customers</Link></div>
  const last = c.orders[0], first = c.orders[c.orders.length - 1], paid = c.orders.filter((o) => !o.cancelled && o.payment === 'paid').length
  return (
    <>
      <Link to="/customers" className="mb-1 inline-flex items-center gap-1 text-mute hover:text-ink"><ChevronLeft size={15} aria-hidden />Customers</Link><h1>{c.name}</h1><p className="mt-1 text-mute">{c.city}. First order {when(first.date)}</p>
      <dl className="card mt-4 grid grid-cols-3">{[['Spent', money(c.spent)], ['Orders', c.orders.length], ['Average order', money(paid ? c.spent / paid : 0)]].map(([a, b]) => <div key={a} className="p-4"><dt className="text-mute">{a}</dt><dd className="num mt-1 text-lg font-semibold">{b}</dd></div>)}</dl>
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[1fr_20rem]"><section className="card overflow-hidden"><h2 className="p-4">Orders</h2><div className="border-t border-line"><OrderRows list={c.orders} dates /></div></section>
        <section className="card p-4"><h2>Contact</h2><p className="mt-2 break-all">{c.email}</p><h3 className="mt-4 font-semibold">Latest address</h3><address className="mt-1 not-italic">{last.customer.address}<br />{last.customer.city} {last.customer.zip}<br />{last.customer.country}</address></section></div>
    </>
  )
}
