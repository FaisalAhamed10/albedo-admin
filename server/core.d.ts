import type { Order, Product } from '../src/data'
export type Store = { next: number; orders: Order[]; stock: Record<string, number[]> }
export function seed(now: Date): Store
export function view(db: Store): { orders: Order[]; products: Product[] }
export function act(db: Store, num: number, body: object): Order
export function setStock(db: Store, slug: string, body: object): { ok: true }
