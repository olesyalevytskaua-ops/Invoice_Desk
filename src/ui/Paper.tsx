import { formatDate } from '../lib/dates'
import type { CSSProperties } from 'react'
import { parties, sellerOf } from '../lib/invoice'
import { LOOK } from '../lib/looks'
import { formatMoney, lineTotal, totals } from '../lib/money'
import type { Data, Invoice } from '../lib/types'

/** On-screen twin of the PDF in lib/pdf.ts. Change them together. */
export function Paper({ inv, data }: { inv: Invoice; data: Data }) {
  const { seller, client } = parties(inv, data)
  const t = totals(inv)
  const look = LOOK[sellerOf(inv, data).country]
  const money = (n: number) => formatMoney(n, inv.currency)
  const Party = ({ label, name, lines }: { label: string; name?: string; lines: (string | undefined)[] }) => <div>
    <span className="soft">{label}</span>
    <b>{name || <i>Not filled in yet</i>}</b>
    {lines.filter(Boolean).map((l, i) => <p key={i}>{l}</p>)}
  </div>
  return <article className="paper" aria-label="Invoice preview" style={{ '--biz': look } as CSSProperties}>
    <header>
      <div><h2>Invoice</h2><p>{inv.number}{inv.status === 'draft' && '  (draft)'}</p></div>
      <div className="due"><span className="soft">Amount due</span><strong>{money(inv.status === 'paid' ? 0 : t.total)}</strong>
        <p>{inv.status === 'paid' ? `Paid ${formatDate(inv.paidOn)}` : `Due ${formatDate(inv.due)}`}</p></div>
    </header>
    <section className="parties">
      <Party label="From" name={seller.name} lines={[seller.address, seller.email, seller.phone, seller.taxId]} />
      <Party label="Bill to" name={client?.name} lines={[client?.contact, client?.address, client?.email, client?.taxId]} />
      <Party label="Issued" name={formatDate(inv.issued)} lines={[]} />
    </section>
    <table>
      <thead><tr><th>Description</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead>
      <tbody>{inv.items.map(i => <tr key={i.id}><td>{i.description || <i>New line</i>}</td><td>{i.qty}</td><td>{money(i.rate)}</td><td>{money(lineTotal(i))}</td></tr>)}</tbody>
    </table>
    <dl>
      {(t.discount > 0 || t.tax > 0) && <><dt>Subtotal</dt><dd>{money(t.subtotal)}</dd></>}
      {t.discount > 0 && <><dt>Discount {inv.discountPct}%</dt><dd>-{money(t.discount)}</dd></>}
      {inv.taxPct > 0 && <><dt>{inv.taxLabel || 'Tax'} {inv.taxPct}%</dt><dd>{money(t.tax)}</dd></>}
      <dt className="total">Total</dt><dd className="total">{money(t.total)}</dd>
    </dl>
    {seller.payment && <section><span className="soft">How to pay</span><p>{seller.payment}</p></section>}
    {inv.notes && <section><span className="soft">Notes</span><p>{inv.notes}</p></section>}
  </article>
}
