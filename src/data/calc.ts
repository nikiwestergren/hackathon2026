import { CATS, DS, HOUR, NOW, S, START, TODAY0, hi, type Cat } from './gen'

/** Network fees, taxes and VAT added to the spot price, currency units per kWh (from meta.feesPerKwh). */
export const FEES = DS.meta.feesPerKwh
const N = S.total.length

type Key = Cat | 'total' | 'cost' | 'dh'
const cum = Object.fromEntries([...CATS, 'total', 'cost', 'dh'].map((k) => [k, new Float64Array(N + 1)])) as Record<Key, Float64Array>
for (let i = 0; i < N; i++) {
  for (const c of CATS) cum[c][i + 1] = cum[c][i] + S.cat[c][i]
  cum.total[i + 1] = cum.total[i] + S.total[i]
  cum.cost[i + 1] = cum.cost[i] + S.total[i] * (S.price[i] / 100 + FEES)
  cum.dh[i + 1] = cum.dh[i] + (i < NOW ? Math.max(0, 16.5 - S.temp[i]) : 0)
}
const cl = (x: number) => Math.max(0, Math.min(NOW, x))
export const kwh = (a: number, b: number, c: Cat | 'total' = 'total') => cum[c][cl(b)] - cum[c][cl(a)]
export const sek = (a: number, b: number) => cum.cost[cl(b)] - cum.cost[cl(a)]
export const degreeHours = (a: number, b: number) => cum.dh[cl(b)] - cum.dh[cl(a)]
export const hourCost = (i: number) => S.total[i] * (S.price[i] / 100 + FEES)
export const avg = (arr: ArrayLike<number>, a: number, b: number) => {
  let s = 0
  const e = Math.min(b, arr.length)
  for (let i = a; i < e; i++) s += arr[i]
  return e > a ? s / (e - a) : 0
}

// ---------- dates (all UTC so output does not depend on the viewer's timezone) ----------
export const D = (i: number) => new Date(START + i * HOUR)
export const monthStart = (y: number, m: number) => hi(y, m, 1)
export const ymd = (i: number) => { const d = D(i); return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), h: d.getUTCHours(), dow: (d.getUTCDay() + 6) % 7 } }
export const dayStart = (i: number) => i - ymd(i).h
export const addMonths = (y: number, m: number, k: number) => { const t = y * 12 + m + k; return { y: Math.floor(t / 12), m: ((t % 12) + 12) % 12 } }
export const monthRange = (y: number, m: number): [number, number] => { const n = addMonths(y, m, 1); return [monthStart(y, m), monthStart(n.y, n.m)] }
export const NOW_Y = ymd(NOW).y
export const NOW_M = ymd(NOW).m

// ---------- usage bars ----------
export type Period = 'day' | 'week' | 'month' | 'year'
export interface Bar { s: number; e: number; kwh: number; sek: number; price: number | null; temp: number | null; future: boolean }
export interface PeriodView { a: number; b: number; bars: Bar[]; prev: number | null; next: number | null; kind: 'hour' | 'day' | 'month' }

export function periodView(period: Period, anchor: number): PeriodView {
  const t = ymd(anchor)
  let a = 0, b = 0, step = 24, kind: PeriodView['kind'] = 'day'
  let prev: number, next: number
  if (period === 'day') { a = dayStart(anchor); b = a + 24; step = 1; kind = 'hour'; prev = a - 24; next = a + 24 }
  else if (period === 'week') { a = dayStart(anchor) - t.dow * 24; b = a + 168; prev = a - 168; next = a + 168 }
  else if (period === 'month') { [a, b] = monthRange(t.y, t.m); const p = addMonths(t.y, t.m, -1), n = addMonths(t.y, t.m, 1); prev = monthStart(p.y, p.m); next = monthStart(n.y, n.m) }
  else { a = monthStart(t.y, 0); b = monthStart(t.y + 1, 0); kind = 'month'; prev = monthStart(t.y - 1, 0); next = b }
  const bars: Bar[] = []
  const mk = (s: number, e: number) => {
    const future = s >= NOW
    bars.push({ s, e, kwh: kwh(s, e), sek: sek(s, e), price: s < S.price.length ? avg(S.price, s, e) : null, temp: avg(S.temp, s, e), future })
  }
  if (kind === 'month') for (let m = 0; m < 12; m++) { const [s, e] = monthRange(t.y, m); mk(s, e) }
  else for (let s = a; s < b; s += step) mk(s, s + step)
  return { a, b, bars, prev: prev >= 0 ? prev : null, next: next < NOW ? next : null, kind }
}

