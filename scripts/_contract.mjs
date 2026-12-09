// Bundles src/data/contract.ts (and mockgen.ts) for use from plain node scripts, so the scripts validate with the exact same code as the app.
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'

const root = new URL('../', import.meta.url)
export async function load(entry) {
  const out = await build({ entryPoints: [fileURLToPath(new URL(entry, root))], bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'error' })
  return import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'))
}
export function report(errors, warnings) {
  for (const w of warnings) console.log('  warning:', w)
  for (const e of errors) console.log('  ERROR:  ', e)
}
