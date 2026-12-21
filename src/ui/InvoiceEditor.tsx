import { useEffect, useState } from 'react'
import { addDays, formatDate } from '../lib/dates'
import { clientsByUse, emailText, emptyClient, fileName, lastFor, markSent, missing, newItem, parties, repeat, sellerOf, shownStatus, switchSeller } from '../lib/invoice'
import { formatMoney, lineTotal, totals } from '../lib/money'
import { saveFile } from '../lib/storage'
import { COUNTRY, yearOf, yearReport } from '../lib/tax'
import { CURRENCIES, type Currency, type Invoice, type Item } from '../lib/types'
import { putClient, putInvoice, removeInvoice, repeatInvoice, toast, useStore } from '../store'
import { AreaField, Badge, Button, Chip, Field, Fold, IconLink, NumberInput, Rows, TextField, Tile, toneOf } from './kit'
import { Paper } from './Paper'
import { PaymentDialog } from './PaymentDialog'

const TERMS = [0, 7, 14, 30]

export function InvoiceEditor({ inv }: { inv: Invoice }) {
  const { data } = useStore()
  const [view, setView] = useState<'edit' | 'preview'>('edit')
  const [busy, setBusy] = useState(false)
  const [added, setAdded] = useState('')
  const [paying, setPaying] = useState(false)
  const seller = sellerOf(inv, data)
  const { base } = COUNTRY[seller.country]
  const row = inv.payment ? yearReport(seller, data, yearOf(seller.country, inv.paidOn)).rows.find(r => r.inv.id === inv.id) : undefined
  // Loaded ahead, so that saving still counts as part of the tap.
  useEffect(() => { void import('../lib/pdf') }, [])
  const locked = inv.status !== 'draft'
  const todo = locked ? [] : missing(inv, data)
  const client = data.clients.find(c => c.id === inv.clientId)
  const patch = (p: Partial<Invoice>) => putInvoice({ ...inv, ...p })
  const patchItem = (id: string, p: Partial<Item>) => patch({ items: inv.items.map(i => (i.id === id ? { ...i, ...p } : i)) })
  const move = (from: number, by: number) => { const items = [...inv.items]; items.splice(from + by, 0, ...items.splice(from, 1)); patch({ items }) }

  const download = async () => {
    setBusy(true)
    try {
      const { buildPdf } = await import('../lib/pdf')
      const done = await saveFile(fileName(inv), buildPdf(inv, data))
      if (done === 'unavailable') toast('The PDF could not be saved here. Open the app in a desktop browser and try again.')
    } catch { toast('The PDF could not be made. Try again.') } finally { setBusy(false) }
  }
  // Offered only while the draft is still blank.
  const last = !locked && client && !inv.items.some(i => i.description || i.rate) ? lastFor(inv, data) : null
  const fill = () => {
    const { items, currency, discountPct, taxLabel, taxPct, notes, due } = repeat(last!, data)
    patch({ items, currency, discountPct, taxLabel, taxPct, notes, due })
    toast(`Filled in from ${last!.number}`, () => putInvoice(inv))
  }
  const send = () => {
    if (todo.length) {
      setView('edit')
      requestAnimationFrame(() => { const n = document.getElementById('todo'); n?.scrollIntoView({ block: 'center' }); n?.focus({ preventScroll: true }) })
      return
    }
    putInvoice(markSent(inv, data))
    toast(`${inv.number} marked as sent`, () => putInvoice(inv))
  }
  const copyEmail = () => navigator.clipboard.writeText(emailText(inv, data)).then(() => toast('Email text copied'), () => toast('Copying is blocked in this browser'))

  return <>
    {paying && <PaymentDialog inv={inv} onClose={() => setPaying(false)} />}
    <section className="band bar">
      <div className="ttl"><IconLink icon="back" href="#invoices" label="All invoices" /><h1>{inv.number || 'New invoice'} <Badge status={shownStatus(inv)} /></h1></div>
      <div className="actionbar">
        <div className="tot"><span>Total</span><b>{formatMoney(totals(inv).total, inv.currency)}</b></div>
        <Button onClick={download} disabled={busy}>{busy ? 'Making PDF' : <><span className="wide">Download</span>PDF</>}</Button>
        {inv.status === 'draft' && <Button variant="primary" onClick={send}>Mark as sent</Button>}
        {inv.status === 'sent' && <Button variant="primary" onClick={() => setPaying(true)}>Mark as paid</Button>}
        {inv.status === 'paid' && <Button variant="primary" onClick={() => repeatInvoice(inv)}>Repeat</Button>}
      </div>
    </section>

    <div className="wrap">
      <div className="chips switch" role="group" aria-label="View">
        <Chip on={view === 'edit'} onClick={() => setView('edit')}>Edit</Chip>
        <Chip on={view === 'preview'} onClick={() => setView('preview')}>Preview</Chip>
      </div>
      <div className={`editor ${view}`}>
        <div className="form">
          {inv.status === 'paid' && <Tile tone={toneOf(seller.country)}>
            <h2>{inv.payment ? `Credited on ${formatDate(inv.paidOn)}` : 'The exchange rate is missing'}</h2>
            {row ? <Rows rows={[
              ['Received', formatMoney(row.payment.received, inv.currency)],
              inv.currency !== base && [`Rate, ${base} for 1 ${inv.currency}`, row.payment.rate],
              [`Income in ${base}`, <b>{formatMoney(row.base, base)}</b>],
              [seller.country === 'UK' ? 'Tax it adds, estimate' : `Tax, ${row.payment.taxes.map(t => `${t.pct}%`).join(' + ')}`, <b>{formatMoney(row.tax, base)}</b>],
              seller.country === 'UA' && ['Income in GBP', row.gbp === null ? 'No GBP rate yet' : formatMoney(row.gbp, 'GBP')],
            ]} /> : <p>Add the rate for the day the money arrived, so this invoice counts in your summary.</p>}
            <Button onClick={() => setPaying(true)}>{inv.payment ? 'Edit payment' : 'Add the rate'}</Button>
          </Tile>}
          {locked && <Tile><p>{inv.status === 'paid' ? 'This invoice is paid' : 'This invoice was sent'}, so it is locked, with both addresses as they were that day.</p>
            {inv.status === 'sent' && <Button variant="quiet" className="outdent" onClick={() => repeatInvoice(inv)}>Repeat this invoice</Button>}
            <Button variant="quiet" className="outdent" onClick={copyEmail}>Copy email text</Button>
            <Button variant="quiet" className="outdent" onClick={() => { patch({ status: 'draft', paidOn: '', payment: null, frozen: null }); toast(`${inv.number} is a draft again`, () => putInvoice(inv)) }}>Back to draft to edit</Button></Tile>}
          {todo.length > 0 && <Tile id="todo" tabIndex={-1}><p>Before you can send it, add:</p>
            <ul>{todo.map(t => <li key={t}>{t.startsWith('Your') || t.startsWith('How') ? <a href={`#details-${inv.sellerId}`}>{t}</a> : t}</li>)}</ul></Tile>}

          <fieldset disabled={locked}>
            <legend>From</legend>
            <div className="chips pair" role="group" aria-label="Business">{data.sellers.map(x =>
              <Chip key={x.id} disabled={locked} on={inv.sellerId === x.id} onClick={() => inv.sellerId !== x.id && putInvoice(switchSeller(inv, x.id, data))}>{COUNTRY[x.country].label}{x.name && <span className="wide">{x.name}</span>}</Chip>)}</div>
          </fieldset>

          <fieldset disabled={locked}>
            <legend>Client</legend>
            {inv.frozen ? <p><b>{parties(inv, data).client?.name}</b></p> : <>
              <div className="pick">
                <Field label="Bill to">{id => <select id={id} value={client ? inv.clientId : ''} onChange={e => patch({ clientId: e.target.value })}>
                  <option value="">Choose a client</option>{clientsByUse(data).map(c => <option key={c.id} value={c.id}>{c.name || 'Unnamed client'}</option>)}</select>}</Field>
                <Button onClick={() => { const c = emptyClient(); putClient(c); patch({ clientId: c.id }); setAdded(c.id) }}>New client</Button>
              </div>
              {client && client.id === added && <div className="grid">
                <TextField label="Client name" value={client.name} onText={name => putClient({ ...client, name })} />
                <TextField label="Email" type="email" value={client.email} onText={email => putClient({ ...client, email })} />
                <AreaField label="Address" wrap="full" value={client.address} onText={address => putClient({ ...client, address })} />
              </div>}
            </>}
          </fieldset>

          {last && <Tile><p>Same work as last time? {last.number} was {formatMoney(totals(last).total, last.currency)}, {formatDate(last.issued)}.</p>
            <Button onClick={fill}>Repeat it here</Button></Tile>}

          <fieldset disabled={locked}>
            <legend>Work</legend>
            {inv.items.map((i, n) => <div className="item" key={i.id}>
              <AreaField label="Description" wrap="desc" rows={1} value={i.description} onText={description => patchItem(i.id, { description })} />
              <Field label="Qty">{id => <NumberInput id={id} value={i.qty} decimals={3} max={1e6} onValue={qty => patchItem(i.id, { qty })} />}</Field>
              <Field label="Rate">{id => <NumberInput id={id} value={i.rate / 100} max={1e8} onValue={r => patchItem(i.id, { rate: Math.round(r * 100) })} />}</Field>
              <div className="line"><span className="muted">Amount</span><b>{formatMoney(lineTotal(i), inv.currency)}</b></div>
              {!locked && inv.items.length > 1 && <div className="tidy">
                <Button variant="quiet" aria-label={`Move line ${n + 1} up`} disabled={n === 0} onClick={() => move(n, -1)}>Up</Button>
                <Button variant="quiet" aria-label={`Move line ${n + 1} down`} disabled={n === inv.items.length - 1} onClick={() => move(n, 1)}>Down</Button>
                <Button variant="quiet" aria-label={`Remove line ${n + 1}`} onClick={() => { patch({ items: inv.items.filter(x => x.id !== i.id) }); toast('Line removed', () => putInvoice(inv)) }}>Remove</Button>
              </div>}
            </div>)}
            {!locked && <Button onClick={() => patch({ items: [...inv.items, newItem()] })}>Add a line</Button>}
          </fieldset>

          <Fold title="Number and dates" value={inv.due ? `Due ${formatDate(inv.due)}` : 'No due date'} disabled={locked}>
            <div className="grid">
              <TextField label="Invoice number" value={inv.number} onText={number => patch({ number })} />
              <Field label="Currency">{id => <select id={id} value={inv.currency} onChange={e => patch({ currency: e.target.value as Currency })}>{CURRENCIES.map(c => <option key={c}>{c}</option>)}</select>}</Field>
              <TextField label="Issued" type="date" value={inv.issued} onText={issued => patch({ issued })} />
              <TextField label="Due" type="date" value={inv.due} onText={due => patch({ due })} />
            </div>
            <div className="chips" role="group" aria-label="Payment terms">{TERMS.map(t =>
              <Chip key={t} disabled={locked} on={!!inv.issued && inv.due === addDays(inv.issued, t)} onClick={() => patch({ due: addDays(inv.issued, t) })}>{t ? `${t} days` : 'On receipt'}</Chip>)}</div>
          </Fold>

          <Fold title="Discount, tax, notes" value={[inv.discountPct && `${inv.discountPct}% off`, inv.taxPct && `${inv.taxLabel} ${inv.taxPct}%`, inv.notes && 'note added'].filter(Boolean).join(', ') || 'None'} disabled={locked}>
            <div className="grid three">
              <Field label="Discount, %">{id => <NumberInput id={id} max={100} value={inv.discountPct} onValue={discountPct => patch({ discountPct })} />}</Field>
              <TextField label="Tax name" value={inv.taxLabel} onText={taxLabel => patch({ taxLabel })} />
              <Field label="Tax, %" hint="Leave at 0 if you don't charge it">{id => <NumberInput id={id} max={100} value={inv.taxPct} onValue={taxPct => patch({ taxPct })} />}</Field>
            </div>
            <AreaField label="Notes for the client" value={inv.notes} onText={notes => patch({ notes })} />
          </Fold>
          {!locked && <Button variant="danger" className="outdent" onClick={() => { location.hash = 'invoices'; removeInvoice(inv) }}>Delete this draft</Button>}
        </div>
        <div className="preview"><Paper inv={inv} data={data} /><p className="sr" aria-live="polite">Total {formatMoney(totals(inv).total, inv.currency)}</p></div>
      </div>
    </div>
  </>
}
