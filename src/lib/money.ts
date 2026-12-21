import type { Currency, Invoice, Item } from './types'

/** All sums are integers in minor units. Quantities keep up to 3 decimals. */
export const lineTotal = (i: Item) => Math.round((Math.round(i.qty * 1000) * i.rate) / 1000)

const percent = (amount: number, pct: number) => Math.round((amount * Math.round(pct * 100)) / 10000)

export function totals(inv: Pick<Invoice, 'items' | 'discountPct' | 'taxPct'>) {
  const subtotal = inv.items.reduce((s, i) => s + lineTotal(i), 0)
  const discount = percent(subtotal, inv.discountPct)
  const tax = percent(subtotal - discount, inv.taxPct)
  return { subtotal, discount, tax, total: subtotal - discount + tax }
}

export const formatMoney = (minor: number, currency: Currency) =>
  new Intl.NumberFormat('en-GB', { style: 'currency', currency, currencyDisplay: 'narrowSymbol' }).format(minor / 100)

/** Reads "1,250.50", "1 250,50" and "12,5". Returns null for anything that is not a number. */
export function parseNumber(text: string): number | null {
  let t = text.replace(/[\s\u00a0]/g, '')
  if (!t) return 0
  const comma = t.lastIndexOf(',')
  const dot = t.lastIndexOf('.')
  if (comma >= 0 && dot >= 0) t = comma > dot ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '')
  else if (comma >= 0) t = /^\d{1,3}(,\d{3})+$/.test(t) ? t.replace(/,/g, '') : t.replace(',', '.')
  return /^\d*\.?\d*$/.test(t) && /\d/.test(t) ? Number(t) : null
}
