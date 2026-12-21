import { useState } from 'react'
import { daysBetween, formatDate, today } from '../lib/dates'
import { duplicate, parties, sellerOf, shownStatus } from '../lib/invoice'
import { formatMoney, totals } from '../lib/money'
import { COUNTRY, needsRate, yearOf, yearReport } from '../lib/tax'
import { CURRENCIES, type Invoice, type Seller, type ShownStatus } from '../lib/types'
import { putInvoice, useStore } from '../store'
import { Icon } from './icons'
import { Badge, Button } from './kit'
import { PaymentDialog } from './PaymentDialog'

const FILTERS = ['all', 'draft', 'sent', 'overdue', 'paid'] as const
const LABEL = { all: 'All', draft: 'Draft', sent: 'Sent', overdue: 'Overdue', paid: 'Paid' }
type SortKey = 'issued' | 'number' | 'client' | 'due' | 'total'

export function InvoiceList({ onNew }: { onNew: () => void }) {
  const { data } = useStore()
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('all')
  const [from, setFrom] = useState<Seller['id'] | 'all'>('all')
  const [paying, setPaying] = useState<Invoice | null>(null)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'issued', dir: -1 })
  const day = today()

  const every = data.invoices.map(inv => ({ inv, seller: COUNTRY[sellerOf(inv, data).country].label, status: shownStatus(inv, day), client: parties(inv, data).client?.name ?? '', total: totals(inv).total }))
  const rows = every.filter(r => from === 'all' || r.inv.sellerId === from)
  // Different currencies are never added together.
  const sum = (test: (r: (typeof every)[number]) => boolean) =>
    CURRENCIES.map(c => ({ c, n: every.filter(r => r.inv.currency === c && test(r)).reduce((a, r) => a + r.total, 0) })).filter(x => x.n > 0)
      .map(x => formatMoney(x.n, x.c))
  const boards = data.sellers.map(s => {
    const { label, base } = COUNTRY[s.country]
    const year = yearOf(s.country, day)
    const mine = (r: (typeof every)[number]) => r.inv.sellerId === s.id
    return {
      s, label, base, year, r: yearReport(s, data, year),
      invoiced: sum(r => mine(r) && r.status !== 'draft' && r.inv.issued >= year.start && r.inv.issued <= year.end),
      waiting: sum(r => mine(r) && (r.status === 'sent' || r.status === 'overdue')),
      late: sum(r => mine(r) && r.status === 'overdue'),
      noRate: every.filter(r => mine(r) && needsRate(r.inv)).length,
    }
  })

  const q = query.trim().toLowerCase()
  const shown = rows
    .filter(r => (filter === 'all' || r.status === filter) && (!q || `${r.inv.number} ${r.client} ${r.inv.items.map(i => i.description).join(' ')}`.toLowerCase().includes(q)))
    .sort((a, b) => sort.dir * (sort.key === 'total' ? a.total - b.total : sort.key === 'client' ? a.client.localeCompare(b.client) : a.inv[sort.key].localeCompare(b.inv[sort.key], undefined, { numeric: true }) || a.inv.number.localeCompare(b.inv.number)))

  const Head = ({ k, children, end }: { k: SortKey; children: string; end?: boolean }) =>
    <th className={end ? 'end' : ''} aria-sort={sort.key === k ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined}>
      <button type="button" className="sort" onClick={() => setSort(s => ({ key: k, dir: s.key === k ? (-s.dir as 1 | -1) : 1 }))}>{children}<span aria-hidden="true">{sort.key === k ? (sort.dir === 1 ? '↑' : '↓') : ''}</span></button>
    </th>

  const when = (inv: Invoice, s: ShownStatus) => {
    if (s === 'paid') return `Paid ${formatDate(inv.paidOn)}`
    if (s === 'draft' || !inv.due) return formatDate(inv.due)
    const n = daysBetween(day, inv.due)
    const days = (x: number) => `${x} day${x === 1 ? '' : 's'}`
    return n < 0 ? `${days(-n)} late` : n === 0 ? 'Due today' : `In ${days(n)}`
  }

  return <>
    {paying && <PaymentDialog inv={paying} onClose={() => setPaying(null)} />}
    <section className="band boards">
      <h1>Invoices</h1>
      <div className="two">{boards.map(b => <section key={b.s.id} className={b.s.country} aria-labelledby={`b-${b.s.id}`}>
        <header><div><h2 id={`b-${b.s.id}`}>{b.label}</h2><span>since {formatDate(b.year.start)}</span></div>
          <a className="round" href={`#summary-${b.s.id}`} aria-label={`${b.label} summary`}><Icon name="arrow" /></a></header>
        <strong>{formatMoney(b.r.received, b.base)}</strong>
        <p>Received{b.s.country === 'UA' && b.r.received > 0 && `, ${formatMoney(b.r.gbp, 'GBP')}${b.r.gbpMissing ? ' and some rates missing' : ''}`}</p>
        <dl>
          <div className="key"><dt>{b.s.country === 'UK' ? 'Tax, estimate' : 'Tax'}</dt><dd>{formatMoney(b.r.tax, b.base)}</dd></div>
          <div><dt>Invoiced</dt><dd>{b.invoiced.length ? b.invoiced.map(x => <span key={x}>{x}</span>) : 'None'}</dd></div>
          <div><dt>Unpaid</dt><dd>{b.waiting.length ? b.waiting.map(x => <span key={x}>{x}</span>) : 'None'}{b.late.length > 0 && <em>{b.late.join(', ') === b.waiting.join(', ') ? 'Overdue' : `${b.late.join(', ')} overdue`}</em>}</dd></div>
        </dl>
        {b.noRate > 0 && <p className="fix"><a href={`#summary-${b.s.id}`}>{b.noRate === 1 ? '1 paid invoice needs' : `${b.noRate} paid invoices need`} an exchange rate</a></p>}
      </section>)}</div>
    </section>
    <section className="wrap">
      {!data.invoices.length
        ? <div className="empty"><h2>No invoices yet</h2><p>Your first one takes about a minute. Name, address and bank details are filled in once, in My details.</p><Button variant="primary" onClick={onNew}>New invoice</Button></div>
        : <>
          <div className="tools">
            <div className="chips" role="group" aria-label="Filter by status">{FILTERS.map(f =>
              <button type="button" key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>{LABEL[f]} <span>{f === 'all' ? rows.length : rows.filter(r => r.status === f).length}</span></button>)}</div>
            <select id="from" aria-label="Business" value={from} onChange={e => setFrom(e.target.value as typeof from)}><option value="all">Both</option>{data.sellers.map(x => <option key={x.id} value={x.id}>{COUNTRY[x.country].label}</option>)}</select>
            <input id="search" type="search" placeholder="Search number, client or work" aria-label="Search invoices" value={query} onChange={e => setQuery(e.target.value)} />
          </div>
          <table className="list">
            <thead><tr><Head k="number">Number</Head><Head k="client">Client</Head><th>Status</th><Head k="issued">Issued</Head><Head k="due">Due</Head><Head k="total" end>Total</Head><th><span className="sr">Actions</span></th></tr></thead>
            <tbody>{shown.map(({ inv, status, client, total, seller }) => <tr key={inv.id}>
              <td className="num"><a href={`#invoice-${inv.id}`}>{inv.number || 'No number'}</a></td>
              <td className="who">{client || <span className="soft">No client yet</span>}<small className={`tag ${sellerOf(inv, data).country}`}>{seller}</small></td>
              <td className="st"><Badge status={status} /></td>
              <td className="iss">{formatDate(inv.issued)}</td>
              <td className={`when ${status}`} title={formatDate(inv.due)}>{when(inv, status)}</td>
              <td className="sum end">{formatMoney(total, inv.currency)}</td>
              <td className="act end">{status === 'sent' || status === 'overdue'
                ? <Button variant="quiet" aria-label={`Mark ${inv.number} as paid`} onClick={() => setPaying(inv)}>Mark paid</Button>
                : <Button variant="quiet" className="wide" aria-label={`Duplicate ${inv.number}`} onClick={() => { const copy = duplicate(inv, data); putInvoice(copy); location.hash = `invoice-${copy.id}` }}>Duplicate</Button>}</td>
            </tr>)}</tbody>
          </table>
          {!shown.length && <p className="none">Nothing matches. <Button variant="quiet" onClick={() => { setFilter('all'); setFrom('all'); setQuery('') }}>Show all invoices</Button></p>}
        </>}
    </section>
  </>
}
