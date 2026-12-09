// Validates a data file with the same code the app uses.   node scripts/validate-data.mjs path/to/home.json
import { readFileSync } from 'node:fs'
import { load, report } from './_contract.mjs'

const file = process.argv[2]
if (!file) { console.error('Usage: node scripts/validate-data.mjs <file.json>'); process.exit(2) }
const { parseHome } = await load('src/data/contract.ts')
let json
try { json = JSON.parse(readFileSync(file, 'utf8')) } catch (e) { console.error('Not valid JSON:', e.message); process.exit(1) }
const { ds, errors, warnings } = parseHome(json)
report(errors, warnings)
if (!ds) { console.log('INVALID'); process.exit(1) }
console.log(`OK: ${Math.floor(ds.n / 24)} days of consumption from ${new Date(ds.start).toISOString()}, breakdown: ${ds.hasBreakdown}, invoices: ${ds.invoices ? ds.invoices.length : 'estimated'}, benchmark: ${ds.benchmark ? 'supplied' : 'illustrative'}`)
