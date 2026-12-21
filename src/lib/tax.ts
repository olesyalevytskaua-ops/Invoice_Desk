import type { Country, Currency, Data, Invoice, Payment, Seller, TaxLine } from './types'

export const COUNTRY: Record<Country, { label: string; base: Currency }> = {
  UA: { label: 'Ukraine', base: 'UAH' },
  UK: { label: 'UK', base: 'GBP' },
}

/* ---- tax years: Ukraine from 1 January, the UK from 6 April ---- */
export interface Year { start: string; end: string; label: string }
export function yearFrom(country: Country, y: number): Year {
  return country === 'UA'
    ? { start: `${y}-01-01`, end: `${y}-12-31`, label: String(y) }
    : { start: `${y}-04-06`, end: `${y + 1}-04-05`, label: `${y}/${String(y + 1).slice(2)}` }
}
export function yearOf(country: Country, day: string): Year {
  const y = Number(day.slice(0, 4))
  return yearFrom(country, country === 'UK' && day.slice(5) < '04-06' ? y - 1 : y)
}
export const inYear = (day: string, y: Year) => day >= y.start && day <= y.end

/* ---- tax ---- */
export const FOP_TAXES: TaxLine[] = [{ name: 'Single tax', pct: 5 }, { name: 'Military levy', pct: 1 }]

const pct = (minor: number, p: number) => Math.round((minor * Math.round(p * 1000)) / 100000)

/** England, Wales and Northern Ireland, 2026/27. Limits are in pence. */
export const UK = { allowance: 1257000, taper: 10000000, basic: 3770000, additional: 12514000, upperProfits: 5027000 }

/** Income Tax and Class 4 National Insurance if this were the only income of the year. */
export function ukTax(profit: number): { incomeTax: number; ni: number; total: number } {
  const allowance = Math.max(0, UK.allowance - Math.max(0, Math.floor((profit - UK.taper) / 2)))
  const taxable = Math.max(0, profit - allowance)
  const top = Math.max(0, profit - UK.additional)
  const basic = Math.min(taxable, UK.basic)
  const incomeTax = pct(basic, 20) + pct(taxable - basic - top, 40) + pct(top, 45)
  const ni = pct(Math.max(0, Math.min(profit, UK.upperProfits) - UK.allowance), 6) + pct(Math.max(0, profit - UK.upperProfits), 2)
  return { incomeTax, ni, total: incomeTax + ni }
}

/* ---- payments ---- */
export const toBase = (p: Payment) => Math.round(p.received * p.rate)

export interface Row { inv: Invoice; day: string; payment: Payment; base: number; gbp: number | null; tax: number }
export interface Report { rows: Row[]; received: number; gbp: number; gbpMissing: boolean; taxes: { name: string; amount: number }[]; tax: number }

/** Same flat tax over the whole amount, the way a return is filled in, not payment by payment. */
function flat(rows: { base: number; payment: Payment }[]) {
  const sums = new Map<string, { name: string; pct: number; base: number }>()
  for (const r of rows) for (const t of r.payment.taxes) {
    const key = `${t.name}|${t.pct}`
    const s = sums.get(key) ?? { ...t, base: 0 }
    s.base += r.base
    sums.set(key, s)
  }
  return [...sums.values()].map(s => ({ name: `${s.name} ${s.pct}%`, amount: pct(s.base, s.pct) }))
}

export function report(country: Country, invoices: Invoice[]): Report {
  const paid = invoices.filter(i => i.status === 'paid' && i.payment).sort((a, b) => a.paidOn.localeCompare(b.paidOn) || a.number.localeCompare(b.number))
  let sum = 0
  const rows: Row[] = paid.map(inv => {
    const payment = inv.payment!
    const base = toBase(payment)
    const before = sum
    sum += base
    return {
      inv, day: inv.paidOn, payment, base,
      gbp: country === 'UK' ? base : inv.currency === 'GBP' ? payment.received : payment.gbpRate ? Math.round(base / payment.gbpRate) : null,
      // In the UK tax grows in steps, so each payment carries the tax it adds to the year so far.
      tax: country === 'UK' ? ukTax(sum).total - ukTax(before).total : flat([{ base, payment }]).reduce((a, t) => a + t.amount, 0),
    }
  })
  const uk = ukTax(sum)
  const taxes = country === 'UK' ? [{ name: 'Income Tax', amount: uk.incomeTax }, { name: 'Class 4 National Insurance', amount: uk.ni }] : flat(rows)
  return { rows, received: sum, gbp: rows.reduce((a, r) => a + (r.gbp ?? 0), 0), gbpMissing: rows.some(r => r.gbp === null), taxes, tax: taxes.reduce((a, t) => a + t.amount, 0) }
}

export const yearReport = (seller: Seller, data: Data, year: Year) =>
  report(seller.country, data.invoices.filter(i => i.sellerId === seller.id && inYear(i.paidOn, year)))

export const needsRate = (i: Invoice) => i.status === 'paid' && !i.payment

/* ---- CSV for an accountant ---- */
const cell = (v: string | number) => {
  let s = String(v)
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}` // never let a spreadsheet run it as a formula
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
export function toCsv(country: Country, r: Report, clientName: (i: Invoice) => string) {
  const base = COUNTRY[country].base
  const n = (x: number | null) => (x === null ? '' : (x / 100).toFixed(2))
  const head = ['Credited on', 'Invoice', 'Client', 'Received', 'Currency', `${base} for 1`, `Income ${base}`, `Tax ${base}`, ...(country === 'UA' ? ['UAH for 1 GBP', 'Income GBP'] : [])]
  const lines = r.rows.map(x => [x.day, x.inv.number, clientName(x.inv), n(x.payment.received), x.inv.currency, x.payment.rate, n(x.base), n(x.tax),
    ...(country === 'UA' ? [x.payment.gbpRate || '', n(x.gbp)] : [])])
  return '\ufeff' + [head, ...lines].map(l => l.map(cell).join(',')).join('\r\n')
}
