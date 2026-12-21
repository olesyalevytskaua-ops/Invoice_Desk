import { useState } from 'react'
import { today } from '../lib/dates'
import { nextNumber, upgrade } from '../lib/invoice'
import { saveFile } from '../lib/storage'
import { COUNTRY } from '../lib/tax'
import { CURRENCIES, type Currency, type Data, type Seller } from '../lib/types'
import { putSeller, restore, toast, useStore } from '../store'
import { AreaField, Button, Field, NumberInput, TextField } from './kit'

const isBackup = (d: any) => d && (Array.isArray(d.sellers) || (d.seller && typeof d.seller === 'object')) && Array.isArray(d.clients) && Array.isArray(d.invoices)
  && d.clients.every((c: any) => typeof c?.id === 'string') && d.invoices.every((i: any) => typeof i?.id === 'string' && Array.isArray(i.items) && typeof i.number === 'string')

export function Details({ id }: { id: Seller['id'] }) {
  const { data, where, mode } = useStore()
  const s = data.sellers.find(x => x.id === id)!
  const put = (p: Partial<typeof s>) => putSeller({ ...s, ...p })
  const [found, setFound] = useState<Data | null>(null)
  const backup = async () => {
    const r = await saveFile(`invoice-desk-${today()}.json`, new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    if (r === 'unavailable') toast('The backup could not be saved here.')
  }
  const pick = async (f?: File) => {
    if (!f) return
    try { const d = JSON.parse(await f.text()); if (!isBackup(d)) throw 0; setFound(upgrade(d)) }
    catch { toast('That file is not a backup from this app.') }
  }
  return <>
    <section className="band bar"><h1>My details</h1>
      <div className="chips" role="group" aria-label="Business">{data.sellers.map(x => <a key={x.id} href={`#details-${x.id}`} aria-current={x.id === id ? 'page' : undefined}>{COUNTRY[x.country].label}</a>)}</div></section>
    <section className="wrap narrow form">
      <fieldset><legend>Shown on invoices from {s.country === 'UA' ? 'Ukraine' : 'the UK'}</legend><div className="grid">
        <TextField label="Your name or business name" hint={s.country === 'UA' ? 'In English letters, as your bank shows it to clients abroad' : undefined} autoComplete="name" value={s.name} onText={name => put({ name })} />
        <TextField label="Email" type="email" autoComplete="email" value={s.email} onText={email => put({ email })} />
        <TextField label="Phone" type="tel" autoComplete="tel" value={s.phone} onText={phone => put({ phone })} />
        <TextField label="Tax or company number" hint="Printed exactly as you type it" value={s.taxId} onText={taxId => put({ taxId })} />
        <AreaField label="Address" wrap="full" value={s.address} onText={address => put({ address })} />
        <AreaField label="How to pay you" wrap="full" rows={5} autoComplete="off" hint="Bank, account name, sort code and account number, or IBAN and SWIFT" value={s.payment} onText={payment => put({ payment })} />
      </div></fieldset>
      <fieldset><legend>For new invoices</legend><div className="grid three">
        <TextField label="Number starts with" hint={`Next one: ${nextNumber(s.prefix, data.invoices)}`} value={s.prefix} onText={prefix => put({ prefix })} />
        <Field label="Days to pay">{fid => <NumberInput id={fid} value={s.terms} decimals={0} max={365} onValue={terms => put({ terms })} />}</Field>
        <Field label="Currency">{fid => <select id={fid} value={s.currency} onChange={e => put({ currency: e.target.value as Currency })}>{CURRENCIES.map(c => <option key={c}>{c}</option>)}</select>}</Field>
      </div></fieldset>
      <fieldset><legend>Tax</legend>
        {s.country === 'UA' ? <>
          <div className="grid">{s.taxes.map((t, i) => <Field key={t.name} label={`${t.name}, %`}>{fid => <NumberInput id={fid} value={t.pct} max={100} onValue={pct => put({ taxes: s.taxes.map((x, j) => (j === i ? { ...x, pct } : x)) })} />}</Field>)}</div>
          <p className="soft">Set for group 3 without VAT. A new percentage applies to payments you record from now on. The fixed monthly social contribution (ESV) is not included.</p>
        </> : <p className="soft">Estimated as for a sole trader in England: Income Tax and Class 4 National Insurance at 2026/27 rates, on this income alone. Expenses and any other income are not counted, so your real bill can be lower or higher.</p>}
      </fieldset>
      <fieldset><legend>Backup</legend>
        <p className="soft">{mode === 'sample' ? 'Sample data is not saved anywhere.' : where === 'account' ? 'Your invoices are saved to your private space on this page.' : 'Your invoices are saved in this browser only. Clearing its data deletes them, so keep a backup.'}</p>
        <div className="acts"><Button onClick={backup}>Download backup</Button>
          <label className="btn secondary">Restore from file<input id="restore" className="sr" type="file" accept=".json,application/json" onChange={e => { void pick(e.target.files?.[0]); e.target.value = '' }} /></label></div>
        {found && <div className="note"><p>The file has {found.invoices.length} invoices and {found.clients.length} clients. Restoring replaces your details and any items with the same id, and keeps the rest.</p>
          <div className="acts"><Button variant="quiet" onClick={() => setFound(null)}>Cancel</Button><Button variant="primary" onClick={() => { restore(found); setFound(null); toast('Backup restored') }}>Restore</Button></div></div>}
      </fieldset>
    </section>
  </>
}
