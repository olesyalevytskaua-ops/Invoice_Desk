export type Currency = 'GBP' | 'EUR' | 'USD' | 'UAH'
export const CURRENCIES: Currency[] = ['USD', 'GBP', 'EUR', 'UAH']

export type Status = 'draft' | 'sent' | 'paid'
/** Overdue is never stored: it follows from the due date, so it cannot go stale. */
export type ShownStatus = Status | 'overdue'

export type Country = 'UA' | 'UK'
export interface TaxLine { name: string; pct: number }

/** One of the two businesses invoices are sent from. */
export interface Seller {
  id: 'me' | 'uk'
  /** Decides the reporting currency, the tax year and how tax is worked out. */
  country: Country
  name: string
  email: string
  phone: string
  address: string
  taxId: string
  payment: string
  prefix: string
  terms: number
  currency: Currency
  /** Flat taxes on income. Used for Ukraine only. */
  taxes: TaxLine[]
}

export interface Client {
  id: string
  name: string
  contact: string
  email: string
  address: string
  taxId: string
}

export interface Item {
  id: string
  description: string
  qty: number
  /** Price of one unit in minor units (pence, cents). */
  rate: number
}

/** Money that reached the account, with the exchange rates of that day. */
export interface Payment {
  /** Minor units, in the invoice currency. */
  received: number
  /** Reporting currency (UAH or GBP) for 1 unit of the invoice currency. */
  rate: number
  /** UAH for 1 GBP that day. Ukraine only, 0 when not known. */
  gbpRate: number
  /** Flat taxes as they were that day, so changing a rate later never rewrites the past. */
  taxes: TaxLine[]
}

export interface Invoice {
  id: string
  sellerId: Seller['id']
  number: string
  status: Status
  clientId: string
  issued: string
  due: string
  currency: Currency
  items: Item[]
  discountPct: number
  taxLabel: string
  taxPct: number
  notes: string
  /** The day the money was credited. */
  paidOn: string
  payment: Payment | null
  /** Copy of both parties, taken when the invoice is sent, so later edits never rewrite it. */
  frozen: { seller: Seller; client: Client } | null
}

export interface Data {
  sellers: Seller[]
  clients: Client[]
  invoices: Invoice[]
}