export interface CatRow { cat: Cat; kwh: number; share: number }
export function categories(a: number, b: number): CatRow[] {
  const rows = CATS.map((cat) => ({ cat, kwh: kwh(a, b, cat) }))
  const tot = rows.reduce((s, r) => s + r.kwh, 0) || 1
  return rows.map((r) => ({ ...r, share: r.kwh / tot })).sort((x, y) => y.kwh - x.kwh)
}

// ---------- "so far this month" and comparisons ----------
export const CUR_A = monthStart(NOW_Y, NOW_M)
export const SPAN = NOW - CUR_A
const prevM = addMonths(NOW_Y, NOW_M, -1)
export const PREV_A = monthStart(prevM.y, prevM.m)
export const LY_A = monthStart(NOW_Y - 1, NOW_M)
export const HAS_LY = LY_A >= 0
export const CUR_END = monthRange(NOW_Y, NOW_M)[1]
export const pct = (a: number, b: number) => (b > 0 ? a / b - 1 : 0)

/** A made-up "similar homes" benchmark: factor of this home's use per month. */
export const BENCHMARK_REAL = !!DS.benchmark
export function simFactor(y: number, m: number) {
  const b = DS.benchmark?.similarFactor
  if (typeof b === 'number') return b
  if (b) {
    const v = b[`${y}-${String(m + 1).padStart(2, '0')}`]
    if (typeof v === 'number' && v > 0) return v
    const vals = Object.values(b).filter((x) => typeof x === 'number' && x > 0)
    if (vals.length) return vals.reduce((p, q) => p + q, 0) / vals.length
  }
  const x = Math.sin((y * 12 + m + 1) * 12.9898) * 43758.5453 // illustrative placeholder, not a real benchmark
  return 1.08 + 0.3 * (x - Math.floor(x))
}

export const soFar = () => ({
  kwh: kwh(CUR_A, NOW), sek: sek(CUR_A, NOW),
  vsPrevMonth: pct(kwh(CUR_A, NOW), kwh(PREV_A, PREV_A + SPAN)),
  vsLastYear: pct(kwh(CUR_A, NOW), kwh(LY_A, LY_A + SPAN)),
  vsSimilar: pct(kwh(CUR_A, NOW), kwh(CUR_A, NOW) * simFactor(NOW_Y, NOW_M)),
  days: Math.ceil(SPAN / 24),
})

export function forecast() {
  const prev = sek(PREV_A, CUR_A)
  const daily = (sek(CUR_A, NOW) / SPAN) * 24
  const prevDaily = (prev / (CUR_A - PREV_A)) * 24
  const total = sek(CUR_A, NOW) + ((daily + prevDaily) / 2 / 24) * (CUR_END - NOW)
  return { total, prev, vsPrev: pct(total, prev) }
}

// ---------- bills ----------
export interface Invoice { y: number; m: number; amount: number; kwh: number; issued: number; due: number; status: 'paid' | 'overdue' | 'open'; estimated: boolean }
export function invoices(): Invoice[] {
  const out: Invoice[] = []
  if (DS.invoices) {
    for (const i of DS.invoices) {
      const [a, b] = monthRange(i.y, i.m0)
      out.push({ y: i.y, m: i.m0, amount: i.amount, kwh: i.kwh ?? kwh(a, b), issued: i.issued ?? b, due: i.due, status: i.status, estimated: false })
    }
    return out.sort((x, y) => y.y * 12 + y.m - (x.y * 12 + x.m))
  }
  for (let y = ymd(0).y; y <= NOW_Y; y++) for (let m = 0; m < 12; m++) {
    const [a, b] = monthRange(y, m)
    if (a < 0 || b > CUR_A) continue // months not fully covered by data, and the current month, are not billed
    const n = addMonths(y, m, 1)
    const issued = monthStart(n.y, n.m)
    const overdue = y === prevM.y && m === prevM.m
    out.push({ y, m, amount: sek(a, b), kwh: kwh(a, b), issued, due: issued + 7 * 24, status: overdue ? 'overdue' : 'paid', estimated: true })
  }
  return out.reverse()
}

