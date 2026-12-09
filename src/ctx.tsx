import { createContext, useContext } from 'react'
import { locale, translate, type Key, type Lang } from './i18n'
import { D } from './data/calc'

export type Route =
  | { name: 'welcome' } | { name: 'home' } | { name: 'usage' } | { name: 'coach' } | { name: 'myhome' }
  | { name: 'bill' } | { name: 'compare'; vs: 'month' | 'year' } | { name: 'performance' } | { name: 'prices' }
  | { name: 'events' } | { name: 'report' } | { name: 'profile' } | { name: 'wrapped' } | { name: 'day'; d0: number }

export const routeHash = (r: Route): string => {
  if (r.name === 'compare') return `#compare-${r.vs}`
  if (r.name === 'day') {
    const d = D(r.d0)
    return `#day-${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
  }
  return `#${r.name}`
}

export interface Ctx {
  lang: Lang
  setLang: (l: Lang) => void
  t: (key: Key, vars?: Record<string, string | number>) => string
  num: (n: number, digits?: number) => string
  kwh: (n: number) => string
  sek: (n: number) => string
  ore: (n: number) => string
  pct: (ratio: number) => string
  date: (i: number, o: Intl.DateTimeFormatOptions) => string
  month: (m: number) => string
  hour: (h: number) => string
  /** unit toggle shared by Usage and Compare */
  unit: 'kwh' | 'sek'
  setUnit: (u: 'kwh' | 'sek') => void
  go: (r: Route) => void
  route: Route
  name: string
  budget: number
  fullName: string
  email: string
  unitSek: string
  data: { label: string; source: string; warnings: string[]; hasBreakdown: boolean }
}

export const AppCtx = createContext<Ctx>(null as unknown as Ctx)
export const useApp = () => useContext(AppCtx)

export function makeFormatters(lang: Lang, currency = 'SEK') {
  const loc = locale(lang)
  const nf0 = new Intl.NumberFormat(loc, { maximumFractionDigits: 0 })
  const nf1 = new Intl.NumberFormat(loc, { maximumFractionDigits: 1 })
  const money = new Intl.NumberFormat(loc, { style: 'currency', currency, maximumFractionDigits: 0 })
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
  return {
    t: (key: Key, vars?: Record<string, string | number>) => translate(lang, key, vars),
    num: (n: number, digits = 0) => (digits ? nf1.format(n) : nf0.format(n)),
    kwh: (n: number) => `${(Math.abs(n) < 10 ? nf1 : nf0).format(n)} kWh`,
    sek: (n: number) => money.format(n),
    ore: (n: number) => `${nf0.format(n)} öre`,
    pct: (r: number) => `${nf0.format(Math.abs(r) * 100)}`,
    date: (i: number, o: Intl.DateTimeFormatOptions) => cap(new Intl.DateTimeFormat(loc, { ...o, timeZone: 'UTC' }).format(D(i))),
    month: (m: number) => cap(new Intl.DateTimeFormat(loc, { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, m, 1)))),
    hour: (h: number) => `${String(h).padStart(2, '0')}:00`,
  }
}
