import { upgrade } from './invoice'
import type { Client, Data, Invoice, Seller } from './types'

export type Kind = 'seller' | 'clients' | 'invoices'
type Doc = Seller | Client | Invoice

/** One document per client and per invoice, so saving one never overwrites another. */
export interface Storage {
  where: 'account' | 'browser'
  load(): Promise<Data | null>
  save(kind: Kind, id: string, doc: Doc | null): Promise<void>
}

const assemble = (seller: Seller[], clients: Client[], invoices: Invoice[]): Data | null =>
  seller.length || clients.length || invoices.length
    ? upgrade({ sellers: seller, clients, invoices })
    : null

const KEY = 'invoice-desk:'
export const browserStorage: Storage = {
  where: 'browser',
  async load() {
    const read = <T,>(kind: Kind) =>
      Object.keys(localStorage).filter(k => k.startsWith(`${KEY}${kind}:`)).map(k => JSON.parse(localStorage.getItem(k)!) as T)
    return assemble(read<Seller>('seller'), read<Client>('clients'), read<Invoice>('invoices'))
  },
  async save(kind, id, doc) {
    const key = `${KEY}${kind}:${id}`
    if (doc) localStorage.setItem(key, JSON.stringify(doc))
    else localStorage.removeItem(key)
  },
}

/* When the app runs as a Claude artifact, data lives in the viewer's own private space there. */
interface Snap { data(): unknown }
interface Coll { get(): Promise<{ docs: Snap[]; metadata: { fromCache: boolean } }>; doc(id: string): { set(d: object): Promise<void>; delete(): Promise<void> } }
interface Host { use(name: string): Promise<any> }
export const host = () => (window as unknown as { claude?: Host }).claude

const within = <T,>(ms: number, p: Promise<T>) =>
  Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error('timeout')), ms))])

export async function openStorage(): Promise<Storage> {
  const h = host()
  if (!h?.use) return browserStorage
  const [db, user] = await within(15000, Promise.all([h.use('db'), h.use('user')]))
  const uid = db && user ? await user.id() : null
  if (!uid) return browserStorage
  const coll = (kind: Kind): Coll => db.collection(`data/users/${uid}/app/${kind}`)
  return {
    where: 'account',
    async load() {
      const read = async <T,>(kind: Kind) => {
        const snap = await coll(kind).get()
        // An unconfirmed answer is not proof that nothing is stored.
        if (snap.metadata?.fromCache) throw new Error('unconfirmed')
        return snap.docs.map(d => structuredClone(d.data()) as T)
      }
      const [s, c, i] = await within(12000, Promise.all([read<Seller>('seller'), read<Client>('clients'), read<Invoice>('invoices')]))
      return assemble(s, c, i)
    },
    save: (kind, id, doc) => (doc ? coll(kind).doc(id).set(doc) : coll(kind).doc(id).delete()),
  }
}

export async function saveFile(filename: string, data: Blob): Promise<'saved' | 'declined' | 'unavailable'> {
  const h = host()
  if (h?.use) {
    const downloads = await h.use('downloads')
    if (!downloads) return 'unavailable'
    try { await downloads.save({ filename, data }); return 'saved' }
    catch (e) { return (e as { code?: string }).code === 'declined' ? 'declined' : 'unavailable' }
  }
  // On a phone the share sheet is more use than a file in Downloads: mail, messages, Files, print.
  const file = new File([data], filename, { type: data.type })
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return 'saved' }
    catch (e) { if ((e as Error).name === 'AbortError') return 'declined' }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(data)
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
  return 'saved'
}