// ---------- prices ----------
export function priceDay(d0: number) {
  const p = Array.from({ length: 24 }, (_, h) => S.price[d0 + h])
  const lo = Math.min(...p), hi_ = Math.max(...p)
  return { p, lo, loH: p.indexOf(lo), hi: hi_, hiH: p.indexOf(hi_), mean: p.reduce((s, v) => s + v, 0) / 24 }
}
export function cheapestWindow(from: number, to: number, len = 3) {
  let best = -1, bestV = Infinity
  for (let i = from; i + len <= to; i++) { const v = avg(S.price, i, i + len); if (v < bestV) { bestV = v; best = i } }
  return { start: best, avg: bestV }
}
export function priciestWindow(from: number, to: number, len = 3) {
  let best = -1, bestV = -Infinity
  for (let i = from; i + len <= to; i++) { const v = avg(S.price, i, i + len); if (v > bestV) { bestV = v; best = i } }
  return { start: best, avg: bestV }
}

// ---------- day detail / insights ----------
export function dayDetail(d0: number) {
  const hours = Array.from({ length: 24 }, (_, h) => ({ kwh: d0 + h < NOW ? S.total[d0 + h] : 0, price: S.price[d0 + h] }))
  const w = Math.min(28 * 24, Math.max(24, d0))
  const normal = kwh(d0 - w, d0) / w
  let peakH = 0
  hours.forEach((x, h) => { if (x.kwh > hours[peakH].kwh) peakH = h })
  return { hours, peakH, peak: hours[peakH].kwh, normal, ratio: normal ? hours[peakH].kwh / normal : 0, total: kwh(d0, d0 + 24), cost: sek(d0, d0 + 24) }
}

/** Biggest spike relative to a normal hour, over the last 14 days. */
export function recentSpike() {
  let best = { i: NOW - 1, ratio: 0 }
  for (let i = Math.max(24, NOW - 14 * 24); i < NOW; i++) {
    const w = Math.min(28 * 24, i)
    const normal = kwh(i - w, i) / w
    const r = normal ? S.total[i] / normal : 0
    if (r > best.ratio) best = { i, ratio: r }
  }
  return { ...best, kwh: S.total[best.i] }
}

/** How much EV charging lands in expensive hours, and what shifting could be worth per year. */
export const HAS_CAR = kwh(Math.max(0, NOW - 365 * 24), NOW, 'car') > 50
export function evInsight() {
  const a = Math.max(0, NOW - 365 * 24)
  let exp = 0, all = 0, save = 0
  const dayCar = new Map<number, { kwh: number; exp: number }>()
  for (let d0 = dayStart(a); d0 < dayStart(NOW); d0 += 24) {
    const ps = Array.from({ length: 24 }, (_, h) => S.price[d0 + h]).sort((x, y) => x - y)
    const mean = ps.reduce((s, v) => s + v, 0) / 24
    const cheap = ps.slice(0, 6).reduce((s, v) => s + v, 0) / 6
    for (let h = 0; h < 24; h++) {
      const c = S.cat.car[d0 + h]
      if (!c) continue
      all += c
      const dd = dayCar.get(d0) ?? { kwh: 0, exp: 0 }
      dd.kwh += c
      if (S.price[d0 + h] > mean * 1.15) { exp += c; dd.exp += c }
      dayCar.set(d0, dd)
      save += (c * Math.max(0, S.price[d0 + h] - cheap)) / 100
    }
  }
  let big = { d0: 0, kwh: 0, exp: 0 }
  dayCar.forEach((v, d0) => { if (v.kwh > big.kwh) big = { d0, ...v } })
  return { share: all ? exp / all : 0, saving: save, bigDay: big.d0, bigKwh: big.kwh, bigShare: big.kwh ? big.exp / big.kwh : 0, annualKwh: all }
}

// ---------- performance ----------
export type Status = 'below' | 'around' | 'above'
export const statusOf = (own: number, sim: number): Status => (own < sim * 0.9 ? 'below' : own > sim * 1.1 ? 'above' : 'around')

export function monthStatuses() {
  const out: { y: number; m: number; status: Status; partial: boolean; missing: boolean }[] = []
  for (let k = -11; k <= 0; k++) {
    const { y, m } = addMonths(NOW_Y, NOW_M, k)
    const [a, b] = monthRange(y, m)
    const own = kwh(a, b)
    out.push({ y, m, status: statusOf(own, own * simFactor(y, m)), partial: b > NOW, missing: a < 0 })
  }
  return out
}

