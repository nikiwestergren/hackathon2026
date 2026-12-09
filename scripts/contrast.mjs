// WCAG contrast check of the brand colour pairs used in the UI.  Run: npm run contrast
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/brand.ts', import.meta.url), 'utf8')
const get = (k) => src.match(new RegExp(`${k}:\\s*'(#[0-9A-Fa-f]{6})'`))[1]
const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
const c = Object.fromEntries(['primary', 'primaryStrong', 'primaryDark', 'ink', 'text', 'muted', 'background', 'surface', 'good', 'tint'].map((k) => [k, get(k)]))
const pairs = [
  ['text on background', c.text, c.background, 4.5], ['muted on background', c.muted, c.background, 4.5], ['muted on surface', c.muted, c.surface, 4.5],
  ['white on ink (dark card, tabs)', '#FFFFFF', c.ink, 4.5], ['white on primaryStrong (buttons, hero)', '#FFFFFF', c.primaryStrong, 4.5],
  ['white on primaryDark', '#FFFFFF', c.primaryDark, 4.5], ['primaryStrong on surface (links)', c.primaryStrong, c.surface, 4.5],
  ['primaryStrong on tint (active nav)', c.primaryStrong, c.tint, 4.5], ['good on surface', c.good, c.surface, 4.5],
  ['white on primary (brand red; large text only)', '#FFFFFF', c.primary, 3], ['primary on surface (graphics only)', c.primary, c.surface, 3],
]
for (const [n, f, b, min] of pairs) { const r = ratio(f, b); console.log(`${r >= min ? 'PASS' : 'FAIL'}  ${r.toFixed(2)}:1 (min ${min})  ${n}`) }
