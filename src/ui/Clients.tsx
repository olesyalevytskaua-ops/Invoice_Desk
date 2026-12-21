import { useState } from 'react'
import { emptyClient } from '../lib/invoice'
import { putClient, removeClient, useStore } from '../store'
import { AreaField, Button, TextField } from './kit'

export function Clients() {
  const { data } = useStore()
  const [open, setOpen] = useState(data.clients[0]?.id ?? '')
  const c = data.clients.find(x => x.id === open)
  const count = (id: string) => data.invoices.filter(i => i.clientId === id).length
  const add = () => { const n = emptyClient(); putClient(n); setOpen(n.id) }
  return <>
    <section className="band bar"><h1>Clients</h1><div className="acts"><Button variant="primary" onClick={add}>New client</Button></div></section>
    <section className="wrap">
      {!data.clients.length ? <div className="empty"><h2>No clients yet</h2><p>Add one here, or while you write an invoice.</p></div> :
        <div className="split">
          <ul className="names">{data.clients.map(x => <li key={x.id}><button type="button" aria-pressed={x.id === open} onClick={() => setOpen(x.id)}>
            <b>{x.name || 'Unnamed client'}</b><span>{count(x.id)} invoice{count(x.id) === 1 ? '' : 's'}</span></button></li>)}</ul>
          {c ? <div className="form" key={c.id}><fieldset>
            <legend>{c.name || 'New client'}</legend>
            <div className="grid">
              <TextField label="Company or full name" value={c.name} onText={name => putClient({ ...c, name })} />
              <TextField label="Contact person" value={c.contact} onText={contact => putClient({ ...c, contact })} />
              <TextField label="Email" type="email" value={c.email} onText={email => putClient({ ...c, email })} />
              <TextField label="Tax or company number" value={c.taxId} onText={taxId => putClient({ ...c, taxId })} />
              <AreaField label="Address" wrap="full" value={c.address} onText={address => putClient({ ...c, address })} />
            </div></fieldset>
            <Button variant="quiet" className="del" onClick={() => { removeClient(c); setOpen(data.clients.find(x => x.id !== c.id)?.id ?? '') }}>Delete this client</Button>
            <small className="soft">Invoices you already sent keep the client's details as they were.</small>
          </div> : <p className="soft">Choose a client from the list.</p>}
        </div>}
    </section>
  </>
}