const DH_NORMAL = (() => {
  const w: number[] = []
  for (let k = 0; k < 24; k++) { const e = addMonths(NOW_Y, NOW_M, -k); const s = addMonths(e.y, e.m, -12); const a = monthStart(s.y, s.m), b = monthStart(e.y, e.m); if (a >= 0) w.push(degreeHours(a, b)) }
  return w.reduce((x, y) => x + y, 0) / w.length
})()

/** Rolling 12-month use, weather-adjusted, ending at the start of each month. */
export function annualSeries() {
  const pts: { y: number; m: number; own: number; typical: number }[] = []
  for (let k = 0; k <= 23; k++) {
    const e = addMonths(NOW_Y, NOW_M, -k)
    const s = addMonths(e.y, e.m, -12)
    const a = monthStart(s.y, s.m), b = monthStart(e.y, e.m)
    if (a < 0) break
    const heat = kwh(a, b, 'heating')
    const dh = degreeHours(a, b) || 1
    const own = kwh(a, b) - heat + heat * (DH_NORMAL / dh)
    pts.unshift({ y: e.y, m: e.m, own, typical: own * (1.3 + 0.04 * Math.sin(k)) })
  }
  return pts
}

// ---------- timeline ----------
export type EventKind = 'usage' | 'price' | 'bill' | 'summary'
export interface Ev { kind: EventKind; t: number; t2?: number; kwh?: number; amount?: number; high?: number; neg?: number; count?: number }

export function events(): Ev[] {
  const out: Ev[] = []
  // monthly summaries and bills
  for (let k = 0; k >= -6; k--) {
    const { y, m } = addMonths(NOW_Y, NOW_M, k)
    const first = monthStart(y, m)
    if (first > NOW) continue
    const p = addMonths(y, m, -1)
    const [a, b] = monthRange(p.y, p.m)
    if (a >= 0) {
      out.push({ kind: 'summary', t: first + 9, kwh: kwh(a, b), amount: sek(a, b), t2: a })
      out.push({ kind: 'bill', t: first, amount: sek(a, b), t2: first + 7 * 24 })
    }
  }
  // unusually high days
  const dayTot = (d0: number) => kwh(d0, d0 + 24)
  for (let d0 = Math.max(24 * 28, dayStart(NOW) - 24 * 180); d0 < dayStart(NOW); d0 += 24) {
    const base = kwh(d0 - 28 * 24, d0) / 28
    if (base > 0 && dayTot(d0) > base * 1.4) out.push({ kind: 'usage', t: d0 + 24 + 9, t2: d0, kwh: dayTot(d0) })
  }
  // price alerts grouped
  let run: { a: number; b: number; high: number; neg: number; n: number } | null = null
  const flush = () => { if (run && run.n) out.push({ kind: 'price', t: run.b, t2: run.a, high: run.high, neg: run.neg, count: run.high + run.neg }); run = null }
  for (let d0 = Math.max(0, dayStart(NOW) - 24 * 180); d0 <= dayStart(NOW); d0 += 24) {
    const pd = priceDay(d0)
    const high = pd.hi >= 200 ? 1 : 0, neg = pd.lo < 0 ? 1 : 0
    if (!high && !neg) { if (run && d0 - run.b > 24) flush(); continue }
    if (run && d0 - run.b <= 24 && (d0 - run.a) / 24 < 9) { run.b = d0; run.high += high; run.neg += neg; run.n++ } else { flush(); run = { a: d0, b: d0, high, neg, n: 1 } }
  }
  flush()
  return out.filter((e) => e.t <= NOW + 24).sort((x, y) => y.t - x.t)
}
export const newEventsCount = () => events().filter((e) => e.t > NOW - 5 * 24).length

// ---------- wrapped ----------
export function wrapped() {
  const a = Math.max(0, monthStart(NOW_Y, 0))
  const lyA = monthStart(NOW_Y - 1, 0)
  const lyB = lyA + (NOW - a)
  let bigD = a, bigK = 0
  for (let d0 = a; d0 < NOW; d0 += 24) { const v = kwh(d0, d0 + 24); if (v > bigK) { bigK = v; bigD = d0 } }
  let negH = 0
  for (let i = a; i < NOW; i++) if (S.price[i] < 0) negH++
  return { kwh: kwh(a, NOW), sek: sek(a, NOW), hasLy: lyA >= 0, vsLy: pct(kwh(a, NOW), kwh(lyA, lyB)), bigD, bigK, topCat: categories(a, NOW)[0], negH, today0: TODAY0 }
}
