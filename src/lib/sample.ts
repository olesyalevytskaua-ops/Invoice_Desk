import { addDays, today } from './dates'
import { emptySeller, upgrade } from './invoice'
import { FOP_TAXES } from './tax'
import type { Client, Currency, Data, Invoice, Item, Seller, Status } from './types'

/** Made-up people, companies and exchange rates. Dates follow today, so the sample never looks abandoned. */
export function sampleData(): Data {
  const t = today()
  const ua: Seller = { ...emptySeller('me'), name: 'Mira Holt', email: 'mira@example.com', phone: '020 7946 0000',
    address: '12 Sample Street\nLviv 79000\nUkraine', payment: 'Bank: Sample Bank\nBeneficiary: Mira Holt\nIBAN: UA00 0000 0000 0000\nSWIFT: SAMPLEXX' }
  const uk: Seller = { ...emptySeller('uk'), name: 'Mira Holt Design', email: 'mira@example.com', phone: '020 7946 0000',
    address: '4 Quay Lane\nBristol BS1 0XX', payment: 'Bank: Sample Bank\nAccount name: Mira Holt\nSort code: 00-00-00\nAccount: 00000000' }
  const clients: Client[] = [
    { id: 'c1', name: 'Northwick Veterinary', contact: 'Dana Reeve', email: 'accounts@northwick.example', address: '18 Mill Road\nCambridge CB1 0XX', taxId: '' },
    { id: 'c2', name: 'Bright Harbor Health', contact: 'Jonah Pell', email: 'ap@brightharbor.example', address: '500 Pine Street\nPortland, OR 97200\nUSA', taxId: '' },
    { id: 'c3', name: 'Paws & Harbour Rescue', contact: 'Imogen Price', email: 'hello@paws.example', address: '2 Dock Street\nHull HU1 0XX', taxId: '' },
    { id: 'c4', name: 'Atelier Brume', contact: 'Luc Marchand', email: 'luc@brume.example', address: '7 rue des Tilleuls\n67000 Strasbourg\nFrance', taxId: '' },
  ]
  const count = { me: 0, uk: 0 }
  const make = (seller: Seller, clientId: string, status: Status, ago: number, currency: Currency, lines: [string, number, number][], paid?: { ago: number; rate: number; gbpRate?: number }, extra: Partial<Invoice> = {}): Invoice => {
    const n = ++count[seller.id]
    const issued = addDays(t, -ago)
    const items: Item[] = lines.map(([description, qty, rate], i) => ({ id: `${seller.id}${n}-${i}`, description, qty, rate }))
    const received = items.reduce((s, i) => s + i.qty * i.rate, 0)
    return { id: `s-${seller.id}${n}`, sellerId: seller.id, number: `${seller.prefix}${issued.slice(0, 4)}-${String(n).padStart(3, '0')}`, status, clientId, issued, due: addDays(issued, 14), currency, items,
      discountPct: 0, taxLabel: 'VAT', taxPct: 0, notes: '', paidOn: paid ? addDays(t, -paid.ago) : '',
      payment: paid ? { received, rate: paid.rate, gbpRate: paid.gbpRate ?? 0, taxes: seller.id === 'me' ? FOP_TAXES : [] } : null,
      frozen: status === 'draft' ? null : { seller, client: clients.find(c => c.id === clientId)! }, ...extra }
  }
  return upgrade({ sellers: [ua, uk], clients, invoices: [
    make(ua, 'c2', 'paid', 210, 'USD', [['Onboarding redesign', 1, 320000]], { ago: 198, rate: 43.1, gbpRate: 57.9 }),
    make(ua, 'c2', 'paid', 120, 'USD', [['Design system, phase one', 1, 410000]], { ago: 109, rate: 43.4, gbpRate: 58.2 }),
    make(ua, 'c4', 'paid', 70, 'EUR', [['Token set and Figma library', 4.5, 42000]], { ago: 61, rate: 50.6, gbpRate: 58.4 }),
    make(uk, 'c1', 'paid', 90, 'GBP', [['Appointment flow, UX and UI', 20, 38000]], { ago: 80, rate: 1 }),
    make(uk, 'c3', 'paid', 55, 'GBP', [['Adoption form redesign', 15, 36000]], { ago: 41, rate: 1 }),
    make(uk, 'c3', 'sent', 33, 'GBP', [['Usability test with 5 people', 1, 54000], ['Report and workshop', 3, 36000]]),
    make(ua, 'c2', 'sent', 9, 'USD', [['Design system, phase two', 1, 380000]]),
    make(uk, 'c2', 'paid', 20, 'USD', [['Mobile prototype', 1, 260000]], { ago: 6, rate: 0.745 }),
    make(uk, 'c3', 'draft', 0, 'GBP', [['Shelter dashboard, first sprint', 5, 36000], ['Interactive prototype', 1, 48000]], undefined, { discountPct: 10, notes: 'Charity rate applied.' }),
  ] })
}
