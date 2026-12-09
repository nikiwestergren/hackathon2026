// Converts an hourly CSV into a data file.
//   node scripts/csv-to-json.mjs --in hours.csv --out public/data/home.json --name Sofia [--full "Sofia Lindqvist"] [--email x@y.z]
//        [--currency SEK] [--budget 2500] [--fees 0.55] [--label "Pilot data"]
// CSV columns (header required, comma or semicolon separated, decimal point or comma):
//   timestamp   ISO 8601 UTC, one row per hour, ascending, no gaps (e.g. 2025-01-01T00:00:00Z)
//   kwh         total kWh for the hour             -- OR any of these end-use columns instead:
//   heating, hot_water, car, always_on, cooking, lighting, washing, other
//   price_ore   spot price in öre/kWh
//   temp_c      outdoor temperature in °C
// Rows at the end may have empty consumption but a price/temperature (today's remaining hours, or tomorrow's prices).
import { readFileSync, writeFileSync } from 'node:fs'
import { load, report } from './_contract.mjs'

const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => (v.startsWith('--') ? [...a, [v.slice(2), arr[i + 1]]] : a), []))
if (!args.in || !args.out || !args.name) { console.error('Usage: node scripts/csv-to-json.mjs --in hours.csv --out home.json --name FirstName [options]'); process.exit(2) }

const text = readFileSync(args.in, 'utf8').replace(/^﻿/, '')
const lines = text.split(/\r?\n/).filter((l) => l.trim())
const delim = (lines[0].match(/;/g) || []).length > (lines[0].match(/,/g) || []).length ? ';' : ','
const head = lines[0].split(delim).map((h) => h.trim().toLowerCase())
const col = (n) => head.indexOf(n)
const KEYS = { heating: 'heating', hot_water: 'hotWater', car: 'car', always_on: 'alwaysOn', cooking: 'cooking', lighting: 'lighting', washing: 'washing', other: 'other' }
const catCols = Object.keys(KEYS).filter((k) => col(k) >= 0)
for (const need of ['timestamp', 'price_ore', 'temp_c']) if (col(need) < 0) { console.error(`Missing column: ${need}`); process.exit(1) }
if (!catCols.length && col('kwh') < 0) { console.error('Provide a "kwh" column or end-use columns.'); process.exit(1) }

const num = (v) => { const x = Number(String(v ?? '').trim().replace(',', '.')); return String(v ?? '').trim() === '' || !Number.isFinite(x) ? null : x }
const rows = lines.slice(1).map((l) => l.split(delim))
const t0 = Date.parse(rows[0][col('timestamp')])
if (!Number.isFinite(t0)) { console.error('First timestamp is not a valid ISO date-time.'); process.exit(1) }
const price = [], temp = [], total = [], cats = Object.fromEntries(catCols.map((c) => [KEYS[c], []]))
let lastCons = -1
rows.forEach((r, i) => {
  const t = Date.parse(r[col('timestamp')])
  if (t !== t0 + i * 3_600_000) { console.error(`Row ${i + 2}: timestamp ${r[col('timestamp')]} is not exactly one hour after the previous row (gaps and duplicates are not allowed).`); process.exit(1) }
  price.push(num(r[col('price_ore')])); temp.push(num(r[col('temp_c')]))
  const vals = catCols.length ? catCols.map((c) => num(r[col(c)])) : [num(r[col('kwh')])]
  if (vals.some((v) => v !== null)) lastCons = i
  if (catCols.length) catCols.forEach((c, k) => cats[KEYS[c]].push(vals[k])); else total.push(vals[0])
})
const n = lastCons + 1
const hourly = { price, temp }
if (catCols.length) hourly.categories = Object.fromEntries(Object.entries(cats).map(([k, v]) => [k, v.slice(0, n)])); else hourly.total = total.slice(0, n)
const out = {
  version: 1,
  meta: { start: new Date(t0).toISOString(), customerName: args.name, ...(args.full && { fullName: args.full }), ...(args.email && { email: args.email }),
    currency: args.currency || 'SEK', monthlyBudget: Number(args.budget || 2500), feesPerKwh: Number(args.fees || 0.55), label: args.label || `Data from ${args.in}` },
  hourly,
}
const { parseHome } = await load('src/data/contract.ts')
const { ds, errors, warnings } = parseHome(out)
report(errors, warnings)
if (!ds) { console.log('INVALID: nothing written'); process.exit(1) }
writeFileSync(args.out, JSON.stringify(out))
console.log(`Wrote ${args.out}: ${Math.floor(n / 24)} days of consumption, ${price.length} price hours.`)
