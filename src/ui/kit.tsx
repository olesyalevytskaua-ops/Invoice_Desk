import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react'
import { parseNumber } from '../lib/money'
import type { ShownStatus } from '../lib/types'

type Variant = 'primary' | 'secondary' | 'quiet'
export const Button = ({ variant = 'secondary', className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) =>
  <button type="button" {...p} className={`btn ${variant} ${className}`} />

export const Badge = ({ status }: { status: ShownStatus }) =>
  <span className={`badge ${status}`}>{{ draft: 'Draft', sent: 'Sent', paid: 'Paid', overdue: 'Overdue' }[status]}</span>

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
    <summary><b>{title}</b>{!open && <span>{value}</span>}</summary>
    <fieldset disabled={disabled} aria-label={title}>{children}</fieldset>
  </details>
}
