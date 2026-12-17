const P = (slug, name, category, sku, ...variants) => ({ slug, name, category, variants: variants.map(([label, price], i) => ({ label, price, sku: `${sku}-${i + 1}` })) })
/* Keep in step with albedo/src/data/products.ts */
export const products = [
  P('gentle-hydrating-cleanser', 'Gentle Hydrating Cleanser', 'Cleanse', 'ALB-CLN', ['150 ml', 1490], ['300 ml refill', 2390]),
  P('vitamin-c-brightening-serum', 'Vitamin C Brightening Serum', 'Treat', 'ALB-VTC', ['30 ml', 3290], ['15 ml travel', 1890]),
  P('niacinamide-repair-serum', 'Niacinamide Repair Serum', 'Treat', 'ALB-NIA', ['30 ml', 2690], ['15 ml travel', 1590]),
  P('barrier-repair-moisturizer', 'Barrier Repair Moisturizer', 'Moisturise', 'ALB-BAR', ['50 ml', 2990], ['50 ml refill', 2490]),
  P('daily-sunscreen-spf-50', 'Daily Sunscreen SPF 50', 'Protect', 'ALB-SPF', ['50 ml', 1990], ['100 ml', 3290]),
  P('overnight-renewal-cream', 'Overnight Renewal Cream', 'Moisturise', 'ALB-OVN', ['50 ml', 3990], ['50 ml refill', 3290]),
]
const people = [['Ananya Rao', 'Bengaluru', '560001'], ['Karthik Subramanian', 'Chennai', '600004'], ['Priya Nair', 'Kochi', '682001'], ['Rohan Mehta', 'Mumbai', '400050'], ['Sara Khan', 'Hyderabad', '500034'], ['Vikram Singh', 'Jaipur', '302001'], ['Meera Iyer', 'Coimbatore', '641001'], ['Arjun Das', 'Kolkata', '700019'], ['Nisha Patel', 'Ahmedabad', '380009'], ['Dev Malhotra', 'New Delhi', '110016'], ['Farah Ali', 'Lucknow', '226001'], ['Aditya Kulkarni', 'Pune', '411004'], ['Leela Menon', 'Thrissur', '680001'], ['Rahul Verma', 'Bhopal', '462001'], ['Ishita Bose', 'Kolkata', '700029'], ['Samuel Thomas', 'Chennai', '600020'], ['Zoya Sheikh', 'Mumbai', '400053'], ['Harini Raj', 'Madurai', '625001']]
const weights = [3, 5, 3, 4, 5, 2]

/** 96 invented orders over the last 60 days. Same shape every time; only the dates follow today. */
export function seed(now) {
  let s = 4711; const r = () => ((s = (s * 48271) % 2147483647) / 2147483647), orders = []
  const pick = () => { let x = r() * 22; return Math.max(0, weights.findIndex((w) => (x -= w) < 0)) }
  const times = Array.from({ length: 96 }, () => now.getTime() - (0.02 + r() ** 1.25 * 59.5) * 864e5 - r() * 36e5).sort((a, b) => a - b)
  times.forEach((t, i) => {
    const c = people[Math.floor(r() ** 1.4 * people.length)], n = r() < 0.5 ? 1 : r() < 0.7 ? 2 : 3, lines = []
    while (lines.length < n) { const p = products[pick()], v = r() < 0.75 ? 0 : 1; if (!lines.some((l) => l.slug === p.slug)) lines.push({ slug: p.slug, variant: v, qty: r() < 0.85 ? 1 : 2, price: p.variants[v].price }) }
    const subtotal = lines.reduce((a, l) => a + l.price * l.qty, 0), express = r() < 0.2, shipping = express ? 299 : subtotal >= 4000 ? 0 : 149, age = (now.getTime() - t) / 864e5
    const cancelled = r() < 0.04 && age > 1, fulfilled = !cancelled && age > 2.2 + r() * 1.5, refunded = !cancelled && fulfilled && r() < 0.04, pending = !cancelled && !fulfilled && r() < 0.25
    const at = (h) => new Date(Math.min(now.getTime(), t + h * 36e5)).toISOString(), events = [{ at: at(0), kind: 'event', text: `${c[0]} placed this order on the online store` }]
    if (!pending) events.unshift({ at: at(0.02), kind: 'event', text: 'Payment received' })
    const tracking = fulfilled ? `SMP${100000 + Math.floor(r() * 899999)}` : ''
    if (fulfilled) events.unshift({ at: at(30 + r() * 18), kind: 'event', text: `Items marked as fulfilled. Tracking ${tracking}` })
    if (refunded) events.unshift({ at: at(52), kind: 'event', text: 'Refund recorded' }); if (cancelled) events.unshift({ at: at(6), kind: 'event', text: 'Order cancelled and items restocked' })
    orders.push({ num: 1001 + i, ref: `AL-${200000 + Math.floor(r() * 99999)}`, date: at(0), source: 'sample', lines, subtotal, shipping, total: subtotal + shipping, delivery: express ? 'Express' : 'Standard', payment: cancelled || refunded ? 'refunded' : pending ? 'pending' : 'paid', fulfilment: fulfilled ? 'fulfilled' : 'unfulfilled', cancelled, tracking, note: r() < 0.08 ? 'Please leave with the front desk.' : '', tags: subtotal > 8000 ? ['high value'] : r() < 0.1 ? ['gift'] : [], customer: { name: c[0], email: c[0].toLowerCase().replace(' ', '.') + '@example.com', address: `${10 + people.indexOf(c) * 7} Sample Street`, city: c[1], zip: c[2], country: 'India' }, events })
  })
  const levels = [[84, 31], [46, 22], [58, 9], [37, 18], [112, 40], [7, 0]]
  return { next: 1097, orders: orders.reverse(), stock: Object.fromEntries(products.map((p, i) => [p.slug, levels[i]])) }
}
