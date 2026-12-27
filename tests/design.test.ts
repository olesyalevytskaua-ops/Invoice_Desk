import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
// @ts-expect-error plain script without types
import { css, files, resolve, tokens } from '../scripts/tokens.mjs'

const read = (p: string) => readFileSync(p, 'utf8')
const styles = ['src/styles/components.css', 'src/styles/app.css', 'src/styles/paper.css']
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '')

describe('design system', () => {
  it('has its generated files up to date (npm run tokens)', () => {
    for (const [p, text] of Object.entries(files())) expect(read(p), p).toBe(text)
  })

  it('has no raw colour outside the tokens', () => {
    const code = [...readdirSync('src/ui').map(f => `src/ui/${f}`), 'src/lib/pdf.ts', 'src/App.tsx', ...styles]
    for (const f of code) expect(strip(read(f)).match(/#[0-9a-f]{3,8}\b(?=[;,)}\s'"])|rgba?\(|hsla?\(/gi) ?? [], f).toEqual([])
  })

  it('has no raw text size, corner, gap or duration in components and screens', () => {
    for (const f of styles) expect(strip(read(f)).match(/(?:transition|animation)[a-z-]*:[^;}]*\b\d*\.?\d+m?s\b/g) ?? [], f).toEqual([])
    for (const f of styles.slice(0, 2)) {
      const bad = [...strip(read(f)).matchAll(/(?:^|[;{\s])((?:font-size|font|border-radius|gap|padding[a-z-]*|margin[a-z-]*)):([^;}]+)/g)]
        .filter(([, , v]) => /\d*\.?\d+(px|rem|em)\b/.test(v.replace(/calc\((72|84)px/g, ''))).map(m => `${m[1]}:${m[2]}`)
      expect(bad, f).toEqual([])
    }
  })

  it('describes every component in DESIGN.md', () => {
    const doc = read('DESIGN.md')
    for (const c of ['Button', 'IconButton', 'Chip', 'Badge', 'BusinessTag', 'Tile', 'Stat', 'Rows', 'DateRow', 'Field', 'Fold', 'Sheet', 'Toast', 'TabBar']) expect(doc).toContain(`### ${c}\n`)
  })

  it('uses only tokens that exist', () => {
    const known = new Set([...css.matchAll(/--([a-z0-9-]+):/g)].map((m: RegExpMatchArray) => m[1]).concat('gut', 'biz', 'dx', 'dy', 'i'))
    for (const f of styles) for (const [, name] of read(f).matchAll(/var\(--([a-z0-9-]+)/g)) expect(known.has(name), `${f} ${name}`).toBe(true)
  })

  it('is readable in both themes', () => {
    const lum = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
    const text: [string, string[]][] = [
      ['text', ['page', 'surface', 'subtle']], ['text-muted', ['page', 'surface', 'subtle']], ['danger', ['page', 'surface', 'danger-surface']],
      ['on-action', ['action', 'action-hover']], ['on-tile', ['business-ua', 'business-uk', 'highlight']], ['on-tile-muted', ['business-ua', 'business-uk', 'highlight']],
      ['red-700', ['business-ua', 'business-uk', 'highlight']],
    ]
    for (const theme of ['light', 'dark']) {
      for (const [ink, grounds] of text) for (const g of grounds) expect(ratio(resolve(ink, theme), resolve(g, theme)), `${ink} on ${g}, ${theme}`).toBeGreaterThanOrEqual(4.5)
      for (const g of ['page', 'surface']) expect(ratio(resolve('control-border', theme), resolve(g, theme)), `control-border on ${g}, ${theme}`).toBeGreaterThanOrEqual(3)
    }
  })

  it('keeps the five colours of the reference exact', () => {
    expect(['alice-blue', 'honeydew', 'vanilla', 'eerie-black', 'ghost-white'].map(n => resolve(n, 'light'))).toEqual(['#d8dfe9', '#cfdeca', '#eff0a3', '#212121', '#f6f5fa'])
    expect(tokens.color.tokens.every((t: { usage: string }) => t.usage)).toBe(true)
  })
})
