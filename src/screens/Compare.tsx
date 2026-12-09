import { useMemo } from 'react'
import { useApp } from '../ctx'
import { HAS_LY, CUR_A, LY_A, NOW_M, NOW_Y, PREV_A, SPAN, addMonths, kwh as kwhR, sek as sekR } from '../data/calc'
import { NOW } from '../data/gen'
import { LineChart } from '../ui/Charts'
import { Link, PageHeader, Segmented } from '../ui/bits'

export default function Compare({ vs }: { vs: 'month' | 'year' }) {
  const { t, unit, setUnit, month, kwh, sek, pct, num, go, unitSek } = useApp()
  const prev = addMonths(NOW_Y, NOW_M, -1)
  const days = Math.ceil(SPAN / 24)
  const otherA = vs === 'month' ? PREV_A : LY_A
  const fn = unit === 'kwh' ? kwhR : sekR
  const { cur, oth, curTot, othTot } = useMemo(() => {
    const cur: number[] = [], oth: number[] = []
    for (let d = 1; d <= days; d++) { const e = Math.min(24 * d, SPAN); cur.push(fn(CUR_A, CUR_A + e)); oth.push(fn(otherA, otherA + e)) }
    return { cur, oth, curTot: cur[cur.length - 1], othTot: oth[oth.length - 1] }
  }, [days, fn, otherA])
  const otherName = vs === 'month' ? month(prev.m) : `${month(NOW_M)} ${NOW_Y - 1}`
  const fmt = unit === 'kwh' ? kwh : sek
  return (
    <>
      <PageHeader title={t('compare.title')} back={{ name: 'home' }} right={<Segmented value={unit} onChange={setUnit} label={t('compare.title')} options={[{ id: 'kwh', label: t('unit.kwh') }, { id: 'sek', label: unitSek }]} />} />
      <h2 className="section-title">{month(NOW_M)}</h2>
      <p className="muted">{t('compare.sub', { n: days })}</p>
      <Segmented<'month' | 'year'> value={vs} onChange={(v) => go({ name: 'compare', vs: v })} label={t('compare.title')}
        options={[{ id: 'month' as const, label: t('compare.vsMonth', { month: month(prev.m) }) }, ...(HAS_LY ? [{ id: 'year' as const, label: t('compare.vsYear', { month: month(NOW_M), year: NOW_Y - 1 }) }] : [])]} />
      <section className="card">
        <div className="legend-row">
          <span><i className="ln" style={{ background: 'var(--primary)' }} /> {month(NOW_M)} <strong>{fmt(curTot)}</strong></span>
          <span><i className="ln dashed" /> {otherName} <strong>{fmt(othTot)}</strong></span>
        </div>
        <LineChart label={t('compare.chart')} yFormat={(v) => num(v)}
          xLabels={Array.from({ length: days }, (_, i) => (i === 0 || i === days - 1 || (i + 1) % 5 === 0 ? String(i + 1) : ''))}
          series={[{ name: 'other', values: oth, color: '#8C8279', dashed: true }, { name: 'cur', values: cur, color: 'var(--primary)' }]} />
        <p><strong>{t('compare.delta', { p: pct(curTot / (othTot || 1) - 1), dir: t(curTot >= othTot ? 'more' : 'less'), other: otherName })}</strong></p>
        <Link to={{ name: 'coach' }} className="textlink">{t('coach.q.why')} →</Link>
      </section>
      <span hidden>{NOW}</span>
    </>
  )
}
