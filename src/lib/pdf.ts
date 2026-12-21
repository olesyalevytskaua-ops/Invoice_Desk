import { jsPDF } from 'jspdf'
import otherBold from '../fonts/Manrope-ExtraBold.ttf?inline'
import other from '../fonts/Manrope-Medium.ttf?inline'
import regular from '../fonts/Urbanist-Medium.ttf?inline'
import semibold from '../fonts/Urbanist-SemiBold.ttf?inline'
import { formatDate } from './dates'
import { parties, sellerOf } from './invoice'
import { PRINT } from './tokens'
import { formatMoney, lineTotal, totals } from './money'
import type { Data, Invoice } from './types'

const W = 595.28, H = 841.89, M = 48, R = W - M, BOTTOM = H - 64
const INK = PRINT['on-tile'], SOFT = PRINT['on-tile-muted'], RULE = PRINT.divider
/** Urbanist has no Cyrillic and no hryvnia sign. Any text that needs them is set in Manrope. */
const font = (s: string | string[]) => (/^[\u0009-\u017f\u2010-\u2026\u20ac\u2212]*$/.test([s].flat().join('')) ? 'Urbanist' : 'Manrope')

/** Real text in the PDF (selectable, searchable), with the fonts embedded for Ukrainian and £ € ₴. */
export function buildPdf(inv: Invoice, data: Data): Blob {
  const { seller, client } = parties(inv, data)
  const look = PRINT[sellerOf(inv, data).country === 'UA' ? 'business-ua' : 'business-uk']
  const doc = new jsPDF({ unit: 'pt', format: 'a4', compress: true })
  const files = { Urbanist: [regular, semibold], Manrope: [other, otherBold] }
  const added = new Set<string>()
  /** Embeds a font only when some text needs it, so an English invoice stays small. */
  const useFont = (s: string | string[], bold: boolean) => {
    const name = font(s)
    const weight = bold ? 'bold' : 'normal'
    const file = `${name}-${weight}.ttf`
    if (!added.has(file)) {
      const uri = files[name][bold ? 1 : 0]
      doc.addFileToVFS(file, uri.slice(uri.indexOf(',') + 1))
      doc.addFont(file, name, weight)
      added.add(file)
    }
    return doc.setFont(name, weight)
  }
  doc.setProperties({ title: `Invoice ${inv.number}`, author: seller.name })

  const text = (s: string | string[], x: number, y: number, o: { size?: number; bold?: boolean; color?: string; right?: boolean } = {}) => {
    useFont(s, !!o.bold).setFontSize(o.size ?? 11).setTextColor(o.color ?? INK)
    doc.text(s, x, y, { align: o.right ? 'right' : 'left', lineHeightFactor: 1.41 })
  }
  const wrap = (s: string, width: number, size = 11, bold = false): string[] => {
    useFont(s, bold).setFontSize(size)
    return s ? doc.splitTextToSize(s, width) : []
  }
  const rule = (y: number, color: string = RULE) => { doc.setDrawColor(color).setLineWidth(0.75); doc.line(M, y, R, y) }
  const LINE = 15.5
  const money = (n: number) => formatMoney(n, inv.currency)

  doc.setFillColor(look).roundedRect(M, 28, R - M, 10, 5, 5, 'F')
  text('Invoice', M, 84, { size: 40, bold: true })
  text(inv.number + (inv.status === 'draft' ? '  (draft)' : ''), M, 106, { size: 12, color: SOFT })
  text('Amount due', R, 58, { right: true, color: SOFT })
  text(money(inv.status === 'paid' ? 0 : totals(inv).total), R, 88, { size: 28, bold: true, right: true })
  text(inv.status === 'paid' ? `Paid ${formatDate(inv.paidOn)}` : `Due ${formatDate(inv.due)}`, R, 106, { right: true })

  const col = (R - M) / 3
  const block = (x: number, label: string, title: string, lines: string[]) => {
    let y = 160
    text(label, x, y, { color: SOFT, size: 10 })
    const head = wrap(title, col - 16, 11, true)
    if (head.length) text(head, x, (y += 17), { bold: true })
    y += head.length ? head.length * LINE : 17
    const body = lines.filter(Boolean).flatMap(l => wrap(l, col - 16))
    if (body.length) text(body, x, y)
    return y + body.length * LINE
  }
  let y = Math.max(
    block(M, 'From', seller.name, [seller.address, seller.email, seller.phone, seller.taxId]),
    block(M + col, 'Bill to', client?.name ?? '', [client?.contact ?? '', client?.address ?? '', client?.email ?? '', client?.taxId ?? '']),
    block(M + col * 2, 'Issued', formatDate(inv.issued), []),
  ) + 22

  const X = { qty: M + 318, rate: M + 408 }
  const head = () => {
    text('Description', M, y, { color: SOFT, size: 10 })
    text('Qty', X.qty, y, { color: SOFT, size: 10, right: true })
    text('Rate', X.rate, y, { color: SOFT, size: 10, right: true })
    text('Amount', R, y, { color: SOFT, size: 10, right: true })
    rule(y + 9, INK)
    y += 28
  }
  const need = (h: number) => { if (y + h <= BOTTOM) return false; doc.addPage(); y = 64; return true }

  need(60); head()
  for (const i of inv.items) {
    const lines = wrap(i.description || ' ', 262)
    if (need(lines.length * LINE + 12)) head()
    text(lines, M, y)
    text(String(i.qty), X.qty, y, { right: true })
    text(money(i.rate), X.rate, y, { right: true })
    text(money(lineTotal(i)), R, y, { right: true })
    y += lines.length * LINE
    rule(y - 3)
    y += 16
  }

  const t = totals(inv)
  const rows: [string, string][] = []
  if (t.discount || t.tax) rows.push(['Subtotal', money(t.subtotal)])
  if (t.discount) rows.push([`Discount ${inv.discountPct}%`, `-${money(t.discount)}`])
  if (inv.taxPct) rows.push([`${inv.taxLabel || 'Tax'} ${inv.taxPct}%`, money(t.tax)])
  need(rows.length * 18 + 50)
  y += 4
  for (const [a, b] of rows) { text(a, X.qty - 20, y, { color: SOFT }); text(b, R, y, { right: true }); y += 18 }
  y += 2
  doc.setFillColor(PRINT.highlight).roundedRect(X.qty - 36, y - 6, R - X.qty + 36, 36, 18, 18, 'F')
  text('Total', X.qty - 20, y + 17, { bold: true, size: 13 })
  text(money(t.total), R - 16, y + 17, { bold: true, size: 15, right: true })
  y += 66

  for (const [label, value] of [['How to pay', seller.payment], ['Notes', inv.notes]] as const) {
    const lines = wrap(value, 330)
    if (!lines.length) continue
    need(Math.min(lines.length * LINE + 20, BOTTOM - 64))
    text(label, M, y, { color: SOFT, size: 10 })
    y += 17
    for (const l of lines) { need(LINE); text(l, M, y); y += LINE }
    y += 16
  }

  const pages = doc.getNumberOfPages()
  if (pages > 1) for (let p = 1; p <= pages; p++) {
    doc.setPage(p)
    text(`${inv.number}, page ${p} of ${pages}`, M, H - 32, { size: 10, color: SOFT })
  }
  return doc.output('blob')
}
