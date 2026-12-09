import { CATS, type Cat, type HomeData } from './contract'

/**
 * Deterministic MOCK data for one demo household (a detached, electrically heated house with an EV).
 * This is the fallback used when no data file is supplied. Nothing here is real.
 * It produces exactly the same structure as a real data file (see contract.ts), so it doubles as the format example.
 */
const START = Date.UTC(2024, 0, 1)
const HOUR = 3_600_000
const hi = (y: number, m0: number, d: number, h = 0) => Math.round((Date.UTC(y, m0, d, h) - START) / HOUR)
const NOW = hi(2026, 11, 9, 10) // Wed 9 Dec 2026, 10:00
const END = hi(2026, 11, 10, 24)

interface Series {
  cat: Record<Cat, Float32Array>
  total: Float32Array
  price: Float32Array
  temp: Float32Array
}

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function generate(): Series {
  const rnd = mulberry32(20261209)
  const gauss = () => Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd())
  const N = END
  const cat = Object.fromEntries(CATS.map((c) => [c, new Float32Array(N)])) as Record<Cat, Float32Array>
  const price = new Float32Array(N)
  const temp = new Float32Array(N)
  const days = N / 24

  let tOff = 0, pLvl = 0
  const BASE = [95, 90, 70, 55, 45, 40, 38, 45, 60, 75, 90, 100]
  for (let d = 0; d < days; d++) {
    const dt = new Date(START + d * 24 * HOUR)
    const month = dt.getUTCMonth()
    const doy = Math.floor((dt.getTime() - Date.UTC(dt.getUTCFullYear(), 0, 0)) / 86_400_000)
    const dow = (dt.getUTCDay() + 6) % 7 // Mon=0
    tOff = 0.8 * tOff + 2.6 * gauss()
    pLvl = 0.7 * pLvl + 0.33 * gauss()
    const mean = 7.5 - 11.5 * Math.cos((2 * Math.PI * (doy - 25)) / 365) + tOff
    const priceMul = Math.exp(pLvl)
    const lowDay = pLvl < -0.35
    for (let h = 0; h < 24; h++) {
      const i = d * 24 + h
      temp[i] = Math.round((mean + 2.8 * Math.sin((2 * Math.PI * (h - 9)) / 24) + 0.5 * gauss()) * 10) / 10
      let shape = h < 6 ? 0.75 : h === 6 ? 0.95 : h <= 8 ? 1.25 : h <= 15 ? 1.0 : h <= 19 ? 1.35 : 1.0
      const summer = month >= 3 && month <= 8
      if (summer && h >= 10 && h <= 15) shape = 0.6
      let p = BASE[month] * priceMul * shape * (1 + 0.06 * gauss())
      if (summer && lowDay && h >= 11 && h <= 15) p = -3 - rnd() * 14
      price[i] = Math.round(p * 10) / 10
    }
    if (d * 24 >= NOW) continue // no consumption in the future

    // --- consumption for this day ---
    const winter = 0.5 + 0.5 * Math.cos((2 * Math.PI * (doy - 15)) / 365) // 1 in Jan, 0 in Jul
    const weekend = dow >= 5
    const hw = 5 * (0.9 + 0.2 * rnd())
    const cook = 2.4 * (0.8 + 0.4 * rnd()) * (weekend ? 1.15 : 1)
    const light = (1.2 + 1.8 * winter) * (0.9 + 0.2 * rnd())
    const other = 3.2 * (0.8 + 0.4 * rnd()) * (weekend ? 1.2 : 1)
    const HW = [0,0,0,0,0,0.12,0.26,0.17,0.04,0.02,0.01,0.01,0.01,0.01,0.01,0.02,0.04,0.08,0.1,0.07,0.03,0.02,0,0]
    const CK = [0,0,0,0,0,0,0.05,0.1,0.05,0.03,0.04,0.12,0.06,0.03,0.04,0.08,0.14,0.2,0.1,0.04,0.02,0,0,0]
    const LT = [0.01,0.01,0.01,0.01,0.01,0.04,0.09,0.09,0.04,0.02,0.01,0.01,0.01,0.01,0.01,0.02,0.05,0.09,0.12,0.13,0.12,0.09,0.05,0.02]
    const OT = [0.02,0.02,0.02,0.02,0.02,0.03,0.05,0.06,0.05,0.04,0.04,0.04,0.05,0.05,0.04,0.05,0.06,0.08,0.09,0.09,0.08,0.06,0.04,0.03]
    for (let h = 0; h < 24; h++) {
      const i = d * 24 + h
      if (i >= NOW) break
      cat.heating[i] = Math.max(0, 16.5 - temp[i]) * 0.075 * (0.92 + 0.16 * rnd())
      cat.hotWater[i] = hw * HW[h]
      cat.alwaysOn[i] = 0.17 + 0.02 * rnd()
      cat.cooking[i] = cook * CK[h]
      cat.lighting[i] = light * LT[h]
      cat.other[i] = other * OT[h] * (0.8 + 0.4 * rnd())
    }
    // washing: ~4 loads a week
    if (rnd() < 0.57) { const h = 8 + Math.floor(rnd() * 12); const i = d * 24 + h; if (i < NOW) cat.washing[i] += 1.1 + 0.8 * rnd() }
    // EV charging: not price-aware, mostly evenings
    if (rnd() < (weekend ? 0.5 : 0.45)) {
      let remaining = 8 + rnd() * rnd() * 30
      let h = 17 + Math.floor(rnd() * 4)
      while (remaining > 0.01) {
        const i = d * 24 + h
        if (i >= NOW) break
        const add = Math.min(7.4, remaining)
        cat.car[i] += add; remaining -= add; h++
      }
    }
  }
  const total = new Float32Array(N)
  for (let i = 0; i < N; i++) for (const c of CATS) total[i] += cat[c][i]
  return { cat, total, price, temp }
}


const r3 = (v: number) => Math.round(v * 1000) / 1000

export function mockHome(): HomeData {
  const S = generate()
  const todayEnd = hi(2026, 11, 9, 24) // tomorrow's prices are not published yet at 10:00
  const categories = Object.fromEntries(CATS.map((c) => [c, Array.from(S.cat[c].subarray(0, NOW), r3)])) as Record<Cat, number[]>
  return {
    version: 1,
    meta: {
      start: new Date(START).toISOString(), customerName: 'Sofia', fullName: 'Sofia Lindqvist', email: 'sofia@example.com',
      homeName: 'Home', currency: 'SEK', monthlyBudget: 2500, feesPerKwh: 0.55, label: 'Mock data',
    },
    hourly: { categories, price: Array.from(S.price.subarray(0, todayEnd), (v) => Math.round(v * 10) / 10), temp: Array.from(S.temp.subarray(0, todayEnd), (v) => Math.round(v * 10) / 10) },
  }
}
