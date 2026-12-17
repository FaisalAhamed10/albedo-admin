/* Online demo: the same order rules as the local server, with invented orders kept in this browser only. */
import { act, seed, setStock, view, type Store } from '../server/core.js'

const KEY = 'albedo-admin-demo'
let db: Store
try { db = JSON.parse(localStorage.getItem(KEY)!) ?? seed(new Date()) } catch { db = seed(new Date()) }

export function demo(url: string, init?: RequestInit) {
  if (!init) return structuredClone(view(db))
  const [, , kind, id] = url.split('/'), body = JSON.parse(String(init.body))
  const out = kind === 'orders' ? act(db, Number(id), body) : setStock(db, id, body)
  try { localStorage.setItem(KEY, JSON.stringify(db)) } catch { /* private mode: changes last until reload */ }
  return structuredClone(out)
}
export const resetDemo = () => { localStorage.removeItem(KEY); location.reload() }
