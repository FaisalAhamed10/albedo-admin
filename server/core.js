/* Order rules, shared by the local server (api.js) and the online demo (src/demo.ts). */
import { products, seed } from './seed.js'

const clean = (v, n = 120) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n)
export class Bad extends Error { constructor(m, code = 400) { super(m); this.code = code } }
const log = (o, text, kind = 'event') => o.events.unshift({ at: new Date().toISOString(), text, kind })
const stock = (db, line, d) => { const p = db.stock[line.slug]; p[line.variant] = Math.max(0, p[line.variant] + d) }

export function create(db, b) {
  const seen = db.orders.find((o) => o.ref === clean(b.id, 20)); if (seen) return seen
  const lines = (Array.isArray(b.lines) ? b.lines : []).slice(0, 20).map((l) => {
    const v = products.find((p) => p.slug === l.slug)?.variants[l.variant], qty = Number(l.qty)
    if (!v || !Number.isInteger(qty) || qty < 1 || qty > 10) throw new Bad('Unknown product or quantity')
    return { slug: l.slug, variant: l.variant, qty, price: v.price }
  })
  if (!lines.length) throw new Bad('Order has no items')
  const email = clean(b.email); if (!/^\S+@\S+\.\S+$/.test(email) || !clean(b.name)) throw new Bad('Name and email are required')
  // totals are worked out here, never taken from the browser
  const subtotal = lines.reduce((a, l) => a + l.price * l.qty, 0), express = b.delivery === 'Express'
  const shipping = express ? 299 : subtotal >= 4000 ? 0 : 149
  const o = {
    num: db.next++, ref: clean(b.id, 20), date: new Date().toISOString(), source: 'store', lines, subtotal, shipping, total: subtotal + shipping,
    delivery: express ? 'Express' : 'Standard', payment: 'paid', fulfilment: 'unfulfilled', cancelled: false, tracking: '', note: '', tags: [],
    customer: { name: clean(b.name), email: email.toLowerCase(), address: clean(b.address, 200), city: clean(b.city), zip: clean(b.zip, 20), country: clean(b.country, 60) }, events: [],
  }
  log(o, 'Payment simulated by the demo checkout'); log(o, `${o.customer.name} placed this order on the online store`)
  lines.forEach((l) => stock(db, l, -l.qty)); db.orders.unshift(o); return o
}

export function act(db, num, b) {
  const o = db.orders.find((x) => x.num === num); if (!o) throw new Bad('Order not found', 404)
  const need = (ok, m) => { if (!ok) throw new Bad(m, 409) }
  switch (b.action) {
    case 'fulfil': need(!o.cancelled && o.fulfilment === 'unfulfilled', 'This order cannot be fulfilled'); o.fulfilment = 'fulfilled'; o.tracking = clean(b.tracking, 60); log(o, `Items marked as fulfilled${o.tracking ? `. Tracking ${o.tracking}` : ''}`); break
    case 'unfulfil': need(!o.cancelled && o.fulfilment === 'fulfilled', 'This order is not fulfilled'); o.fulfilment = 'unfulfilled'; o.tracking = ''; log(o, 'Fulfilment cancelled'); break
    case 'pay': need(!o.cancelled && o.payment === 'pending', 'No payment is due'); o.payment = 'paid'; log(o, 'Marked as paid'); break
    case 'refund': need(o.payment === 'paid', 'Only paid orders can be refunded'); o.payment = 'refunded'; log(o, `Refund of ₹${o.total.toLocaleString('en-IN')} recorded (demo, no money moved)`); break
    case 'cancel': need(!o.cancelled && o.fulfilment === 'unfulfilled', 'Fulfilled orders cannot be cancelled'); o.cancelled = true; if (o.payment === 'paid') o.payment = 'refunded'; else if (o.payment === 'pending') o.payment = 'voided'; o.lines.forEach((l) => stock(db, l, l.qty)); log(o, 'Order cancelled and items restocked'); break
    case 'comment': { const t = clean(b.text, 500); if (!t) throw new Bad('Write a comment first'); log(o, t, 'comment'); break }
    case 'note': o.note = clean(b.text, 1000); break
    case 'tags': o.tags = [...new Set((Array.isArray(b.tags) ? b.tags : []).map((t) => clean(t, 24)).filter(Boolean))].slice(0, 8); break
    default: throw new Bad('Unknown action')
  }
  return o
}

export function setStock(db, slug, b) {
  const s = Object.hasOwn(db.stock, slug) && db.stock[slug], q = Number(b.qty)
  if (!s || !(b.variant in s) || !Number.isInteger(q) || q < 0 || q > 99999) throw new Bad('Stock must be a whole number')
  s[b.variant] = q; return { ok: true }
}
export const view = (db) => ({ orders: db.orders, products: products.map((p) => ({ ...p, stock: db.stock[p.slug] })) })
export { seed }
