/**
 * DATA CONTRACT (version 1) – the single format the app reads. See README "Data contract".
 *
 * One file = one household. Hourly arrays start at `meta.start` (UTC, on the hour); index i is the hour starting at start + i hours.
 * "Now" is implied: it is the end of the consumption arrays. Prices must cover at least the rest of that day (and may include tomorrow).
 */
export const CATS = ['heating', 'hotWater', 'car', 'alwaysOn', 'cooking', 'lighting', 'washing', 'other'] as const
export type Cat = (typeof CATS)[number]

export interface HomeData {
  version: 1
  meta: {
    start: string // ISO 8601 UTC, on the hour, e.g. "2024-01-01T00:00:00Z"
    customerName: string // first name, used in the greeting
    fullName?: string
    email?: string
    homeName?: string
    currency?: string // ISO 4217, default "SEK"
    monthlyBudget?: number // in currency units, default 2500
    feesPerKwh?: number // network fees + taxes added to the spot price, currency units per kWh, default 0.55
    label?: string // free text shown as the data source, e.g. "Pilot data, 12 Jan 2027"
  }
  hourly: {
    /** kWh per hour, split by end use. Provide this OR `total`. Arrays must all have the same length. */
    categories?: Partial<Record<Cat, (number | null)[]>>
    /** kWh per hour, total only (the end-use breakdown screens are then hidden). */
    total?: (number | null)[]
    /** Spot price in öre/kWh, one value per hour. Length >= number of consumption hours. */
    price: (number | null)[]
    /** Outdoor temperature in °C, one value per hour. Length >= number of consumption hours. */
    temp: (number | null)[]
  }
  /** Optional real invoices. If omitted, invoices are estimated from the hourly data. */
  invoices?: { year: number; month: number /* 1-12, the consumption month */; amount: number; kwh?: number; issued?: string; due: string; status: 'paid' | 'overdue' | 'open' }[]
  /** Optional benchmark for "similar homes": your home's use as a ratio of the similar-home average, per month ("2026-12": 1.15) or one number. */
  benchmark?: { similarFactor: number | Record<string, number> }
}

export interface InvoiceIn { y: number; m0: number; amount: number; kwh?: number; issued?: number; due: number; status: 'paid' | 'overdue' | 'open' }

export interface Dataset {
  start: number // ms
  n: number // consumption hours (= "now" index)
  cat: Record<Cat, Float32Array>
  total: Float32Array
  price: Float32Array
  temp: Float32Array
  meta: Required<Pick<HomeData['meta'], 'customerName' | 'currency' | 'monthlyBudget' | 'feesPerKwh' | 'label'>> & HomeData['meta']
  invoices: InvoiceIn[] | null
  benchmark: HomeData['benchmark'] | null
  hasBreakdown: boolean
  source: 'mock' | 'file' | 'inline' | 'url'
  warnings: string[]
}

const HOUR = 3_600_000
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

function series(name: string, arr: unknown, errors: string[], warnings: string[]): number[] | null {
  if (!Array.isArray(arr)) { errors.push(`${name} must be an array of numbers.`); return null }
  let bad = 0
  const out = arr.map((v) => { if (isNum(v)) return v; bad++; return NaN })
  if (bad) warnings.push(`${name}: ${bad} missing/invalid value(s) were filled in (zero for use, previous value for price and temperature).`)
  return out
}
function fill(a: number[], zero: boolean): Float32Array {
  const out = new Float32Array(a.length)
  let last = 0
  for (let i = 0; i < a.length; i++) { if (Number.isNaN(a[i])) out[i] = zero ? 0 : last; else { out[i] = a[i]; last = a[i] } }
  return out
}

