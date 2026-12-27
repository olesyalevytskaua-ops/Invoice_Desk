import { useState } from 'react'
import tokens from '../../design/tokens.json'
import { toast } from '../store'
import { Badge, Button, BusinessTag, Chip, DateRow, Field, IconLink, NumberInput, Rows, Sheet, Stat, TextField, Tile } from './kit'

const colours = tokens.color.tokens
const firstRole = colours.findIndex(c => c.name === 'page')
const show = (v: string | { light: string; dark: string }) => (typeof v === 'string' ? v : `${v.light} / ${v.dark}`).replace(/[{}]/g, '')

const Swatches = ({ list }: { list: typeof colours }) => <div className="swatches">{list.map(c => <div key={c.name}>
  <i style={{ background: `var(--${c.name})` }} /><b>{c.name}</b><small>{show(c.value)}</small><small>{c.usage.replace('Palette. ', '')}</small></div>)}</div>

/** Everything the app is built from, read from design/tokens.json. Reached by #design-system, not linked in the menu. */
export function DesignSystem() {
  const [sheet, setSheet] = useState(false)
  const [text, setText] = useState('Northwick Veterinary')
  const [n, setN] = useState(12.5)
  const [chip, setChip] = useState('Draft')
  return <>
    <section className="band"><h1>Design system</h1></section>
    <div className="wrap ds">
      <section><h2>Colour roles</h2><p className="muted">Use these in code. Two values mean light and dark.</p><Swatches list={colours.slice(firstRole)} /></section>
      <section><h2>Palette</h2><p className="muted">Where the roles take their values. Not used directly.</p><Swatches list={colours.slice(0, firstRole)} /></section>
      <section><h2>Text</h2>{tokens.type.groups[0].styles.map(s => <div key={s.name}>
        <p style={{ font: `var(--text-${s.name})`, letterSpacing: `var(--track-${s.name})` }}>{s.sample}</p><small>{s.name}, {s.fontSize}/{s.lineHeight}, {s.fontWeight}. {s.usage}</small></div>)}</section>
      <section><h2>Spacing</h2><div className="steps">{tokens.spacing.tokens.map(s => <div key={s.name}><i style={{ width: s.value, height: s.value }} /><small>{s.name}</small><small>{s.value}</small></div>)}</div></section>
      <section><h2>Corners</h2><div className="swatches">{tokens.radius.tokens.map(r => <div key={r.name}><i style={{ borderRadius: r.value, background: 'var(--surface)' }} /><b>{r.name}</b><small>{r.value}. {r.usage}</small></div>)}</div></section>
      <section><h2>Motion</h2><Rows rows={tokens.motion.tokens.map(t => [`${t.name}. ${t.usage}`, t.value])} />
        <div className="acts"><Button onClick={() => setSheet(true)}>Open a sheet</Button><Button onClick={() => toast('This is a toast')}>Show a toast</Button></div>
        {sheet && <Sheet titleId="ds-sheet" onClose={() => setSheet(false)}>{leave => <form onSubmit={e => { e.preventDefault(); leave() }}><h2 id="ds-sheet" tabIndex={-1}>A sheet</h2><p>It leaves the way it came.</p>
          <div className="acts end"><Button variant="primary" type="submit">Close</Button></div></form>}</Sheet>}</section>
      <section><h2>Buttons</h2>{(['primary', 'secondary', 'quiet', 'danger'] as const).map(v => <div className="acts" key={v}><Button variant={v}>{v}</Button><Button variant={v} disabled>disabled</Button></div>)}
        <div className="acts"><IconLink icon="arrow" label="Open" href="#design-system" /><IconLink icon="back" label="Back" href="#design-system" /></div></section>
      <section><h2>Chips</h2><div className="chips">{['All', 'Draft', 'Sent'].map(c => <Chip key={c} on={chip === c} onClick={() => setChip(c)}>{c}</Chip>)}<Chip on={false} disabled>Disabled</Chip></div></section>
      <section><h2>Status and business</h2><div className="acts"><Badge status="draft" /><Badge status="sent" /><Badge status="overdue" /><Badge status="paid" /></div><div className="acts"><BusinessTag country="UA" /><BusinessTag country="UK" /></div></section>
      <section><h2>Tiles</h2><div className="swatches">
        <Tile tone="ua"><Stat label="Ukraine" value="$3,800.00" /></Tile><Tile tone="uk"><Stat label="UK" value="£1,620.00" /></Tile>
        <Tile tone="highlight"><Stat label="Tax" value="£615.42" /></Tile><Tile><Rows rows={[['Qty', '5'], ['Rate', '£360']]} /></Tile></div>
        <ul className="dates"><DateRow day="2027-02-19" country="UA" title="Pay single tax and military levy" note="Q4 2026" value="₴5,738.04" /></ul></section>
      <section><h2>Fields</h2><div className="grid three">
        <TextField label="Text" hint="Helper text" value={text} onText={setText} />
        <Field label="Number" hint="Try 1 250,50 or letters">{id => <NumberInput id={id} value={n} onValue={setN} />}</Field>
        <TextField label="Disabled" value="Locked" disabled onText={() => {}} /></div></section>
    </div>
  </>
}
