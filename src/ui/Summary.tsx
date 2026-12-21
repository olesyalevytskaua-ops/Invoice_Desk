import { useState } from 'react'
import { formatDate, today } from '../lib/dates'
import { parties } from '../lib/invoice'
import { formatMoney } from '../lib/money'
import { saveFile } from '../lib/storage'
import { COUNTRY, needsRate, report, toCsv, yearFrom, yearOf, yearReport } from '../lib/tax'
import type { Seller } from '../lib/types'
import { toast, useStore } from '../store'
import { Button, Field } from './kit'

export function Summary({ id }: { id: Seller['id'] }) {
  const { data } = useStore()
  const seller = data.sellers.find(s => s.id === id)!
  const { country } = seller
  const { base, label } = COUNTRY[country]
  const now = yearOf(country, today())
  const [start, setStart] = useState(now.start)
  const mine = data.invoices.filter(i => i.sellerId === id)
  const years = [...new Set([now.start, ...mine.filter(i => i.paidOn).map(i => yearOf(country, i.paidOn).start)])].sort().reverse()
  const year = yearFrom(country, Number(start.slice(0, 4)))
  const r = yearReport(seller, data, year)
  const money = (n: number) => formatMoney(n, base)
  const missing = mine.filter(needsRate)
  const client = (i: (typeof mine)[number]) => parties(i, data).client?.name ?? ''
  const quarters = country === 'UA' ? [0, 1, 2, 3].map(q => ({ name: `Q${q + 1}`, months: ['Jan to Mar', 'Apr to Jun', 'Jul to Sep', 'Oct to Dec'][q], r: report('UA', r.rows.filter(x => Math.floor((Number(x.day.slice(5, 7)) - 1) / 3) === q).map(x => x.inv)) })) : []
  const csv = async () => {
    const done = await saveFile(`${label}-income-${year.label.replace('/', '-')}.csv`, new Blob([toCsv(country, r, client)], { type: 'text/csv' }))
    if (done === 'unavailable') toast('The file could not be saved here.')
  }

  return <>
    <section className="band figures">
      <div className="bar"><h1>Summary</h1>
        <div className="chips" role="group" aria-label="Business">{data.sellers.map(s => <a key={s.id} href={`#summary-${s.id}`} aria-current={s.id === id ? 'page' : undefined}>{COUNTRY[s.country].label}</a>)}</div></div>
      <div className="row">
        <div className={country}><span>Received</span><strong>{money(r.received)}</strong>{country === 'UA' && <span>{formatMoney(r.gbp, 'GBP')}{r.gbpMissing && ', some rates missing'}</span>}</div>
        <div className="key"><span>{country === 'UK' ? 'Tax, estimate' : 'Tax'}</span><strong>{money(r.tax)}</strong></div>
        <div><span>Left after tax</span><strong>{money(r.received - r.tax)}</strong></div>
      </div>
    </section>
    <section className="wrap report">
      <div className="tools"><Field label="Tax year">{fid => <select id={fid} value={start} onChange={e => setStart(e.target.value)}>{years.map(s => <option key={s} value={s}>{yearFrom(country, Number(s.slice(0, 4))).label}, from {formatDate(s)}</option>)}</select>}</Field>
        <Button onClick={csv} disabled={!r.rows.length}>Download for accountant (CSV)</Button></div>
      {missing.length > 0 && <div className="note"><p>Not counted yet, because the exchange rate is missing:</p><ul>{missing.map(i => <li key={i.id}><a href={`#invoice-${i.id}`}>{i.number}</a></li>)}</ul></div>}

      {country === 'UA' ? <section><h2>By quarter</h2><div className="scroll"><table className="nums">
        <thead><tr><th>Quarter</th><th>Received</th>{r.taxes.map(t => <th key={t.name}>{t.name}</th>)}<th>Tax in total</th></tr></thead>
        <tbody>{quarters.map(q => <tr key={q.name}><td><b>{q.name}</b> <span className="soft">{q.months}</span></td><td data-l="Received">{money(q.r.received)}</td>
          {r.taxes.map(t => <td key={t.name} data-l={t.name}>{money(q.r.taxes.find(x => x.name === t.name)?.amount ?? 0)}</td>)}<td data-l="Tax in total"><b>{money(q.r.tax)}</b></td></tr>)}</tbody></table></div>
        <p className="soft">The fixed social contribution (ESV) is not included.</p></section>
        : <section><h2>How the tax adds up</h2><dl className="sum-up">{r.taxes.map(t => <div key={t.name}><dt>{t.name}</dt><dd>{money(t.amount)}</dd></div>)}</dl>
          <p className="soft">The first £12,570 of the year is free of both. This is an estimate for a sole trader at 2026/27 rates on this income alone, without your expenses or other income.</p></section>}

      <section><h2>Payments</h2>{r.rows.length ? <div className="scroll"><table className="nums">
        <thead><tr><th>Credited</th><th>Invoice</th><th>Client</th><th>Received</th><th>Rate</th><th>In {base}</th><th>Tax</th>{country === 'UA' && <th>In GBP</th>}</tr></thead>
        <tbody>{[...r.rows].reverse().map(x => <tr key={x.inv.id}><td data-l="Credited">{formatDate(x.day)}</td><td data-l="Invoice"><a href={`#invoice-${x.inv.id}`}>{x.inv.number}</a></td><td data-l="Client">{client(x.inv)}</td>
          <td data-l="Received">{formatMoney(x.payment.received, x.inv.currency)}</td><td data-l="Rate">{x.inv.currency === base ? '' : x.payment.rate}</td><td data-l={`In ${base}`}><b>{money(x.base)}</b></td><td data-l="Tax">{money(x.tax)}</td>{country === 'UA' && <td data-l="In GBP">{x.gbp === null ? 'No rate' : formatMoney(x.gbp, 'GBP')}</td>}</tr>)}</tbody></table></div>
        : <p className="soft">No payments in this tax year yet. Mark an invoice as paid and it appears here.</p>}</section>
    </section>
  </>
}
