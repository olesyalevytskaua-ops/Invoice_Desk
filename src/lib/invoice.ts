import { addDays, daysBetween, formatDate, today } from './dates'
import { formatMoney, totals } from './money'
import { FOP_TAXES } from './tax'
import type { Client, Data, Invoice, Item, Seller, ShownStatus } from './types'

export const newId = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36)
export const newItem = (): Item => ({ id: newId(), description: '', qty: 1, rate: 0 })
export const emptySeller = (id: Seller['id']): Seller => ({
  id, country: id === 'uk' ? 'UK' : 'UA', name: '', email: '', phone: '', address: '', taxId: '', payment: '',
  prefix: id === 'uk' ? 'UK-' : 'UA-', terms: 14, currency: id === 'uk' ? 'GBP' : 'USD', taxes: id === 'uk' ? [] : FOP_TAXES,
})
export const emptyData = (): Data => ({ sellers: [emptySeller('me'), emptySeller('uk')], clients: [], invoices: [] })

/** Accepts anything saved by an earlier version, when there was one business and no exchange rates. */
export function upgrade(old: { seller?: Partial<Seller>; sellers?: Partial<Seller>[]; clients: Client[]; invoices: Partial<Invoice>[] }): Data {
  const saved = old.sellers ?? (old.seller ? [old.seller] : [])
  return {
    sellers: (['me', 'uk'] as const).map(id => ({ ...emptySeller(id), ...saved.find(s => s.id === id) })),
    clients: old.clients.map(c => ({ ...emptyClient(), ...c })),
    invoices: old.invoices.map(i => ({ sellerId: 'me', payment: null, ...i }) as Invoice),
  }
}
export const sellerOf = (inv: Pick<Invoice, 'sellerId'>, data: Data) => data.sellers.find(s => s.id === inv.sellerId) ?? data.sellers[0]
export const emptyClient = (): Client => ({ id: newId(), name: '', contact: '', email: '', address: '', taxId: '' })

export function nextNumber(prefix: string, invoices: Pick<Invoice, 'number'>[], day = today()) {
  const start = `${prefix}${day.slice(0, 4)}-`
  const used = invoices
    .filter(i => i.number.startsWith(start) && /^\d+$/.test(i.number.slice(start.length)))
    .map(i => Number(i.number.slice(start.length)))
  return start + String(Math.max(0, ...used) + 1).padStart(3, '0')
}

