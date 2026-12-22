import { Fragment, useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type HTMLAttributes, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react'
import { parseNumber } from '../lib/money'
import type { Country, ShownStatus } from '../lib/types'
import { Icon } from './icons'

type Variant = 'primary' | 'secondary' | 'quiet' | 'danger'
export const Button = ({ variant = 'secondary', className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) =>
  <button type="button" {...p} className={`btn ${variant} ${className}`} />

export const Badge = ({ status }: { status: ShownStatus }) =>
  <span className={`badge ${status}`}>{{ draft: 'Draft', sent: 'Sent', paid: 'Paid', overdue: 'Overdue' }[status]}{status === 'paid' && <Icon name="check" />}</span>

export type Tone = 'plain' | 'ua' | 'uk' | 'highlight'
export const toneOf = (c: Country) => c.toLowerCase() as 'ua' | 'uk'
/** Which business. The only things that use the two business colours are this and a tile. */
export const BusinessTag = ({ country }: { country: Country }) => <span className={`tag tone-${toneOf(country)}`}>{country === 'UA' ? 'Ukraine' : 'UK'}</span>

export const Tile = ({ tone = 'plain', className = '', ...p }: HTMLAttributes<HTMLElement> & { tone?: Tone }) =>
  <section {...p} className={`tile ${tone === 'plain' ? '' : `tone-${tone}`} ${className}`} />

export const Stat = ({ label, value, size = 'title', children }: { label: string; value: ReactNode; size?: 'display' | 'title'; children?: ReactNode }) =>
  <div className="stat"><span>{label}</span><strong className={size}>{value}</strong>{children}</div>

/** Names on the left, values on the right. Empty entries are skipped. */
export const Rows = ({ rows, className = '' }: { rows: (false | [label: string, value: ReactNode])[]; className?: string }) =>
  <dl className={`rows ${className}`}>{rows.map(r => r && <Fragment key={r[0]}><dt>{r[0]}</dt><dd>{r[1]}</dd></Fragment>)}</dl>

/** A date people must not miss: the day, what to do, and the sum when it is known. */
export const DateRow = ({ day, country, title, note, value }: { day: string; country: Country; title: string; note: string; value?: string }) =>
  <li className="date-row"><time className={`tone-${toneOf(country)}`} dateTime={day}><b>{Number(day.slice(8))}</b>{new Intl.DateTimeFormat('en-GB', { month: 'short' }).format(new Date(`${day}T12:00`))}</time>
    <div><b>{title}</b><small>{note}</small></div>{value && <strong>{value}</strong>}</li>

export const IconLink = ({ icon, label, href }: { icon: 'arrow' | 'back'; label: string; href: string }) =>
  <a className="icon-btn" href={href} aria-label={label}><Icon name={icon} /></a>

export const Chip = ({ on, className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { on: boolean }) =>
  <button type="button" {...p} aria-pressed={on} className={`chip ${className}`} />

export function Field({ label, hint, className = '', children }: { label: string; hint?: string; className?: string; children: (id: string) => ReactNode }) {
  const id = useId()
  return <div className={`field ${className}`}><label htmlFor={id}>{label}</label>{children(id)}{hint && <small>{hint}</small>}</div>
}

type TextProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> & { label: string; hint?: string; onText: (v: string) => void; wrap?: string }
export const TextField = ({ label, hint, onText, wrap, ...p }: TextProps) =>
  <Field label={label} hint={hint} className={wrap}>{id => <input id={id} {...p} onChange={e => onText(e.target.value)} />}</Field>

type AreaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> & { label: string; hint?: string; onText: (v: string) => void; wrap?: string }
export const AreaField = ({ label, hint, onText, wrap, rows = 3, ...p }: AreaProps) =>
  <Field label={label} hint={hint} className={wrap}>{id => <textarea id={id} rows={rows} {...p} onChange={e => onText(e.target.value)} />}</Field>

/** Keeps what was typed ("12," on the way to "12,5") and reports only valid numbers. */
export function NumberInput({ value, onValue, max = 1e9, decimals = 2, ...p }: Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & { value: number; onValue: (n: number) => void; decimals?: number }) {
  const show = (n: number) => (n ? String(n) : '')
  const [text, setText] = useState(show(value))
  const sent = useRef(value)
  useEffect(() => { if (value !== sent.current) { sent.current = value; setText(show(value)) } }, [value])
  const parsed = parseNumber(text)
  const bad = parsed === null || parsed > Number(max)
  return <input inputMode="decimal" placeholder="0" {...p} aria-invalid={bad || undefined} value={text}
    onChange={e => {
      setText(e.target.value)
      const n = parseNumber(e.target.value)
      if (n !== null && n <= Number(max)) { const f = 10 ** decimals; sent.current = Math.round(n * f) / f; onValue(sent.current) }
    }}
    onBlur={() => setText(show(sent.current))} />
}

/** Open on a wide screen. On a phone it starts closed and shows what is already filled in. */
export function Fold({ title, value, disabled, children }: { title: string; value: string; disabled?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(() => matchMedia('(min-width: 1001px)').matches)
  return <details className="fold" open={open} onToggle={e => setOpen(e.currentTarget.open)}>
    <summary><b>{title}</b>{!open && <span>{value}</span>}<Icon name="down" /></summary>
    <fieldset disabled={disabled} aria-label={title}>{children}</fieldset>
  </details>
}
