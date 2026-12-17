import { useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { money, when, type Order } from './data'

const tones = { plain: 'bg-[#ECE9E3] text-[#4B4840]', warn: 'bg-[#FFE2A8] text-[#5C3D00]', attention: 'bg-[#FFD3BF] text-[#7A2A0B]', good: 'bg-[#D5EBD6] text-[#1D4B26]' }
export function Badge({ tone = 'plain', mark, children }: { tone?: keyof typeof tones; mark?: 'full' | 'empty'; children: ReactNode }) {
  return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ${tones[tone]}`}>{mark && <i aria-hidden className={`h-2 w-2 rounded-full border-[1.5px] border-current ${mark === 'full' ? 'bg-current' : ''}`} />}{children}</span>
}
export const Pay = ({ o }: { o: Order }) => o.payment === 'pending' ? <Badge tone="attention" mark="empty">Payment pending</Badge> : <Badge mark={o.payment === 'paid' ? 'full' : 'empty'}>{{ paid: 'Paid', refunded: 'Refunded', voided: 'Voided', pending: '' }[o.payment]}</Badge>
export const Ship = ({ o }: { o: Order }) => o.cancelled ? <Badge mark="empty">Cancelled</Badge> : o.fulfilment === 'fulfilled' ? <Badge tone="good" mark="full">Fulfilled</Badge> : <Badge tone="warn" mark="empty">Unfulfilled</Badge>
export const Source = ({ o }: { o: Order }) => <Badge>{o.source === 'store' ? 'Store' : 'Sample'}</Badge>
export const Thumb = ({ slug, className = 'h-11 w-11' }: { slug: string; className?: string }) => <img src={`${import.meta.env.BASE_URL}img/still-${slug}-480.webp`} alt="" width={44} height={44} loading="lazy" className={`shrink-0 rounded-lg object-cover object-[50%_62%] ring-1 ring-ink/10 ${className}`} />

export function OrderRows({ list, dates }: { list: Order[]; dates?: boolean }) {
  return <ul className="divide-y divide-line">{list.map((o) => <li key={o.num}><Link to={`/orders/${o.num}`} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 px-4 py-3 hover:bg-soft sm:grid-cols-[4rem_1fr_auto_6rem] sm:items-center"><span className="font-semibold">#{o.num}</span><span className="max-sm:order-3">{dates ? when(o.date) : o.customer.name}</span><span className="max-sm:order-4 max-sm:justify-self-end"><Ship o={o} /></span><span className="num text-right">{money(o.total)}</span></Link></li>)}</ul>
}

export function Confirm({ title, text, yes, children, onYes, onNo }: { title: string; text: string; yes: string; children?: ReactNode; onYes: () => void; onNo: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current!.showModal() }, [])
  return (
    <dialog ref={ref} onCancel={onNo} onClick={(e) => e.target === ref.current && onNo()} aria-labelledby="dlg" className="rise m-auto w-[min(30rem,calc(100vw-2rem))] rounded-2xl bg-white text-ink backdrop:bg-ink/50">
      <form method="dialog" onSubmit={(e) => { e.preventDefault(); onYes() }} className="p-5"><h2 id="dlg" className="text-base!">{title}</h2><p className="mt-2 text-mute">{text}</p>{children}
        <div className="mt-6 flex justify-end gap-2"><button type="button" className="btn" onClick={onNo}>Keep as is</button><button className="btn btn-dark">{yes}</button></div></form>
    </dialog>
  )
}
