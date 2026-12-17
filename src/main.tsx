import { StrictMode, useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { House, Inbox, Menu, Search, Tag, User, X } from 'lucide-react'
import { DEMO, Provider, useDb } from './data'
import Dashboard from './Dashboard'
import Orders from './Orders'
import OrderPage from './OrderPage'
import { CustomerPage, Customers, Products } from './Catalog'
import './styles.css'

function Nav({ close }: { close?: () => void }) {
  const { orders } = useDb(), open = orders.filter((o) => !o.cancelled && o.fulfilment === 'unfulfilled').length
  const links: [string, string, typeof House, number?][] = [['/', 'Home', House], ['/orders', 'Orders', Inbox, open], ['/products', 'Products', Tag], ['/customers', 'Customers', User]]
  return (
    <nav aria-label="Admin" className="flex h-full flex-col gap-0.5 p-3">
      {links.map(([to, l, I, n]) => (
        <NavLink key={to} to={to} end={to === '/'} onClick={close} className={({ isActive }) => `flex min-h-9 items-center gap-2.5 rounded-lg px-2.5 font-medium transition-colors ${isActive ? 'bg-white font-semibold shadow-sm' : 'hover:bg-white/60'}`}>
          <I size={17} strokeWidth={1.9} aria-hidden />{l}{!!n && <span className="ml-auto rounded-full bg-ink/10 px-2 text-xs font-semibold leading-5" aria-label={`${n} to fulfil`}>{n}</span>}
        </NavLink>))}
      <div className="mt-auto rounded-lg bg-white/60 p-3 text-xs text-mute">{DEMO ? <><p>Online demo. Every order and customer is invented, and your changes stay in this browser.</p><button className="link mt-2 min-h-6" onClick={async () => (await import('./demo')).resetDemo()}>Reset the demo</button></> : <p>Demo data. Orders marked “Sample” are invented; “Store” orders came from your checkout.</p>}</div>
    </nav>
  )
}

function Shell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false), nav = useNavigate(), box = useRef<HTMLInputElement>(null), { pathname } = useLocation()
  useEffect(() => { scrollTo(0, 0); setOpen(false) }, [pathname])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); box.current?.focus() }
      if (e.key === 'Escape') setOpen(false)
    }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [])
  return (
    <>
      <header className="noprint sticky top-0 z-30 grid h-14 grid-cols-[auto_1fr_auto] items-center gap-3 bg-top px-3 text-white sm:gap-6 sm:px-4">
        <div className="flex items-center gap-1 md:w-52"><button className="grid h-10 w-10 place-items-center rounded-lg hover:bg-white/10 md:hidden" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}><Menu size={20} /></button>
          <Link to="/" className="font-serif text-[1.4rem] tracking-[.18em] max-sm:hidden">ALBEDO</Link></div>
        <form role="search" className="relative mx-auto w-full max-w-xl" onSubmit={(e) => { e.preventDefault(); nav(`/orders?q=${encodeURIComponent(box.current!.value.trim())}`); box.current!.blur() }}>
          <Search size={16} aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 text-[#C9C3B8]" />
          <input ref={box} type="search" aria-label="Search orders" placeholder="Search orders or customers" className="h-9 w-full rounded-lg bg-white/10 pl-9 pr-3 ring-1 ring-white/15 placeholder:text-[#C9C3B8]" />
          <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#C9C3B8] max-md:hidden">Ctrl K</kbd>
        </form>
        <p className="flex items-center gap-2.5 md:w-52 md:justify-end"><span className="max-md:hidden">Store owner</span><span aria-hidden className="grid h-8 w-8 place-items-center rounded-lg bg-gold font-semibold text-ink">A</span></p>
      </header>
      <aside className="noprint fixed bottom-0 left-0 top-14 w-60 border-r border-line bg-side max-md:hidden"><Nav /></aside>
      {open && <div className="fixed inset-0 z-40 md:hidden"><button className="absolute inset-0 bg-ink/50" aria-label="Close menu" onClick={() => setOpen(false)} /><div role="dialog" aria-modal="true" aria-label="Menu" className="absolute inset-y-0 left-0 w-72 bg-side"><button autoFocus className="m-3 grid h-10 w-10 place-items-center" aria-label="Close menu" onClick={() => setOpen(false)}><X size={20} /></button><div className="h-[calc(100%-4rem)]"><Nav close={() => setOpen(false)} /></div></div></div>}
      <main className="p-4 pb-16 sm:p-6 md:ml-60"><div className="mx-auto max-w-[71rem]">{children}</div></main>
    </>
  )
}


createRoot(document.getElementById('root')!).render(
  <StrictMode><BrowserRouter basename={import.meta.env.BASE_URL}><Provider><Shell><Routes>
    <Route path="/" element={<Dashboard />} /><Route path="/orders" element={<Orders />} /><Route path="/orders/:num" element={<OrderPage />} />
    <Route path="/products" element={<Products />} /><Route path="/customers" element={<Customers />} /><Route path="/customers/:email" element={<CustomerPage />} />
    <Route path="*" element={<div className="card p-10 text-center"><h1>Page not found</h1><Link to="/" className="btn mt-5">Go to Home</Link></div>} />
  </Routes></Shell></Provider></BrowserRouter></StrictMode>,
)
