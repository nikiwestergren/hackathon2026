import { useMemo } from 'react'
import { brand } from '../brand'
import { useApp } from '../ctx'
import { BENCHMARK_REAL, CUR_A, NOW_M, NOW_Y, SPAN, annualSeries, kwh as kwhR, monthStatuses, simFactor } from '../data/calc'
import { NOW } from '../data/gen'
import { LineChart, RangeStrip } from '../ui/Charts'
import { Link, PageHeader } from '../ui/bits'

export default function Performance() {
  const { t, month, kwh, num, pct, date } = useApp()
  const own = kwhR(CUR_A, NOW)
  const sim = own * simFactor(NOW_Y, NOW_M)
  const status = own < sim * 0.9 ? 'below' : own > sim * 1.1 ? 'above' : 'around'
  const months = useMemo(() => monthStatuses(), [])
  const ann = useMemo(() => annualSeries(), [])
  const hasAnnual = ann.length >= 2
  const last = ann[ann.length - 1], first = ann[0]
  const vsTyp = hasAnnual ? last.own / last.typical - 1 : 0
  const change = hasAnnual ? last.own / first.own - 1 : 0
  const label = (p: { y: number; m: number }) => `${month(p.m).slice(0, 3)} ${String(p.y).slice(2)}`
  return (
    <>
      <PageHeader title={t('perf.title')} back={{ name: 'home' }} />
      <div className="two-col">
        <section className="card">
          <span className="eyebrow">{t('perf.soFar', { month: month(NOW_M) }).toUpperCase()}</span>
          <div className="giant ink">{kwh(own)}</div>
          <strong>{t(`perf.status.${status}` as never)}</strong>
          <p className="muted small">{t('perf.avg', { n: kwh(sim) })}</p>
          <RangeStrip lo={sim * 0.63} hi={sim * 1.4} avg={sim} you={own} format={(v) => num(v)} />
          <p className="muted small">{t('perf.range', { lo: num(sim * 0.63), hi: num(sim * 1.4), n: Math.ceil(SPAN / 24) })}</p>
        </section>
        <section className="card">
          <h2>{t('perf.monthly')}</h2>
          <div className="months">
            {months.map((m) => (
              <div key={`${m.y}-${m.m}`} className="mdot">
                <i className={m.status} style={{ ...(m.partial ? { outline: '2px dashed var(--muted)', outlineOffset: 2 } : {}), ...(m.missing ? { opacity: 0.2 } : {}) }} />
                <span>{month(m.m).slice(0, 3)}</span>
              </div>
            ))}
          </div>
          <div className="legend-row small">
            <span><i className="sw below" /> {t('perf.legendBelow')}</span><span><i className="sw around" /> {t('perf.legendAround')}</span><span><i className="sw above" /> {t('perf.legendAbove')}</span>
          </div>
          <p className="note-box">💡 {t(BENCHMARK_REAL ? 'perf.note' : 'perf.noteIllustrative')}</p>
        </section>
      </div>
      {hasAnnual && <>
      <section className="card">
        <span className="eyebrow">{t('perf.annual').toUpperCase()}</span>
        <div className="giant ink">{t('perf.perYear', { kwh: num(last.own) })}</div>
        <p className="muted small">{t('perf.annualSub')}</p>
        <div className="legend-row small">
          <span><i className="ln" style={{ background: 'var(--primary)' }} /> {t('perf.you')} <strong>{num(last.own)}</strong></span>
          <span><i className="ln dashed" /> {t('perf.typical')} <strong>{num(last.typical)}</strong></span>
        </div>
        <LineChart label={t('perf.annual')} yFormat={(v) => num(v)} xLabels={ann.map((p, i) => (i === 0 || i === ann.length - 1 || i === Math.floor(ann.length / 2) ? label(p) : ''))}
          series={[{ name: 'typ', values: ann.map((p) => p.typical), color: '#8C8279', dashed: true }, { name: 'own', values: ann.map((p) => p.own), color: brand.colors.primary }]} />
        <p><strong>{t(vsTyp <= 0 ? 'perf.vsTypicalLess' : 'perf.vsTypicalMore', { p: pct(vsTyp) })}</strong></p>
        <p className="muted small">{t('perf.typRange', { lo: num(last.typical * 0.8), hi: num(last.typical * 1.2) })}</p>
      </section>
      <section className="card">
        <h2>{t('perf.changed')}</h2>
        <p>{t('perf.changedText', { dir: t(change <= 0 ? 'perf.decreased' : 'perf.increased'), p: pct(change), a: label(first), b: label(last) })}</p>
        <Link to={{ name: 'coach' }} className="textlink">{t('coach.q.similar')} →</Link>
      </section>
      </>}
      <span hidden>{date(NOW, {})}</span>
    </>
  )
}
