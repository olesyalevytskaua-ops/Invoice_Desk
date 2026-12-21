import { useEffect, useRef, useState } from 'react'
import { today } from '../lib/dates'
import { sellerOf } from '../lib/invoice'
import { formatMoney, totals } from '../lib/money'
import { HMRC_URL, nbuRate, nbuUrl } from '../lib/rates'
import { host } from '../lib/storage'
import { COUNTRY, yearOf, yearReport } from '../lib/tax'
import type { Invoice } from '../lib/types'
import { putInvoice, toast, useStore } from '../store'
import { Button, Field, NumberInput, TextField } from './kit'

/** Records money that arrived: the day, the amount, and that day's exchange rate. */
export function PaymentDialog({ inv, onClose }: { inv: Invoice; onClose: () => void }) {
  const { data } = useStore()
  const ref = useRef<HTMLDialogElement>(null)
  const seller = sellerOf(inv, data)
  const ua = seller.country === 'UA'
  const { base } = COUNTRY[seller.country]
  const same = inv.currency === base
  const [day, setDay] = useState(inv.paidOn || today())
  const [received, setReceived] = useState(inv.payment?.received ?? totals(inv).total)
  const [rate, setRate] = useState(same ? 1 : inv.payment?.rate ?? 0)
  const [gbpRate, setGbpRate] = useState(inv.payment?.gbpRate ?? 0)
  const [look, setLook] = useState<'idle' | 'busy' | 'done' | 'failed'>('idle')
  const askGbp = ua && inv.currency !== 'GBP'
  // The hosted artifact may not contact other sites, so there the rate is typed in.
  const online = !host()?.use
  const run = useRef(0)

  useEffect(() => { ref.current?.showModal(); document.getElementById('pay-title')?.focus() }, [])

  const find = async (d: string) => {
    const mine = ++run.current
    if (!online || !d || (same && !askGbp)) return
    setLook('busy')
    try {
      const [own, gbp] = await Promise.all([nbuRate(inv.currency, d), nbuRate('GBP', d)])
      if (mine !== run.current) return
      if (!same) setRate(ua ? own : Math.round((own / gbp) * 1e6) / 1e6)
      if (ua) setGbpRate(gbp)
      setLook('done')
    } catch { if (mine === run.current) setLook('failed') }
  }
  useEffect(() => { if (!inv.payment) void find(day); return () => { run.current++ } }, []) // eslint-disable-line
  const typed = (set: (n: number) => void) => (n: number) => { run.current++; setLook('idle'); set(n) }

  const ready = !!day && day <= today() && received > 0 && rate > 0
  const next: Invoice = { ...inv, status: 'paid', paidOn: day, payment: { received, rate, gbpRate: ua && inv.currency === 'GBP' ? rate : gbpRate, taxes: inv.payment?.taxes ?? seller.taxes } }
  const year = day ? yearOf(seller.country, day) : null
  const all = year && ready ? yearReport(seller, { ...data, invoices: data.invoices.map(i => (i.id === inv.id ? next : i)) }, year) : null
  const row = all?.rows.find(r => r.inv.id === inv.id)
  const money = (n: number) => formatMoney(n, base)

  return <dialog ref={ref} aria-labelledby="pay-title" onClose={onClose}>
    <form onSubmit={e => { e.preventDefault(); if (!ready) return; putInvoice(next); toast(`${inv.number} is paid, ${money(row!.base)}`, () => putInvoice(inv)); ref.current?.close() }}>
      <h2 id="pay-title" tabIndex={-1}>Payment for {inv.number}</h2>
      <div className="grid">
        <TextField label="Credited to your account on" type="date" max={today()} value={day} onText={d => { setDay(d); if (!same) setRate(0); setGbpRate(0); void find(d) }} />
        <Field label={`Amount received, ${inv.currency}`}>{id => <NumberInput id={id} value={received / 100} onValue={n => setReceived(Math.round(n * 100))} />}</Field>
        {!same && <Field label={`${base} for 1 ${inv.currency}`}>{id => <NumberInput id={id} value={rate} decimals={6} max={1e6} onValue={typed(setRate)} />}</Field>}
        {askGbp && <Field label="UAH for 1 GBP">{id => <NumberInput id={id} value={gbpRate} decimals={6} max={1e6} onValue={typed(setGbpRate)} />}</Field>}
      </div>
      {(!same || askGbp) && day && <p className="soft" role="status">
        {look === 'busy' ? 'Getting the official rate for this day' : look === 'done' ? (ua ? 'National Bank of Ukraine rate for this day.' : 'Worked out from National Bank of Ukraine rates for this day. You can type another one.')
          : <>{look === 'failed' && 'The rate did not load. '}{ua
            ? <>Copy "rate" for this day from the National Bank: {!same && <a href={nbuUrl(inv.currency, day)} target="_blank" rel="noreferrer">{inv.currency}</a>}{!same && askGbp && ', '}{askGbp && <a href={nbuUrl('GBP', day)} target="_blank" rel="noreferrer">GBP</a>}.</>
            : <>Use your bank's rate or the <a href={HMRC_URL} target="_blank" rel="noreferrer">HMRC exchange rates</a>.</>}</>}
        {online && look !== 'busy' && look !== 'done' && <Button variant="quiet" onClick={() => void find(day)}>Get the rate</Button>}
      </p>}
      <div className="result" aria-live="polite">
        {row && all ? <dl>
          <dt>Income in {base}</dt><dd className="big">{money(row.base)}</dd>
          {ua && <><dt>In pounds</dt><dd>{row.gbp === null ? 'Add the GBP rate' : formatMoney(row.gbp, 'GBP')}</dd></>}
          <dt>{ua ? `Tax, ${row.payment.taxes.map(t => `${t.name.toLowerCase()} ${t.pct}%`).join(' and ')}` : 'Tax it adds this year, estimate'}</dt>
          <dd className="big">{money(row.tax)}</dd>
          {ua && row.gbp !== null && <><dt>Tax in pounds</dt><dd>{formatMoney(inv.currency === 'GBP' ? Math.round(row.tax / row.payment.rate) : Math.round(row.tax / row.payment.gbpRate), 'GBP')}</dd></>}
        </dl> : <p>{day > today() ? 'The date is in the future.' : 'Fill in the rate to see your income and tax.'}</p>}
      </div>
      <div className="acts end"><Button onClick={() => ref.current?.close()}>Cancel</Button><Button variant="primary" type="submit" disabled={!ready}>Save payment</Button></div>
    </form>
  </dialog>
}
