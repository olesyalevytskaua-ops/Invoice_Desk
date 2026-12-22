import { describe, expect, it } from 'vitest'
import { addDays, daysBetween } from '../src/lib/dates'
import { emptyData, lastFor, markSent, missing, moveMonths, newInvoice, nextNumber, parties, repeat, shownStatus, switchSeller, upgrade } from '../src/lib/invoice'
import { deadlines, fridayBefore, toIcs } from '../src/lib/deadlines'
import { formatMoney, lineTotal, parseNumber, totals } from '../src/lib/money'
import { buildPdf } from '../src/lib/pdf'
import { sampleData } from '../src/lib/sample'
import { FOP_TAXES, report, toCsv, ukTax, yearOf, yearReport } from '../src/lib/tax'
import type { Data, Invoice } from '../src/lib/types'

const item = (qty: number, rate: number) => ({ id: 'x', description: 'Work', qty, rate })

describe('money', () => {
  it('rounds each line to whole pence', () => {
    expect(lineTotal(item(12.5, 4800))).toBe(60000)
    expect(lineTotal(item(0.333, 1000))).toBe(333)
    expect(lineTotal(item(3, 1999))).toBe(5997)
  })
  it('takes the discount off before tax', () => {
    expect(totals({ items: [item(1, 10000)], discountPct: 10, taxPct: 20 })).toEqual({ subtotal: 10000, discount: 1000, tax: 1800, total: 10800 })
  })
  it('reads numbers the British and the Ukrainian way', () => {
    expect(['1,250.50', '1 250,50', '1.250,50', '12,5', '1,250', '', '.5'].map(parseNumber)).toEqual([1250.5, 1250.5, 1250.5, 12.5, 1250, 0, 0.5])
    expect(['abc', '1.2.3', '-5', '.'].map(parseNumber)).toEqual([null, null, null, null])
  })
  it('formats every currency', () => expect(formatMoney(123450, 'GBP')).toBe('£1,234.50'))
})

describe('dates', () => {
  it('crosses months, years and clock changes', () => {
    expect(addDays('2026-12-21', 14)).toBe('2027-01-04')
    expect(addDays('2027-03-27', 2)).toBe('2027-03-29')
    expect(daysBetween('2027-03-27', '2027-03-29')).toBe(2)
  })
})

describe('invoices', () => {
  it('numbers from the highest one used this year', () => {
    const used = [{ number: 'INV-2026-002' }, { number: 'INV-2026-010' }, { number: 'INV-2025-099' }, { number: 'other' }]
    expect(nextNumber('INV-', used, '2026-12-21')).toBe('INV-2026-011')
    expect(nextNumber('INV-', used, '2027-01-01')).toBe('INV-2027-001')
  })
  it('is overdue only after the due date, and only if sent', () => {
    const inv = { ...newInvoice(sampleData()), due: '2026-12-20', status: 'sent' as const }
    expect([shownStatus(inv, '2026-12-20'), shownStatus(inv, '2026-12-21'), shownStatus({ ...inv, status: 'draft' }, '2026-12-21')]).toEqual(['sent', 'overdue', 'draft'])
  })
  it('keeps both addresses after sending', () => {
    const d = sampleData()
    const sent = markSent(d.invoices[8], d)
    const later: Data = { ...d, sellers: d.sellers.map(x => ({ ...x, address: 'Moved' })), clients: [] }
    expect(parties(sent, later).seller.address).toBe(d.sellers[1].address)
    expect(parties(sent, later).client?.name).toBe('Paws & Harbour Rescue')
    expect(repeat(sent, d)).toMatchObject({ status: 'draft', frozen: null })
  })
  it('lists what is missing, including a reused number', () => {
    const d = emptyData()
    expect(missing(newInvoice(d), d)).toEqual(['Your name', 'Your address', 'How to pay you', 'A client', 'A description on every line', 'An amount above zero'])
    const s = sampleData()
    expect(missing(s.invoices[8], s)).toEqual([])
    expect(missing({ ...s.invoices[8], number: s.invoices[4].number }, s)).toEqual(['A number that no other invoice uses'])
  })
  it('makes a PDF', async () => {
    const s = sampleData()
    const bytes = new Uint8Array(await buildPdf(s.invoices[8], s).arrayBuffer())
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-')
  })
})