/** Starts from the business used last. */
export function newInvoice(data: Data, sellerId?: Seller['id']): Invoice {
  const last = data.invoices.reduce<Invoice | null>((a, i) => (!a || i.issued >= a.issued ? i : a), null)
  const seller = sellerOf({ sellerId: sellerId ?? last?.sellerId ?? 'me' }, data)
  const issued = today()
  return {
    id: newId(), sellerId: seller.id, number: nextNumber(seller.prefix, data.invoices), status: 'draft', clientId: '',
    issued, due: addDays(issued, seller.terms), currency: seller.currency, items: [newItem()],
    discountPct: 0, taxLabel: 'VAT', taxPct: 0, notes: '', paidOn: '', payment: null, frozen: null,
  }
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** "Design support, December 2026" one month on is "Design support, January 2027". "May" and "March" count only next to a year, as they are also ordinary words. */
export function moveMonths(text: string, by: number) {
  if (by <= 0) return text
  return text.replace(new RegExp(`\\b(${MONTHS.join('|')})\\b(\\s+(\\d{4})\\b)?`, 'g'), (all, name: string, tail?: string, year?: string) => {
    if (!year && (name === 'May' || name === 'March')) return all
    const at = MONTHS.indexOf(name) + by
    return MONTHS[at % 12] + (year ? tail!.replace(year, String(Number(year) + Math.floor(at / 12))) : '')
  })
}

/** The same invoice again: same business, client, work, sum and days to pay. New number, dated today, months in the text moved on. */
export function repeat(inv: Invoice, data: Data): Invoice {
  const fresh = newInvoice(data, inv.sellerId)
  const index = (d: string) => Number(d.slice(0, 4)) * 12 + Number(d.slice(5, 7))
  const by = inv.issued ? index(fresh.issued) - index(inv.issued) : 0
  return { ...inv, id: fresh.id, number: fresh.number, status: 'draft', issued: fresh.issued,
    due: inv.issued && inv.due >= inv.issued ? addDays(fresh.issued, daysBetween(inv.issued, inv.due)) : fresh.due,
    paidOn: '', payment: null, frozen: null, notes: moveMonths(inv.notes, by),
    items: inv.items.map(i => ({ ...i, id: newId(), description: moveMonths(i.description, by) })) }
}

/** The latest other invoice for the same client and business, to start a new one from. */
export const lastFor = (inv: Invoice, data: Data) =>
  data.invoices.filter(i => i.id !== inv.id && i.clientId === inv.clientId && i.sellerId === inv.sellerId && totals(i).total > 0)
    .reduce<Invoice | null>((a, i) => (!a || i.issued >= a.issued ? i : a), null)

/** Moves a draft to the other business: new number, and its terms and currency. */
export function switchSeller(inv: Invoice, id: Seller['id'], data: Data): Invoice {
  const from = sellerOf(inv, data)
  const fresh = newInvoice(data, id)
  return { ...inv, sellerId: id, number: fresh.number, currency: inv.currency === from.currency ? fresh.currency : inv.currency,
    due: inv.issued && inv.due === addDays(inv.issued, from.terms) ? addDays(inv.issued, sellerOf(fresh, data).terms) : inv.due }
}

/** Clients you billed most recently come first. */
export function clientsByUse(data: Data) {
  const last = new Map<string, string>()
  for (const i of data.invoices) if (i.issued > (last.get(i.clientId) ?? '')) last.set(i.clientId, i.issued)
  return [...data.clients].sort((a, b) => (last.get(b.id) ?? '').localeCompare(last.get(a.id) ?? '') || a.name.localeCompare(b.name))
}

export const shownStatus = (inv: Invoice, day = today()): ShownStatus =>
  inv.status === 'sent' && inv.due < day ? 'overdue' : inv.status

export const parties = (inv: Invoice, data: Data): { seller: Seller; client: Client | null } =>
  inv.frozen ?? { seller: sellerOf(inv, data), client: data.clients.find(c => c.id === inv.clientId) ?? null }

/** What still has to be filled in before an invoice can go out. */
export function missing(inv: Invoice, data: Data): string[] {
  const { seller, client } = parties(inv, data)
  const out: string[] = []
  if (!seller.name.trim()) out.push('Your name')
  if (!seller.address.trim()) out.push('Your address')
  if (!seller.payment.trim()) out.push('How to pay you')
  if (!client) out.push('A client')
  else {
    if (!client.name.trim()) out.push("The client's name")
    if (!client.address.trim()) out.push("The client's address")
  }
  if (!inv.number.trim()) out.push('An invoice number')
  else if (data.invoices.some(i => i.id !== inv.id && i.sellerId === inv.sellerId && i.number.trim() === inv.number.trim())) out.push('A number that no other invoice uses')
  if (!inv.issued || !inv.due) out.push('Both dates')
  else if (inv.due < inv.issued) out.push('A due date on or after the issue date')
  if (!inv.items.length || inv.items.some(i => !i.description.trim())) out.push('A description on every line')
  if (totals(inv).total <= 0) out.push('An amount above zero')
  return out
}

export const markSent = (inv: Invoice, data: Data): Invoice => {
  const { seller, client } = parties(inv, data)
  return client ? { ...inv, status: 'sent', paidOn: '', payment: null, frozen: { seller, client } } : inv
}

export function emailText(inv: Invoice, data: Data) {
  const { seller, client } = parties(inv, data)
  const who = client?.contact.trim().split(/\s+/)[0] || client?.name || 'there'
  return `Subject: Invoice ${inv.number} from ${seller.name}

Hi ${who},

Please find attached invoice ${inv.number} for ${formatMoney(totals(inv).total, inv.currency)}, due on ${formatDate(inv.due)}. The payment details are on the invoice.

If you need a purchase order number or anything else added, just let me know.

Thank you,
${seller.name}`
}

export const fileName = (inv: Invoice) => `${(inv.number || 'invoice').replace(/[^\p{L}\p{N}._-]+/gu, '-')}.pdf`