/** Validates a parsed JSON value and builds the dataset. Returns errors (blocking) and warnings (shown, non-blocking). */
export function parseHome(raw: unknown): { ds: Dataset | null; errors: string[]; warnings: string[] } {
  const errors: string[] = [], warnings: string[] = []
  const r = raw as Partial<HomeData> | null
  if (!r || typeof r !== 'object') return { ds: null, errors: ['The file is not a JSON object.'], warnings }
  if (r.version !== 1) errors.push('"version" must be 1.')
  const meta = r.meta
  if (!meta || typeof meta !== 'object') errors.push('"meta" is missing.')
  const start = meta ? Date.parse(String(meta.start)) : NaN
  if (!Number.isFinite(start)) errors.push('"meta.start" must be an ISO date-time, e.g. "2024-01-01T00:00:00Z".')
  else if (start % HOUR !== 0) errors.push('"meta.start" must be exactly on the hour (UTC).')
  if (meta && !meta.customerName) errors.push('"meta.customerName" is required (first name used in the greeting).')
  const h = r.hourly
  if (!h || typeof h !== 'object') errors.push('"hourly" is missing.')
  if (errors.length || !h || !meta) return { ds: null, errors, warnings }

  // consumption
  let catArrays: Partial<Record<Cat, number[]>> | null = null
  let totalArr: number[] | null = null
  if (h.categories && typeof h.categories === 'object') {
    catArrays = {}
    for (const [k, v] of Object.entries(h.categories)) {
      if (!(CATS as readonly string[]).includes(k)) { errors.push(`Unknown category "${k}". Allowed: ${CATS.join(', ')}.`); continue }
      const s = series(`hourly.categories.${k}`, v, errors, warnings)
      if (s) catArrays[k as Cat] = s
    }
  } else if (h.total) totalArr = series('hourly.total', h.total, errors, warnings)
  else errors.push('Provide "hourly.categories" or "hourly.total".')
  const price = series('hourly.price', h.price, errors, warnings)
  const temp = series('hourly.temp', h.temp, errors, warnings)
  if (errors.length || !price || !temp) return { ds: null, errors, warnings }

  const lens = catArrays ? Object.values(catArrays).map((a) => a!.length) : [totalArr!.length]
  if (new Set(lens).size > 1) errors.push('All consumption arrays must have the same length.')
  const n = lens[0] ?? 0
  if (n < 24 * 35) errors.push(`Need at least 35 days of hourly consumption (got ${Math.floor(n / 24)}).`)
  if (n > 0 && price.length < n) errors.push(`"hourly.price" has ${price.length} values but consumption has ${n}. Price must cover every consumption hour.`)
  if (n > 0 && temp.length < n) errors.push(`"hourly.temp" has ${temp.length} values but consumption has ${n}. Temperature must cover every consumption hour.`)
  if (errors.length) return { ds: null, errors, warnings }
  if (n < 24 * 400) warnings.push(`Only ${Math.floor(n / 24)} days of data: year-over-year and 12-month views will be partly empty.`)

  const nowDate = new Date(start + n * HOUR)
  const today0 = n - nowDate.getUTCHours()
  const end = Math.max(price.length, today0 + 24)
  if (price.length < today0 + 24) warnings.push('Prices do not cover the whole current day; the last known day pattern was repeated to fill it.')

  const padCons = (a: number[]) => { const f = fill(a, true); const o = new Float32Array(end); o.set(f); return o }
  const padTail = (a: number[]) => {
    const f = fill(a, false); const o = new Float32Array(end); o.set(f)
    for (let i = f.length; i < end; i++) o[i] = i - 24 >= 0 ? o[i - 24] : f[f.length - 1] ?? 0
    return o
  }
  const cat = Object.fromEntries(CATS.map((c) => [c, new Float32Array(end)])) as Record<Cat, Float32Array>
  let hasBreakdown = false
  if (catArrays) { hasBreakdown = true; for (const c of CATS) if (catArrays[c]) cat[c] = padCons(catArrays[c]!) } else cat.other = padCons(totalArr!)
  const total = new Float32Array(end)
  for (let i = 0; i < end; i++) for (const c of CATS) total[i] += cat[c][i]

  // optional parts
  let invoices: InvoiceIn[] | null = null
  if (r.invoices !== undefined) {
    if (!Array.isArray(r.invoices)) warnings.push('"invoices" must be an array; ignored.')
    else {
      invoices = []
      for (const [i, v] of r.invoices.entries()) {
        const due = Date.parse(String(v?.due))
        if (!v || !isNum(v.year) || !isNum(v.month) || v.month < 1 || v.month > 12 || !isNum(v.amount) || !Number.isFinite(due) || !['paid', 'overdue', 'open'].includes(v.status)) {
          warnings.push(`invoices[${i}] is invalid and was skipped (needs year, month 1-12, amount, due, status).`); continue
        }
        const issued = v.issued ? Date.parse(v.issued) : NaN
        invoices.push({ y: v.year, m0: v.month - 1, amount: v.amount, kwh: isNum(v.kwh) ? v.kwh : undefined, issued: Number.isFinite(issued) ? Math.round((issued - start) / HOUR) : undefined, due: Math.round((due - start) / HOUR), status: v.status })
      }
      if (!invoices.length) invoices = null
    }
  }
  let benchmark: Dataset['benchmark'] = null
  if (r.benchmark?.similarFactor !== undefined) {
    const f = r.benchmark.similarFactor
    if (isNum(f) && f > 0 || (f && typeof f === 'object')) benchmark = { similarFactor: f }
    else warnings.push('"benchmark.similarFactor" must be a positive number or a { "YYYY-MM": number } map; ignored.')
  }

  const ds: Dataset = {
    start, n, cat, total, price: padTail(price), temp: padTail(temp), invoices, benchmark, hasBreakdown, source: 'file', warnings,
    meta: { ...meta, customerName: meta.customerName, currency: meta.currency || 'SEK', monthlyBudget: isNum(meta.monthlyBudget) ? meta.monthlyBudget : 2500, feesPerKwh: isNum(meta.feesPerKwh) ? meta.feesPerKwh : 0.55, label: meta.label || 'Data file' },
  }
  return { ds, errors, warnings }
}
