import { useState } from 'react'
import { Badge, Button, Field, NumberInput, TextField } from './kit'

const COLORS = ['bg', 'surface', 'ink', 'soft', 'line', 'ua', 'uk', 'vanilla', 'danger', 'danger-bg']
/** Reference page for design reviews. Reached by #design-system, not linked in the menu. */
export function DesignSystem() {
  const [text, setText] = useState('Northwick Veterinary')
  const [n, setN] = useState(12.5)
  return <>
    <section className="band bar"><h1>Design system</h1></section>
    <section className="wrap ds">
      <h2>Colour tokens</h2>
      <div className="swatches">{COLORS.map(c => <div key={c}><i style={{ background: `var(--${c})` }} /><code>--{c}</code></div>)}</div>
      <h2>Type</h2>
      <p className="t1">Page title, Urbanist 600</p><h2>Section title, Urbanist 600</h2><p>Body, Urbanist 500, 17 px</p><p className="soft">Secondary text, Urbanist 500, soft</p>
      <h2>Buttons</h2>
      {(['primary', 'secondary', 'quiet'] as const).map(v => <div className="acts" key={v}><Button variant={v}>{v}</Button><Button variant={v} disabled>disabled</Button></div>)}
      <h2>Status</h2>
      <div className="acts"><Badge status="draft" /><Badge status="sent" /><Badge status="overdue" /><Badge status="paid" /></div>
      <h2>Fields</h2>
      <div className="grid three">
        <TextField label="Text" hint="Helper text" value={text} onText={setText} />
        <Field label="Number" hint="Try 1 250,50 or letters">{id => <NumberInput id={id} value={n} onValue={setN} />}</Field>
        <TextField label="Disabled" value="Locked" disabled onText={() => {}} />
      </div>
      <h2>Spacing and radius</h2>
      <div className="spaces">{[4, 8, 12, 16, 24, 32, 48].map(s => <div key={s}><i style={{ width: s, height: s }} /><code>{s}</code></div>)}</div>
      <p className="soft">Radius: 16 px for fields, 26 px for tiles, full for buttons and chips. Alice blue means Ukraine, honeydew means the UK, vanilla marks the one number that matters. Controls are at least 44 px high.</p>
    </section>
  </>
}