const paid = (day: string, received: number, rate: number, extra: Partial<Invoice> = {}): Invoice =>
  ({ ...newInvoice(emptyData()), id: day, status: 'paid', paidOn: day, payment: { received, rate, gbpRate: 58, taxes: FOP_TAXES }, ...extra })

describe('two businesses', () => {
  it('starts the tax year on 1 January in Ukraine and on 6 April in the UK', () => {
    expect(yearOf('UA', '2026-12-21').start).toBe('2026-01-01')
    expect([yearOf('UK', '2026-12-21').start, yearOf('UK', '2027-04-05').start, yearOf('UK', '2027-04-06').start]).toEqual(['2026-04-06', '2026-04-06', '2027-04-06'])
    expect(yearOf('UK', '2026-12-21').label).toBe('2026/27')
  })
  it('turns dollars into hryvnias, tax and pounds', () => {
    const r = report('UA', [paid('2026-12-21', 100000, 43.2522)])
    expect(r.received).toBe(4325220) // 1000 USD = 43,252.20 UAH
    expect(r.taxes).toEqual([{ name: 'Single tax 5%', amount: 216261 }, { name: 'Military levy 1%', amount: 43252 }])
    expect(r.tax).toBe(259513)
    expect(r.gbp).toBe(74573)
  })
  it('works out UK tax in steps', () => {
    expect(ukTax(1257000).total).toBe(0)
    expect(ukTax(2000000)).toEqual({ incomeTax: 148600, ni: 44580, total: 193180 })
    expect(ukTax(6000000)).toEqual({ incomeTax: 1143200, ni: 245660, total: 1388860 })
    expect(ukTax(13000000).incomeTax).toBe(4470300) // no allowance left, 45% on the top part
  })
  it('gives each UK payment the tax it adds, and the parts add up', () => {
    const gbp = { sellerId: 'uk' as const, currency: 'GBP' as const }
    const r = report('UK', [paid('2026-11-01', 1000000, 1, gbp), paid('2026-05-01', 1000000, 1, gbp)])
    expect(r.rows.map(x => x.tax)).toEqual([0, 193180])
    expect(r.tax).toBe(193180)
  })
  it('keeps the businesses and the years apart', () => {
    const d = sampleData()
    d.invoices = [paid('2026-02-01', 100, 40), paid('2025-12-31', 100, 40), paid('2026-02-02', 100, 1, { sellerId: 'uk' })]
    expect(yearReport(d.sellers[0], d, yearOf('UA', '2026-06-01')).rows.length).toBe(1)
    expect(yearReport(d.sellers[1], d, yearOf('UK', '2026-06-01')).rows.length).toBe(0)
  })
  it('gives a moved draft a new number and currency', () => {
    const d = sampleData()
    expect(switchSeller(d.invoices[8], 'me', d)).toMatchObject({ sellerId: 'me', currency: 'USD', number: expect.stringMatching(/^UA-/) })
  })
  it('opens data saved by the first version', () => {
    const d = upgrade({ seller: { id: 'me', name: 'Old', prefix: 'INV-', currency: 'GBP' }, clients: [], invoices: [{ id: 'a', number: 'INV-2026-001', items: [] }] })
    expect(d.sellers.map(s => [s.id, s.country, s.name, s.prefix])).toEqual([['me', 'UA', 'Old', 'INV-'], ['uk', 'UK', '', 'UK-']])
    expect(d.sellers[0].taxes).toEqual(FOP_TAXES)
    expect(d.invoices[0]).toMatchObject({ sellerId: 'me', payment: null })
  })
  it('writes a CSV that cannot run formulas', () => {
    const csv = toCsv('UA', report('UA', [paid('2026-12-21', 100000, 43.2522)]), () => '=1+1, Ltd')
    expect(csv.split('\r\n')[1]).toContain(`"'=1+1, Ltd",1000.00,USD,43.2522,43252.20,2595.13,58,745.73`)
  })
})

