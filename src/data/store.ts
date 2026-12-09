import { mockHome } from './mockgen'
import { parseHome, type Dataset } from './contract'

let current: Dataset | null = null
export const setDataset = (d: Dataset) => { current = d }
export const getDataset = (): Dataset => { if (!current) throw new Error('Dataset not loaded yet'); return current }

export const STORAGE_KEY = 'eliq-data'
export const STORAGE_NAME = 'eliq-data-name'

export type LoadResult = { ds: Dataset; errors?: undefined } | { ds?: undefined; errors: string[] }

function build(raw: unknown, source: Dataset['source'], label?: string): LoadResult {
  const { ds, errors, warnings } = parseHome(raw)
  if (!ds) return { errors }
  ds.source = source
  ds.warnings = warnings
  if (label) ds.meta.label = label
  return { ds }
}

/** Order: file uploaded this session -> inline <script id="eliq-data"> -> ./data/home.json -> built-in mock data. */
export async function loadInitial(): Promise<LoadResult> {
  if (new URLSearchParams(window.location.search).has('mock')) { try { sessionStorage.removeItem(STORAGE_KEY) } catch { /* ignore */ } return mock() }
  try {
    const s = sessionStorage.getItem(STORAGE_KEY)
    if (s) return build(JSON.parse(s), 'file', sessionStorage.getItem(STORAGE_NAME) || undefined)
  } catch { /* storage unavailable or corrupt: fall through */ }
  const inline = document.getElementById('eliq-data')?.textContent?.trim()
  if (inline) { try { return build(JSON.parse(inline), 'inline') } catch (e) { return { errors: [`Inline data is not valid JSON: ${(e as Error).message}`] } } }
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}data/home.json`, { cache: 'no-store' })
    if (res.ok) {
      const text = await res.text()
      let json: unknown
      try { json = JSON.parse(text) } catch { json = undefined } // dev servers answer unknown paths with index.html: treat as "no file"
      if (json !== undefined) return build(json, 'url')
    }
  } catch { /* offline or file://: no data file */ }
  return mock()
}

function mock(): LoadResult {
  const { ds } = parseHome(mockHome())
  ds!.source = 'mock'
  ds!.meta.label = 'Mock data'
  ds!.warnings = []
  return { ds: ds! }
}
