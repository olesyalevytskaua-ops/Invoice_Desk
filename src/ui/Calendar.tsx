import { useState } from 'react'
import { daysBetween, formatDate, today } from '../lib/dates'
import { deadlines, describe, toIcs } from '../lib/deadlines'
import { formatMoney } from '../lib/money'
import { saveFile } from '../lib/storage'
import { COUNTRY } from '../lib/tax'
import type { Country } from '../lib/types'
import { toast, useStore } from '../store'
import { Button, Chip, DateRow, Stat, Tile, toneOf } from './kit'

const inDays = (n: number) => (n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `In ${n} days`)

export function Calendar() {
  const { data } = useStore()
  const [only, setOnly] = useState<Country | 'all'>('all')
  const day = today()
  const list = deadlines(data, day).filter(d => only === 'all' || d.country === only)
  const next = list[0]
  const months = [...new Set(list.map(d => d.day.slice(0, 7)))]
  const save = async () => {
    const done = await saveFile('tax-dates.ics', new Blob([toIcs(list)], { type: 'text/calendar' }))
    if (done === 'unavailable') toast('The file could not be saved here.')
  }

  return <>
    <section className="band">
      <div className="bar"><h1>Tax calendar</h1>
        <div className="chips" role="group" aria-label="Business">{(['all', 'UA', 'UK'] as const).map(c =>
          <Chip key={c} on={only === c} onClick={() => setOnly(c)}>{c === 'all' ? 'Both' : COUNTRY[c].label}</Chip>)}</div></div>
      {next && <Tile tone={toneOf(next.country)} className="next">
        <Stat label={`Next: ${COUNTRY[next.country].label}`} size="display" value={formatDate(next.day)}><span>{next.title}. {inDays(daysBetween(day, next.day))}.</span></Stat>
      </Tile>}
    </section>
    <section className="wrap report calendar">
      {months.map(m => <section key={m}><h2>{new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' }).format(new Date(`${m}-15T12:00`))}</h2>
        <ul className="dates">{list.filter(d => d.day.startsWith(m)).map(d =>
          <DateRow key={d.id} day={d.day} country={d.country} title={d.title} note={describe(d)} value={d.amount === null ? '' : formatMoney(d.amount, COUNTRY[d.country].base)} />)}</ul></section>)}
      <section><h2>Reminders</h2><p>Put these dates in your phone's calendar. It reminds you a week before each one.</p>
        <Button onClick={save}>Save calendar file</Button></section>
      <section><h2>Good to know</h2>
        <p className="muted">Sums come from the payments you recorded and can still grow. The social contribution is not counted here.</p>
        <p className="muted">Ukraine: dates for a sole trader on the single tax, group 3. UK: dates for a sole trader who files online. If your UK self-employment income is over £50,000 (£30,000 from April 2027), you also send updates by 7 August, 7 November, 7 February and 7 May.</p>
        <p className="muted">Rules change. Check a date before you rely on it.</p></section>
    </section>
  </>
}
