import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Printer, X } from 'lucide-react'
import { items, money, plural, useDb, when } from './data'
import { Confirm, Pay, Ship, Source, Thumb } from './ui'

type Ask = 'fulfil' | 'unfulfil' | 'refund' | 'cancel' | 'pay' | null
export default function OrderPage() {
  const num = Number(useParams().num), { orders, products, act, say } = useDb(), o = orders.find((x) => x.num === num)
  const [ask, setAsk] = useState<Ask>(null), [track, setTrack] = useState(''), [text, setText] = useState(''), [note, setNote] = useState<string | null>(null), [tag, setTag] = useState('')
  useEffect(() => { setAsk(null); setText(''); setNote(null); setTag(''); setTrack('') }, [num])
  useEffect(() => { document.title = o ? `#${num} | ALBEDO Admin` : 'ALBEDO Admin'; return () => { document.title = 'ALBEDO Admin' } }, [num, o])
  if (!o) return <div className="card p-10 text-center"><h1>Order #{num || ''} was not found</h1><Link to="/orders" className="btn mt-5">All orders</Link></div>
  const i = orders.indexOf(o), newer = orders[i - 1], older = orders[i + 1], c = o.customer, theirs = orders.filter((x) => x.customer.email === c.email).length, open = !o.cancelled && o.fulfilment === 'unfulfilled', paid = o.payment === 'paid' ? o.total : 0
  const run = async (body: object, done: string) => { setAsk(null); await act(num, body, done) }
  const dialogs = {
    fulfil: ['Fulfil this order?', `${plural(items(o), 'item')} will be marked as sent to ${c.name}.`, 'Mark as fulfilled', 'Order fulfilled'], unfulfil: ['Cancel this fulfilment?', 'The order returns to your to-do list and its tracking number is removed.', 'Cancel fulfilment', 'Fulfilment cancelled'],
    refund: [`Refund ${money(o.total)}?`, 'This records a full refund. It is a demo, so no money moves.', 'Record refund', 'Refund recorded'], cancel: ['Cancel this order?', `The items go back into stock${o.payment === 'paid' ? ` and a refund of ${money(o.total)} is recorded` : ''}. This cannot be undone.`, 'Cancel order', 'Order cancelled'],
    pay: ['Mark as paid?', `Records ${money(o.total)} as received.`, 'Mark as paid', 'Marked as paid'],
  }
  const comment = async (e: FormEvent) => { e.preventDefault(); if (!text.trim()) return say('Write a comment first'); if (await act(num, { action: 'comment', text }, 'Comment added')) setText('') }
  const addTag = async (e: FormEvent) => { e.preventDefault(); if (tag.trim() && await act(num, { action: 'tags', tags: [...o.tags, tag] }, 'Tag added')) setTag('') }
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><Link to="/orders" className="noprint mb-1 inline-flex items-center gap-1 text-mute hover:text-ink"><ChevronLeft size={15} aria-hidden />Orders</Link>
          <div className="flex flex-wrap items-center gap-2"><h1>#{o.num}</h1><Pay o={o} /><Ship o={o} /><Source o={o} /></div><p className="mt-1 text-mute">{when(o.date)} from the online store, reference {o.ref}</p></div>
        <div className="noprint flex flex-wrap items-center gap-2"><button className="btn" onClick={() => print()}><Printer size={15} aria-hidden />Print</button>{o.payment === 'paid' && <button className="btn" onClick={() => setAsk('refund')}>Refund</button>}{open && <button className="btn" onClick={() => setAsk('cancel')}>Cancel order</button>}
          <span className="flex">{([[newer, 'Newer', ChevronLeft], [older, 'Older', ChevronRight]] as const).map(([x, l, I]) => x ? <Link key={l} to={`/orders/${x.num}`} aria-label={`${l} order, ${x.num}`} className="grid h-9 w-9 place-items-center rounded-lg hover:bg-white"><I size={18} /></Link> : <span key={l} className="grid h-9 w-9 place-items-center opacity-30"><I size={18} /></span>)}</span></div>
      </div>
      <div className="mt-5 grid items-start gap-4 lg:grid-cols-[1fr_20rem]">
        <div className="grid gap-4">
          <section className="card overflow-hidden"><div className="flex flex-wrap items-center gap-2 p-4"><Ship o={o} /><h2 className="sr">Items</h2><span className="text-mute">{o.delivery} delivery</span>{o.tracking && <span className="ml-auto">Tracking <b className="num font-medium">{o.tracking}</b></span>}</div>
            <ul className="divide-y divide-line border-t border-line">{o.lines.map((l) => { const p = products.find((x) => x.slug === l.slug)!, v = p.variants[l.variant]; return <li key={l.slug + l.variant} className="flex items-center gap-3 p-4"><Thumb slug={l.slug} className="h-14 w-14" /><div className="min-w-0 flex-1"><p className="font-medium">{p.name}</p><p className="text-mute">{v.label}, SKU {v.sku}</p></div><p className="num whitespace-nowrap text-mute max-sm:hidden">{money(l.price)} × {l.qty}</p><p className="num w-20 text-right font-medium">{money(l.price * l.qty)}<span className="block font-normal text-mute sm:hidden">Qty {l.qty}</span></p></li> })}</ul>
            {!o.cancelled && <div className="noprint flex justify-end border-t border-line p-3">{open ? <button className="btn btn-dark" onClick={() => setAsk('fulfil')}>Fulfil items</button> : <button className="btn" onClick={() => setAsk('unfulfil')}>Cancel fulfilment</button>}</div>}</section>
          <section className="card overflow-hidden"><div className="flex items-center gap-2 p-4"><Pay o={o} /><h2 className="sr">Payment</h2></div>
            <dl className="num space-y-2 border-t border-line p-4">{[['Subtotal', plural(items(o), 'item'), o.subtotal], ['Delivery', o.delivery, o.shipping]].map(([a, b, n]) => <div key={a} className="grid grid-cols-[6rem_1fr_auto] gap-3"><dt>{a}</dt><dd className="text-mute">{b}</dd><dd>{n ? money(n as number) : 'Free'}</dd></div>)}<div className="flex justify-between font-semibold"><dt>Total</dt><dd>{money(o.total)}</dd></div></dl>
            <dl className="num space-y-2 border-t border-line p-4"><div className="flex justify-between"><dt>{o.payment === 'refunded' ? 'Refunded' : 'Paid by customer'}</dt><dd>{money(o.payment === 'refunded' ? o.total : paid)}</dd></div>{o.payment === 'pending' && <div className="flex justify-between font-semibold"><dt>Balance due</dt><dd>{money(o.total)}</dd></div>}</dl>
            {o.payment === 'pending' && <div className="noprint flex justify-end border-t border-line p-3"><button className="btn btn-dark" onClick={() => setAsk('pay')}>Mark as paid</button></div>}</section>
          <section className="noprint"><h2 className="mb-3">Timeline</h2>
            <form onSubmit={comment} className="card flex gap-2 p-3"><input aria-label="Comment" value={text} maxLength={500} onChange={(e) => setText(e.target.value)} placeholder="Leave a comment. Only you can see it." className="field" /><button className="btn">Post</button></form>
            <ol className="ml-4 mt-4 space-y-4 border-l-2 border-[#D3CEC4] pl-5">{o.events.map((e, k) => <li key={e.at + k} className="relative"><i aria-hidden className={`absolute -left-[1.64rem] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-bg ${e.kind === 'comment' ? 'bg-bronze' : 'bg-ink'}`} />{e.kind === 'comment' ? <p className="card p-3">{e.text}</p> : <p>{e.text}</p>}<p className="mt-0.5 text-xs text-mute">{e.kind === 'comment' && 'Comment, '}{when(e.at)}</p></li>)}</ol></section>
        </div>
        <div className="grid gap-4">
          <section className="card p-4"><h2>Customer</h2><p className="mt-3"><Link className="link" to={`/customers/${encodeURIComponent(c.email)}`}>{c.name}</Link></p><p className="text-mute">{plural(theirs, 'order')}</p>
            <h3 className="mt-4 font-semibold">Contact</h3><p className="mt-1 break-all">{c.email}</p>
            <h3 className="mt-4 flex justify-between font-semibold">Delivery address<button className="noprint link font-normal" onClick={() => navigator.clipboard.writeText([c.name, c.address, `${c.city} ${c.zip}`, c.country].join('\n')).then(() => say('Address copied'), () => say('Copying is blocked in this browser'))}>Copy</button></h3><address className="mt-1 not-italic">{c.name}<br />{c.address}<br />{c.city} {c.zip}<br />{c.country}</address></section>
          <section className="card p-4"><div className="flex justify-between"><h2>Notes</h2>{note === null && <button className="noprint link" onClick={() => setNote(o.note)}>Edit</button>}</div>
            {note === null ? <p className={`mt-2 ${o.note ? '' : 'text-mute'}`}>{o.note || 'No notes on this order'}</p> : <form className="mt-2" onSubmit={async (e) => { e.preventDefault(); if (await act(num, { action: 'note', text: note }, 'Note saved')) setNote(null) }}><textarea autoFocus aria-label="Order note" rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} className="field" /><div className="mt-2 flex justify-end gap-2"><button type="button" className="btn" onClick={() => setNote(null)}>Discard</button><button className="btn btn-dark">Save</button></div></form>}</section>
          <section className="noprint card p-4"><h2>Tags</h2><form onSubmit={addTag} className="mt-2"><input aria-label="Add a tag" value={tag} maxLength={24} onChange={(e) => setTag(e.target.value)} placeholder="Type a tag and press Enter" className="field" /></form>{o.tags.length > 0 && <ul className="mt-3 flex flex-wrap gap-1.5">{o.tags.map((t) => <li key={t} className="flex items-center rounded-md bg-[#ECE9E3] pl-2">{t}<button aria-label={`Remove tag ${t}`} className="grid h-7 w-7 place-items-center" onClick={() => act(num, { action: 'tags', tags: o.tags.filter((x) => x !== t) }, 'Tag removed')}><X size={13} /></button></li>)}</ul>}</section>
        </div>
      </div>
      {ask && <Confirm title={dialogs[ask][0]} text={dialogs[ask][1]} yes={dialogs[ask][2]} onNo={() => setAsk(null)} onYes={() => run({ action: ask, tracking: track }, dialogs[ask][3])}>{ask === 'fulfil' && <label className="mt-4 block font-medium">Tracking number (optional)<input value={track} maxLength={60} onChange={(e) => setTrack(e.target.value)} className="field mt-1 font-normal" /></label>}</Confirm>}
    </>
  )
}
