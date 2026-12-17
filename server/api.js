/* Local order API. Runs inside the Vite server and keeps everything in data/db.json on this computer.
   The store may only POST new orders. Reading and editing work from the admin's own address only. */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { act, Bad, create, seed, setStock, view } from './core.js'

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'db.json')
const STORE = ['http://localhost:5330', 'http://localhost:5331']
let db
function load() {
  if (db) return db
  try { db = JSON.parse(fs.readFileSync(FILE, 'utf8')) } catch { db = seed(new Date()); save() }
  return db
}
function save() {
  fs.mkdirSync(path.dirname(FILE), { recursive: true })
  fs.writeFileSync(FILE + '.tmp', JSON.stringify(db, null, 1)); fs.renameSync(FILE + '.tmp', FILE)
}
const body = (req) => new Promise((ok, no) => {
  let s = ''
  req.on('data', (c) => { s += c; if (s.length > 2e4) { no(new Bad('Too large', 413)); req.destroy() } })
  req.on('end', () => { try { ok(JSON.parse(s || '{}')) } catch { no(new Bad('Invalid JSON')) } })
  req.on('error', no)
})
async function handle(req, res, next) {
  const url = new URL(req.url, 'http://x')
  if (!url.pathname.startsWith('/api/')) return next()
  const origin = req.headers.origin, own = !origin || origin === `http://${req.headers.host}`, post = url.pathname === '/api/orders' && (req.method === 'POST' || req.method === 'OPTIONS')
  const send = (code, data) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(data === undefined ? '' : JSON.stringify(data)) }
  try {
    if (post && STORE.includes(origin)) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Access-Control-Allow-Headers', 'Content-Type'); res.setHeader('Vary', 'Origin') }
    else if (!own) throw new Bad('Not allowed', 403)
    if (req.method === 'OPTIONS') return send(204)
    load()
    if (req.method === 'GET' && url.pathname === '/api/db') return send(200, view(db))
    if (!String(req.headers['content-type']).startsWith('application/json')) throw new Bad('JSON only', 415)
    const b = await body(req); let m
    if (post) { const o = create(db, b); save(); return send(201, { num: o.num }) }
    if (req.method === 'PATCH' && (m = url.pathname.match(/^\/api\/orders\/(\d+)$/))) {
      const o = act(db, +m[1], b); save(); return send(200, o)
    }
    if (req.method === 'PATCH' && (m = url.pathname.match(/^\/api\/stock\/([\w-]+)$/))) {
      const r = setStock(db, m[1], b); save(); return send(200, r)
    }
    throw new Bad('Not found', 404)
  } catch (e) { send(e.code > 99 ? e.code : 500, { error: e instanceof Bad ? e.message : 'Something failed on the server' }) }
}
export const api = () => ({ name: 'albedo-orders', configureServer: (s) => { s.middlewares.use(handle) }, configurePreviewServer: (s) => { s.middlewares.use(handle) } })
