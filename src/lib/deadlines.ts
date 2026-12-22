import { addDays, daysBetween, formatDate } from './dates'
import { inYear, report, yearFrom, yearReport } from './tax'
import type { Country, Data, Seller } from './types'

/**
 * Tax dates for the two businesses. Checked in December 2026:
 * Ukraine, single tax group 3: the return is due 40 days after the quarter, the tax 10 days after that,
 * the social contribution (ESV) by the 19th of the month after the quarter.
 * UK, Self Assessment: gov.uk/self-assessment-tax-returns/deadlines
 */
export interface Deadline {
  id: string
  country: Country
  day: string
  title: string
  about: string
  /** Minor units in the country's own currency. Null when the app cannot know it. */
  amount: number | null
}

const QUARTER_END = ['03-31', '06-30', '09-30', '12-31']
const SOCIAL = ['04-19', '07-19', '10-19', '01-19']

function ukraine(seller: Seller, data: Data, y: number): Deadline[] {
  return QUARTER_END.flatMap((end, i) => {
    const last = `${y}-${end}`
    const first = `${y}-${String(i * 3 + 1).padStart(2, '0')}-01`
    const file = addDays(last, 40)
    const q = `Q${i + 1} ${y}`
    const tax = report('UA', data.invoices.filter(x => x.sellerId === seller.id && x.paidOn >= first && x.paidOn <= last)).tax
    const at = (kind: string, day: string, title: string, about: string, amount: number | null = null): Deadline => ({ id: `ua-${y}-q${i + 1}-${kind}`, country: 'UA', day, title, about, amount })
    return [
      at('social', `${i === 3 ? y + 1 : y}-${SOCIAL[i]}`, 'Pay social contribution', `ESV for ${q}`),
      at('return', file, 'Send tax return', i === 3 ? `${q}, with the ESV report for the year` : q),
      at('tax', addDays(file, 10), 'Pay single tax and military levy', q, tax || null),
    ]
  })
}

function uk(seller: Seller, data: Data, y: number): Deadline[] {
  const year = yearFrom('UK', y)
  const tax = yearReport(seller, data, year).tax
  const at = (kind: string, day: string, title: string, about: string, amount: number | null = null): Deadline => ({ id: `uk-${y}-${kind}`, country: 'UK', day, title, about, amount })
  return [
    at('register', `${y + 1}-10-05`, 'Register for Self Assessment', `Only if ${year.label} was your first year`),
    at('return', `${y + 2}-01-31`, 'Send tax return and pay', `Self Assessment for ${year.label}`, tax || null),
    at('second', `${y + 2}-07-31`, 'Second payment on account', 'Only if HMRC asked for it'),
  ]
}

/** Everything due from this day on, for a year ahead, nearest first. */
export function deadlines(data: Data, from: string): Deadline[] {
  const y = Number(from.slice(0, 4))
  const window = { start: from, end: addDays(from, 365), label: '' }
  return data.sellers
    .flatMap(s => (s.country === 'UA' ? [y - 1, y, y + 1].flatMap(n => ukraine(s, data, n)) : [y - 2, y - 1, y].flatMap(n => uk(s, data, n))))
    .filter(d => inYear(d.day, window))
    .sort((a, b) => a.day.localeCompare(b.day) || a.id.localeCompare(b.id))
}

/** The Friday before, when a date falls on a weekend. Paying early is always safe. */
export function fridayBefore(day: string): string | null {
  const weekday = (daysBetween('2026-12-21', day) % 7 + 7) % 7 // 21 Dec 2026 is a Monday
  return weekday < 5 ? null : addDays(day, 4 - weekday)
}

export const describe = (d: Deadline) => {
  const friday = fridayBefore(d.day)
  return friday ? `${d.about}. Falls on a weekend, so aim for ${formatDate(friday)}` : d.about
}

/* ---- a calendar file: all-day events with a reminder a week before ---- */
const escape = (s: string) => s.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n')
export function toIcs(list: Deadline[], stamp = new Date()): string {
  const plain = (day: string) => day.replaceAll('-', '')
  const country = { UA: 'Ukraine', UK: 'UK' }
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Invoice desk//Tax calendar//EN', ...list.flatMap(d => [
    'BEGIN:VEVENT', `UID:${d.id}@invoice-desk`, `DTSTAMP:${stamp.toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART;VALUE=DATE:${plain(d.day)}`, `DTEND;VALUE=DATE:${plain(addDays(d.day, 1))}`,
    `SUMMARY:${escape(`${country[d.country]}: ${d.title}`)}`, `DESCRIPTION:${escape(describe(d))}`, 'TRANSP:TRANSPARENT',
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escape(d.title)}`, 'TRIGGER:-P7D', 'END:VALARM', 'END:VEVENT'])]
  // The format allows 75 bytes a line. Everything here is Latin text, so characters are bytes.
  return [...lines, 'END:VCALENDAR'].map(l => l.match(/^.{1,75}|.{1,74}/g)!.join('\r\n ')).join('\r\n') + '\r\n'
}
