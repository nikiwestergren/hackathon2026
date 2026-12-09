import { useMemo, useState } from 'react'
import { useApp, type Route } from '../ctx'
import { addMonths, dayStart, events, ymd, type Ev } from '../data/calc'
import { IconBell, IconChart, IconDoc, IconTrend, IconChevron } from '../ui/Icons'
import { Link, PageHeader, Segmented } from '../ui/bits'

type F = 'all' | 'usage' | 'prices' | 'bills'
const group = (e: Ev): F => (e.kind === 'usage' || e.kind === 'summary' ? 'usage' : e.kind === 'price' ? 'prices' : 'bills')

export default function Events() {
  const { t, kwh, sek, date, month } = useApp()
  const [f, setF] = useState<F>('all')
  const all = useMemo(() => events(), [])
  const list = all.filter((e) => f === 'all' || group(e) === f)
  const months = [...new Set(list.map((e) => `${ymd(e.t).y}-${ymd(e.t).m}`))]
  void addMonths
  return (
    <>
      <PageHeader title={t('events.title')} back={{ name: 'home' }} />
      <p className="muted">{t('events.sub')}</p>
      <Segmented<F> value={f} onChange={setF} label={t('events.title')} options={[{ id: 'all', label: t('events.all') }, { id: 'usage', label: t('events.usage') }, { id: 'prices', label: t('events.prices') }, { id: 'bills', label: t('events.bills') }]} />
      {list.length === 0 && <p className="muted">{t('events.empty')}</p>}
      {months.map((k) => {
        const [y, m] = k.split('-').map(Number)
        return (
          <section key={k}>
            <h2 className="eyebrow sect">{month(m).toUpperCase()} {y}</h2>
            <div className="card list">
              {list.filter((e) => `${ymd(e.t).y}-${ymd(e.t).m}` === k).map((e, i) => {
                let title = '', sub = '', to: Route = { name: 'home' }, icon = <IconBell />, when = date(e.t, { weekday: 'short', day: 'numeric', month: 'short' })
                if (e.kind === 'summary') { title = t('events.summary', { month: month(ymd(e.t2 ?? e.t).m) }); sub = t('events.summarySub', { kwh: kwh(e.kwh ?? 0) }); to = { name: 'report' }; icon = <IconChart /> }
                if (e.kind === 'bill') { title = t('events.bill'); sub = t('events.billSub', { amt: sek(e.amount ?? 0), d: date(e.t2 ?? e.t, { day: 'numeric', month: 'short' }) }); to = { name: 'bill' }; icon = <IconDoc /> }
                if (e.kind === 'usage') { title = t('events.high'); sub = t('events.highSub', { d: date(e.t2 ?? e.t, { weekday: 'short', day: 'numeric', month: 'short' }) }); to = { name: 'day', d0: dayStart(e.t2 ?? e.t) }; icon = <IconTrend /> }
                if (e.kind === 'price') {
                  title = t('events.price', { n: e.count ?? 0 }); to = { name: 'prices' }
                  sub = [e.high ? t('events.hi', { n: e.high }) : '', e.neg ? t('events.neg', { n: e.neg }) : ''].filter(Boolean).join(' · ')
                  when = e.t2 !== undefined && e.t2 !== dayStart(e.t) ? `${date(e.t2, { day: 'numeric' })}–${date(dayStart(e.t), { day: 'numeric', month: 'short' })}` : date(dayStart(e.t), { day: 'numeric', month: 'short' })
                }
                return (
                  <Link key={i} to={to} className="list-row ev-row">
                    <span className="round">{icon}</span>
                    <span><span className="muted small">{when}</span><br /><strong>{title}</strong><br /><span className="muted small">{sub}</span></span>
                    <IconChevron />
                  </Link>
                )
              })}
            </div>
          </section>
        )
      })}
    </>
  )
}
