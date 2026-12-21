import { useSyncExternalStore } from 'react'
import { emptyData, repeat, upgrade } from './lib/invoice'
import { sampleData } from './lib/sample'
import { openStorage, type Kind, type Storage } from './lib/storage'
import type { Client, Data, Invoice, Seller } from './lib/types'

export interface Toast { text: string; undo?: () => void }
interface State {
  phase: 'loading' | 'ready' | 'error'
  /** Sample data is never saved. */
  mode: 'sample' | 'own'
  where: Storage['where']
  save: 'saved' | 'saving' | 'failed'
  data: Data
  toast: Toast | null
}

let state: State = { phase: 'loading', mode: 'sample', where: 'browser', save: 'saved', data: emptyData(), toast: null }
const listeners = new Set<() => void>()
const set = (patch: Partial<State>) => { state = { ...state, ...patch }; listeners.forEach(l => l()) }

export const useStore = () => useSyncExternalStore(l => (listeners.add(l), () => listeners.delete(l)), () => state)
export const getData = () => state.data

/* ---- saving: the latest version of each document, one write at a time ---- */
let storage: Storage | null = null
let timer = 0
let writing: Promise<void> | null = null
const pending = new Map<string, { kind: Kind; id: string; doc: Seller | Client | Invoice | null }>()

function queue(kind: Kind, id: string, doc: Seller | Client | Invoice | null) {
  if (state.mode === 'sample') return
  pending.set(`${kind}/${id}`, { kind, id, doc })
  set({ save: 'saving' })
  clearTimeout(timer)
  timer = window.setTimeout(flush, 500)
}

export function flush(): Promise<void> {
  clearTimeout(timer)
  return (writing ??= (async () => {
    try {
      while (pending.size && storage) {
        const [key, job] = pending.entries().next().value!
        await storage.save(job.kind, job.id, job.doc)
        if (pending.get(key) === job) pending.delete(key)
      }
      set({ save: 'saved' })
    } catch { set({ save: 'failed' }) } finally { writing = null }
  })())
}
addEventListener('pagehide', () => void flush())
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && pending.size) void flush() })

/* ---- actions ---- */
interface HotState { sample?: Data }
type Hot = { ready?(f: (d: HotState) => void): void; snapshot?(f: () => HotState): void }

export async function start() {
  const hot = (window as unknown as { claude?: { hot?: Hot } }).claude?.hot
  hot?.snapshot?.(() => (state.mode === 'sample' && state.phase === 'ready' ? { sample: state.data } : {}))
  let kept: HotState = {}
  hot?.ready?.(d => {
    kept = d ?? {}
    if (state.mode === 'sample' && state.phase === 'ready' && kept.sample) set({ data: upgrade(kept.sample) })
  })
  set({ phase: 'loading' })
  try {
    storage = await openStorage()
    const data = await storage.load()
    set({ phase: 'ready', where: storage.where, mode: data ? 'own' : 'sample', data: data ?? (kept.sample ? upgrade(kept.sample) : sampleData()) })
  } catch { set({ phase: 'error' }) }
}

export function startOwn() {
  set({ mode: 'own', data: emptyData() })
  state.data.sellers.forEach(x => queue('seller', x.id, x))
}

export function putSeller(x: Seller) { set({ data: { ...state.data, sellers: state.data.sellers.map(s => (s.id === x.id ? x : s)) } }); queue('seller', x.id, x) }

const upsert = <T extends { id: string }>(list: T[], x: T) => list.some(i => i.id === x.id) ? list.map(i => (i.id === x.id ? x : i)) : [...list, x]

export function putClient(c: Client) { set({ data: { ...state.data, clients: upsert(state.data.clients, c) } }); queue('clients', c.id, c) }
export function putInvoice(i: Invoice) { set({ data: { ...state.data, invoices: upsert(state.data.invoices, i) } }); queue('invoices', i.id, i) }

/** Makes the same invoice again as a new draft and opens it. */
export function repeatInvoice(inv: Invoice) {
  // The client may have been deleted since: the sent invoice still knows them.
  if (inv.frozen && !state.data.clients.some(c => c.id === inv.clientId)) putClient(inv.frozen.client)
  const next = repeat(inv, state.data)
  putInvoice(next)
  location.hash = `invoice-${next.id}`
  toast(`${next.number} is a copy of ${inv.number}`, () => { location.hash = `invoice-${inv.id}`; removeInvoice(next); closeToast() })
}

let toastTimer = 0
export function toast(text: string, undo?: () => void) {
  clearTimeout(toastTimer)
  set({ toast: { text, undo } })
  toastTimer = window.setTimeout(() => set({ toast: null }), undo ? 8000 : 4000)
}
export const closeToast = () => set({ toast: null })

export function removeInvoice(i: Invoice) {
  set({ data: { ...state.data, invoices: state.data.invoices.filter(x => x.id !== i.id) } })
  queue('invoices', i.id, null)
  toast(`${i.number || 'Draft'} deleted`, () => putInvoice(i))
}
export function removeClient(c: Client) {
  set({ data: { ...state.data, clients: state.data.clients.filter(x => x.id !== c.id) } })
  queue('clients', c.id, null)
  toast(`${c.name || 'Client'} deleted`, () => putClient(c))
}

/** Adds everything from a backup. Items with the same id are replaced, nothing is removed. */
export function restore(d: Data) {
  if (state.mode === 'sample') startOwn()
  d.sellers.forEach(putSeller)
  d.clients.forEach(putClient)
  d.invoices.forEach(putInvoice)
}
