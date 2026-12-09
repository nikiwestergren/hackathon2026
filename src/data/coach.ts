import type { Ctx, Route } from '../ctx'
import { HAS_CAR, CUR_A, NOW_M, NOW_Y, PREV_A, SPAN, addMonths, avg, categories, cheapestWindow, evInsight, forecast, kwh, priciestWindow, sek, simFactor, soFar, statusOf, ymd } from './calc'
import { DS, NOW, S, TODAY0 } from './gen'

export type QId = 'where' | 'bill' | 'budget' | 'similar' | 'why' | 'prices'
export const QIDS: QId[] = ['where', 'bill', 'budget', 'similar', 'why', 'prices']
export interface Answer { text: string; bullets?: string[]; link?: { to: Route; label: string } }
export const BUDGET = DS.meta.monthlyBudget

const KEYWORDS: Record<QId, RegExp> = {
  where: /use[sd]? (the )?most|where|heating|standby|vad använder|vart|uppvärm|förbrukning|usage/i,
  bill: /bill|lower|save|cut|sänk|faktura|spara/i,
  budget: /budget/i,
  similar: /similar|compare|neighbo|liknande|jämför|grann/i,
  why: /why|more than|increase|varför|mer än|ökat/i,
  prices: /cheap|price|tomorrow|spot|billig|pris|imorgon|i morgon|elpris/i,
}
export const matchQuestion = (text: string): QId | null => (QIDS.find((q) => KEYWORDS[q].test(text)) ?? null)

export function answer(id: QId, c: Ctx): Answer {
  const { t, kwh: fk, sek: fs, pct, ore, hour } = c
  const monthName = c.month(NOW_M)
  const prevName = c.month(addMonths(NOW_Y, NOW_M, -1).m)
  const price = sek(NOW - 8760, NOW) / (kwh(NOW - 8760, NOW) || 1)
  switch (id) {
    case 'where': {
      if (!DS.hasBreakdown) return { text: t('coach.fallback') }
      const r = categories(CUR_A, NOW)
      return {
        text: t('ans.where', { month: monthName, c1: fk(r[0].kwh), c1p: pct(r[0].share), c2: t(`cat.${r[1].cat}` as never), c2p: pct(r[1].share), c3: t(`cat.${r[2].cat}` as never), c3p: pct(r[2].share), standby: fk(kwh(CUR_A, NOW, 'alwaysOn')) }),
        link: { to: { name: 'usage' }, label: t('coach.open.usage') },
      }
    }
    case 'bill': {
      const ev = evInsight()
      const yearHeat = kwh(NOW - 8760, NOW, 'heating'), yearStandby = kwh(NOW - 8760, NOW, 'alwaysOn')
      return {
        text: t('ans.billIntro'),
        bullets: [
          ...(HAS_CAR ? [t('ans.billEv', { amt: fs(ev.saving) })] : []),
          ...(DS.hasBreakdown ? [t('ans.billHeat', { amt: fs(yearHeat * 0.05 * price) }), t('ans.billStandby', { amt: fs(yearStandby * 0.2 * price) })] : []),
        ],
        link: { to: { name: 'bill' }, label: t('coach.open.bill') },
      }
    }
    case 'budget': {
      const f = forecast()
      const over = f.total > BUDGET
      return {
        text: `${t('ans.budget', { budget: fs(BUDGET), used: fs(soFar().sek), fc: fs(f.total), diff: fs(Math.abs(f.total - BUDGET)), dir: t(over ? 'above' : 'below') })} ${t(over ? 'ans.budgetOver' : 'ans.budgetUnder')}`,
        link: { to: { name: 'bill' }, label: t('coach.open.bill') },
      }
    }
    case 'similar': {
      const own = kwh(CUR_A, NOW), sim = own * simFactor(NOW_Y, NOW_M)
      return {
        text: t('ans.similar', { month: monthName, p: pct(own / sim - 1), dir: t(own < sim ? 'less' : 'more'), status: t(`ans.status.${statusOf(own, sim)}` as never) }),
        link: { to: { name: 'performance' }, label: t('coach.open.performance') },
      }
    }
    case 'why': {
      const cur = kwh(CUR_A, NOW), prev = kwh(PREV_A, PREV_A + SPAN)
      let big = CUR_A, bigK = 0
      for (let d0 = CUR_A; d0 < NOW; d0 += 24) { const v = kwh(d0, d0 + 24); if (v > bigK) { bigK = v; big = d0 } }
      return {
        text: `${t('ans.why', { month: monthName, p: pct(cur / prev - 1), dir: t(cur >= prev ? 'more' : 'less'), prev: prevName, t1: c.num(avg(S.temp, CUR_A, NOW), 1), t2: c.num(avg(S.temp, PREV_A, PREV_A + SPAN), 1) })} ${t('ans.whyDay', { day: c.date(big, { weekday: 'long', day: 'numeric', month: 'long' }), kwh: fk(bigK) })}`,
        link: { to: { name: 'compare', vs: 'month' }, label: t('coach.open.compare') },
      }
    }
    case 'prices': {
      const to = TODAY0 + 24
      const lo = cheapestWindow(NOW, to), hi = priciestWindow(NOW, to)
      const win = (s: number) => `${hour(ymd(s).h)}–${hour((ymd(s).h + 3) % 24)}`
      return {
        text: t('ans.prices', { w1: win(lo.start), p1: ore(lo.avg), w2: win(hi.start), p2: ore(hi.avg) }),
        link: { to: { name: 'prices' }, label: t('coach.open.prices') },
      }
    }
  }
}
