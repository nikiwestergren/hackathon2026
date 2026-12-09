// Writes the built-in mock data as a data file: the reference example of the format.   node scripts/export-mock.mjs
import { mkdirSync, writeFileSync } from 'node:fs'
import { load } from './_contract.mjs'

const { mockHome } = await load('src/data/mockgen.ts')
mkdirSync('examples', { recursive: true })
writeFileSync('examples/home.example.json', JSON.stringify(mockHome()))
console.log('Wrote examples/home.example.json')
