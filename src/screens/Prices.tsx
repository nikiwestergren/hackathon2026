import { useApp } from '../ctx'
import { avg, cheapestWindow, kwh, priceDay, priciestWindow, FEES, ymd } from '../data/calc'
import { NOW, S, TODAY0 } from '../data/gen'
import { BarChart } from '../ui/Charts'
import { Link, PageHeader } from '../ui/bits'

export default function Prices() {
  const { t, ore, hour, sek } = useApp()
  const pd = priceDay(TODAY0)
  const nowH = ymd(NOW).h
  const cur = S.price[NOW]
  const lvl = cur < pd.mean * 0.85 ? 'cheap' : cur > pd.mean * 1.15 ? 'expensive' : 'normal'
  const w1 = cheapestWindow(NOW, TODAY0 + 24), w2 = priciestWindow(NOW, TODAY0 + 24)
  const win = (s: number) => `${hour(ymd(s).h)}–${hour((ymd(s).h + 3) % 24)}`
  const hourly = kwh(NOW - 168, NOW) / 168
  const bars = pd.p.map((p, h) => ({
    value: p, label: h % 6 === 0 ? String(h).padStart(2, '0') : '',
    color: p < pd.mean * 0.85 ? 'var(--good)' : p > pd.mean * 1.15 ? 'var(--primary)' : '#8C8279', title: `${hour(h)}: ${ore(p)}`,
  }))
  return (
    <>
      <PageHeader title={t('prices.title')} back={{ name: 'home' }} />
      <div className="two-col">
        <section className="card">
          <h2 className="eyebrow">{t('prices.sub')}</h2>
          <p className="muted small">{t('prices.right', { t: hour(nowH) })}</p>
          <div className="giant ink">{Math.round(cur)} <span className="muted small">{t('unit.ore')}</span></div>
          <strong>{t(`prices.${lvl}` as never)}</strong>
          <p className="muted small">{t('prices.today')}</p>
          <BarChart bars={bars} selected={nowH} label={t('prices.chart')} yFormat={(v) => String(Math.round(v))} labelEvery={1} />
          <div className="row between muted small"><span>{t('prices.low', { p: Math.round(pd.lo), t: hour(pd.loH) })}</span><span>{t('prices.high', { p: Math.round(pd.hi), t: hour(pd.hiH) })}</span></div>
        </section>
        <div className="col">
          <section className="card dashed">
            <strong>{t('prices.tomorrow')}</strong>
            <p className="muted">{t('prices.arrive')}</p>
          </section>
          <section className="card">
            <span className="eyebrow">{t('prices.cost')}</span>
            <div className="big-num">{sek(hourly * (cur / 100 + FEES))}</div>
            <p className="muted small">{t('prices.costNote')} ({avg(S.price, NOW, NOW + 1) > 0 ? '' : ''}{hourly.toFixed(1)} kWh)</p>
            <p>{t('prices.ahead', { w2: win(w2.start), w1: win(w1.start), p: ore(w1.avg) })}</p>
            <Link to={{ name: 'coach' }} className="textlink">{t('prices.move')} →</Link>
          </section>
        </div>
      </div>
    </>
  )
}