describe('repeating an invoice', () => {
  it('moves months in the text, and leaves ordinary words alone', () => {
    expect(moveMonths('Design support, December 2026', 1)).toBe('Design support, January 2027')
    expect(moveMonths('November and December', 2)).toBe('January and February')
    expect(moveMonths('May include a March of ideas, May 2026', 1)).toBe('May include a March of ideas, June 2026')
    expect(moveMonths('December 2026', 0)).toBe('December 2026')
  })
  it('keeps the sum, client and days to pay, and starts a clean draft', () => {
    const d = sampleData()
    const old = { ...d.invoices[0], issued: '2026-01-10', due: '2026-02-09' }
    const next = repeat(old, d)
    expect(totals(next)).toEqual(totals(old))
    expect(next).toMatchObject({ clientId: old.clientId, sellerId: old.sellerId, status: 'draft', payment: null, frozen: null, paidOn: '' })
    expect(next.number).not.toBe(old.number)
    expect(daysBetween(next.issued, next.due)).toBe(30)
    expect(next.items[0].id).not.toBe(old.items[0].id)
  })
  it('finds the last invoice for the same client and business', () => {
    const d = sampleData()
    expect(lastFor({ ...newInvoice(d, 'uk'), clientId: 'c3' }, { ...d, invoices: d.invoices.slice(0, 8) })?.number).toMatch(/^UK-\d{4}-003$/)
    expect(lastFor({ ...newInvoice(d, 'me'), clientId: 'c3' }, d)).toBeNull()
  })
})

describe('tax calendar', () => {
  const from = '2026-12-22'
  const days = (list: ReturnType<typeof deadlines>, id: string) => list.filter(d => d.id.startsWith(id)).map(d => `${d.day} ${d.id.split('-').pop()}`)
  it('knows the Ukrainian dates for the quarter', () => {
    expect(days(deadlines(emptyData(), from), 'ua-2026-q4')).toEqual(['2027-01-19 social', '2027-02-09 return', '2027-02-19 tax'])
    expect(days(deadlines(emptyData(), from), 'ua-2027-q1')).toEqual(['2027-04-19 social', '2027-05-10 return', '2027-05-20 tax'])
    expect(days(deadlines(emptyData(), from), 'ua-2027-q2')).toEqual(['2027-07-19 social', '2027-08-09 return', '2027-08-19 tax'])
    expect(days(deadlines(emptyData(), from), 'ua-2027-q3')).toEqual(['2027-10-19 social', '2027-11-09 return', '2027-11-19 tax'])
  })
  it('knows the UK dates', () => expect(days(deadlines(emptyData(), from), 'uk-')).toEqual(['2027-01-31 return', '2027-07-31 second', '2027-10-05 register']))
  it('keeps a date on its own day and drops it the day after', () => {
    expect(deadlines(emptyData(), '2027-01-19')[0].day).toBe('2027-01-19')
    expect(deadlines(emptyData(), '2027-01-20')[0].day).toBe('2027-01-31')
  })
  it('names the Friday before a weekend', () => expect(['2027-01-31', '2027-07-31', '2027-01-19', '2026-02-21'].map(fridayBefore)).toEqual(['2027-01-29', '2027-07-30', null, '2026-02-20']))
  it('counts the tax of the quarter from recorded payments', () => {
    const d = emptyData()
    const paid = (paidOn: string) => ({ ...newInvoice(d), id: paidOn, sellerId: 'me' as const, status: 'paid' as const, currency: 'USD' as const, paidOn, payment: { received: 100000, rate: 40, gbpRate: 55, taxes: FOP_TAXES } })
    d.invoices = [paid('2026-09-30'), paid('2026-10-01'), paid('2026-12-31')]
    expect(deadlines(d, from).find(x => x.id === 'ua-2026-q4-tax')!.amount).toBe(480000)
  })
  it('writes a calendar file with short lines and a reminder', () => {
    const file = toIcs(deadlines(emptyData(), from))
    expect(file.split('\r\n').every(l => l.length <= 75)).toBe(true)
    expect(file.match(/BEGIN:VEVENT/g)).toHaveLength(15)
    expect(file).toContain('DTSTART;VALUE=DATE:20270119\r\nDTEND;VALUE=DATE:20270120')
    expect(file).toContain('TRIGGER:-P7D')
  })
})
