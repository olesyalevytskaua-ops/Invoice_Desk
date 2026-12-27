// Turns design/tokens.json into CSS, PDF colours, the palette picture and the tables in the docs. Run: npm run tokens
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const at = p => new URL(`../${p}`, import.meta.url)
export const tokens = JSON.parse(readFileSync(at('design/tokens.json'), 'utf8'))
const byName = Object.fromEntries(tokens.color.tokens.map(t => [t.name, t]))
export const resolve = (name, theme) => {
  const t = byName[name]
  if (!t) throw new Error(`No colour token called ${name}`)
  const v = typeof t.value === 'string' ? t.value : t.value[theme]
  return v.startsWith('{') ? resolve(v.slice(1, -1), theme) : v
}

const ref = v => (v.startsWith('{') ? `var(--${v.slice(1, -1)})` : v)
const color = t => `--${t.name}:${typeof t.value === 'string' ? ref(t.value) : `light-dark(${ref(t.value.light)},${ref(t.value.dark)})`};`
const styles = tokens.type.groups.flatMap(g => g.styles)
export const typeCss = `:root{--font-sans:${tokens.type.families.sans};
${styles.map(s => `--text-${s.name}:${s.fontWeight} ${s.fontSize}/${s.lineHeight} var(--font-sans);--track-${s.name}:${s.letterSpacing ?? 0};`).join('\n')}}
`
const plain = ['spacing', 'radius', 'size', 'line', 'motion'].flatMap(k => tokens[k].tokens)
export const css = `/* Generated from design/tokens.json by npm run tokens. Do not edit. */
:root{color-scheme:light dark;
${tokens.color.tokens.map(color).join('\n')}
${plain.map(t => `--${t.name}:${t.value};`).join('\n')}}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
${typeCss}`

const print = ['white', 'on-tile', 'on-tile-muted', 'divider', 'business-ua', 'business-uk', 'highlight']
export const ts = `// Generated from design/tokens.json by npm run tokens. Do not edit.
/** Colours for the PDF, which cannot read CSS. Paper is always light. */
export const PRINT = {
${print.map(n => `  '${n}': '${resolve(n, 'light')}',`).join('\n')}
} as const
`
/* ---- docs ---- */
const firstRole = tokens.color.tokens.findIndex(t => t.name === 'page')
const palette = tokens.color.tokens.slice(0, firstRole)
const roles = tokens.color.tokens.slice(firstRole)
const table = (head, rows) => [head, head.map(() => '---'), ...rows].map(r => `| ${r.join(' | ')} |`).join('\n')
const name = v => (v.startsWith('{') ? v.slice(1, -1) : `\`${v}\``)
const pair = t => (typeof t.value === 'string' ? [name(t.value), 'same'] : [name(t.value.light), name(t.value.dark)])
const list = k => tokens[k].tokens.map(t => [`\`${t.name}\``, t.value, t.usage])

export const blocks = {
  roles: table(['Role', 'Light', 'Dark', 'Where'], roles.map(t => [`\`${t.name}\``, ...pair(t), t.usage])),
  palette: table(['Colour', 'Value', 'Used for'], palette.map(t => [t.name, `\`${t.value}\``, t.usage.replace(/^Palette\. /, '')])),
  type: table(['Style', 'Size / line', 'Weight', 'Where'], styles.map(s => [`\`${s.name}\``, `${s.fontSize} / ${s.lineHeight}`, s.fontWeight, s.usage])),
  space: table(['Token', 'Value', 'Where'], ['spacing', 'radius', 'size', 'line'].flatMap(list)),
  motion: table(['Token', 'Value', 'Where'], list('motion')),
}
export const fill = text => Object.entries(blocks).reduce((t, [k, v]) =>
  t.replace(new RegExp(`(<!-- ${k}:start -->)[\\s\\S]*?(<!-- ${k}:end -->)`), (_, a, b) => `${a}\n${v}\n${b}`), text)

const meaning = [['business-ua', 'Ukraine'], ['business-uk', 'UK'], ['highlight', 'The key number'], ['action', 'What you can press'], ['page', 'Page']]
export const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 220" width="960" height="220" role="img" aria-label="The five main colours and what each one means" font-family="Urbanist, system-ui, sans-serif">
<rect width="960" height="220" rx="24" fill="${resolve('surface', 'light')}"/>
${meaning.map(([role, label], i) => {
  const ink = resolve(role === 'action' ? 'on-action' : 'text', 'light')
  const from = byName[role].value.light ?? byName[role].value
  return `<g transform="translate(${20 + i * 186} 20)"><rect width="176" height="180" rx="24" fill="${resolve(role, 'light')}"/><g fill="${ink}"><text x="16" y="116" font-size="15" font-weight="600">${label}</text><text x="16" y="140" font-size="14">${from.slice(1, -1)}</text><text x="16" y="160" font-size="14">${resolve(role, 'light')}</text></g></g>`
}).join('\n')}
</svg>
`
export const files = () => ({
  'src/styles/tokens.css': css, 'src/lib/tokens.ts': ts, 'docs/palette.svg': svg,
  'DESIGN.md': fill(readFileSync(at('DESIGN.md'), 'utf8')), 'README.md': fill(readFileSync(at('README.md'), 'utf8')),
})
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [p, text] of Object.entries(files())) writeFileSync(at(p), text)
  console.log(`${palette.length} palette colours, ${roles.length} roles, ${styles.length} text styles, ${plain.length} other tokens`)
}
