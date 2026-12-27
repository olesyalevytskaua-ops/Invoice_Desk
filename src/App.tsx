import { useEffect, useState } from 'react'
import { newInvoice } from './lib/invoice'
import { closeToast, flush, getData, putInvoice, start, startOwn, useStore } from './store'
import { Calendar } from './ui/Calendar'
import { Clients } from './ui/Clients'
import { DesignSystem } from './ui/DesignSystem'
import { Details } from './ui/Details'
import { InvoiceEditor } from './ui/InvoiceEditor'
import { InvoiceList } from './ui/InvoiceList'
import { Summary } from './ui/Summary'
import { Icon } from './ui/icons'
import { Button, Toast } from './ui/kit'

const read = () => location.hash.slice(1) || 'invoices'
function useRoute() {
  // `go` is the side a screen comes from: an invoice from the right, the way back from the left, the rest from below.
  const [at, setAt] = useState<{ route: string; go?: 'in' | 'out' }>(() => ({ route: read() }))
  useEffect(() => { const deep = (r: string) => r.startsWith('invoice-'); const f = () => { setAt(was => { const route = read(); return { route, go: deep(route) === deep(was.route) ? undefined : deep(route) ? 'in' : 'out' } }); scrollTo(0, 0) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  return at
}

export function App() {
  const { phase, mode, save, data, toast } = useStore()
  const { route, go } = useRoute()
  useEffect(() => { void start() }, [])
  const create = () => { const i = newInvoice(getData()); putInvoice(i); location.hash = `invoice-${i.id}` }
  const inv = route.startsWith('invoice-') ? data.invoices.find(i => i.id === route.slice(8)) : undefined
  const [head, sub] = route.split('-')
  const page = route === 'design-system' || route === 'clients' || route === 'calendar' ? route : head === 'details' || head === 'summary' ? head : 'invoices'
  const sellerId = sub === 'uk' ? 'uk' as const : 'me' as const

  const tab = (k: 'invoices' | 'clients' | 'summary' | 'details', label: string) =>
    <a href={`#${k}`} aria-current={page === k && !inv ? 'page' : undefined}><Icon name={k} />{label}</a>

  return <div className={inv ? 'app editing' : 'app'}>
    <nav className="top" aria-label="Main">
      <a className="logo" href="#invoices">Invoice desk</a>
      <div className="links">{([['invoices', 'Invoices'], ['clients', 'Clients'], ['summary', 'Summary'], ['calendar', 'Tax calendar'], ['details', 'My details']] as const).map(([k, l]) =>
        <a key={k} href={`#${k}`} aria-current={page === k ? 'page' : undefined}>{l}</a>)}</div>
      <span className="save" role="status">{phase === 'ready' && mode === 'own' && (save === 'failed'
        ? <>Not saved <Button variant="quiet" onClick={() => void flush()}>Try again</Button></> : save === 'saving' ? 'Saving' : 'Saved')}</span>
      <Button variant="primary" onClick={create} disabled={phase !== 'ready'}>New invoice</Button>
    </nav>
    {phase === 'ready' && mode === 'sample' && <div className="sample"><p>Sample data. Nothing is saved.</p>
      <Button variant="quiet" onClick={() => { startOwn(); location.hash = 'details' }}>Start with my own</Button></div>}
    <main data-go={go}>
      {phase === 'loading' && <p className="wrap state" role="status">Opening your invoices</p>}
      {phase === 'error' && <div className="wrap state empty"><h2>Your invoices can't be reached right now</h2><p>Nothing is lost. Check the connection and try again.</p><Button variant="primary" onClick={() => void start()}>Try again</Button></div>}
      {phase === 'ready' && (inv ? <InvoiceEditor key={inv.id} inv={inv} /> : page === 'clients' ? <Clients key={mode} /> : page === 'summary' ? <Summary key={sellerId} id={sellerId} /> : page === 'details' ? <Details key={mode + sellerId} id={sellerId} /> : page === 'calendar' ? <Calendar /> : page === 'design-system' ? <DesignSystem /> : <InvoiceList onNew={create} />)}
    </main>
    {!inv && <nav className="tabs" aria-label="Main, bottom">
      {tab('invoices', 'Invoices')}{tab('clients', 'Clients')}
      <button type="button" onClick={create} disabled={phase !== 'ready'}><i><Icon name="plus" /></i>New</button>
      {tab('summary', 'Summary')}{tab('details', 'Details')}
    </nav>}
    <Toast toast={toast} onUndo={() => { toast?.undo?.(); closeToast() }} />
  </div>
}
