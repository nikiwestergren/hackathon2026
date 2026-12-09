import { useApp } from '../ctx'
import { dayDetail } from '../data/calc'
import { BarChart } from '../ui/Charts'
import { PageHeader } from '../ui/bits'

export default function Day({ d0 }: { d0: number }) {
  const { t, date, kwh, sek, hour, num } = useApp()
  const d = dayDetail(d0)
  const bars = d.hours.map((h, i) => ({ value: h.kwh, label: i % 3 === 0 ? String(i).padStart(2, '0') : '', color: i === d.peakH ? 'var(--primary)' : '#D2C4B8', title: `${hour(i)}: ${kwh(h.kwh)}` }))
  return (
    <>
      <PageHeader title={date(d0, { weekday: 'long', day: 'numeric', month: 'long' })} back={{ name: 'events' }} />
      <section className="card">
        <p className="muted small">{t('day.title')}</p>
        <p><strong>{t('day.peak', { kwh: kwh(d.peak), t: hour(d.peakH), n: Math.round(d.ratio) })}</strong></p>
        <BarChart bars={bars} label={t('day.chart')} yFormat={(v) => num(v, 1)}
          overlays={[{ name: 'p', color: 'var(--ink)', values: d.hours.map((h) => h.price) }]} />
        <p className="muted small">{t('day.total', { kwh: kwh(d.total), amt: sek(d.cost) })}</p>
      </section>
    </>
  )
}
