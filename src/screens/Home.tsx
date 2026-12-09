import { useApp } from '../ctx'
import { HAS_CAR, HAS_LY, CUR_A, NOW_M, NOW_Y, addMonths, categories, evInsight, forecast, invoices, newEventsCount, priceDay, recentSpike, soFar, ymd, dayStart } from '../data/calc'
import { DS, NOW, S, TODAY0 } from '../data/gen'
import { brand } from '../brand'
import { CATS } from '../data/gen'
import { Donut } from '../ui/Charts'
import House from '../ui/House'
import { IconArrow, IconBell, IconChevron, IconDoc, IconTrend } from '../ui/Icons'
import { Delta, Link } from '../ui/bits'

export default function Home() {
  const { t, date, month, sek, kwh, ore, pct, name, num, hour } = useApp()
  const sf = soFar(), fc = forecast()
  const cats = categories(CUR_A, NOW)
  const top = cats[0]
  const invs = invoices()
  const inv = invs[0]
  const HB = DS.hasBreakdown
  const spike = recentSpike()
  const ev = evInsight()
  const pd = priceDay(TODAY0)
  const prev = addMonths(NOW_Y, NOW_M, -1)
  const prevPrevCost = invs[1]
  const nNew = newEventsCount()
  const share = (c: string) => Math.round((cats.find((r) => r.cat === c)?.share ?? 0) * 100)
  const spikeDay = dayStart(spike.i)
  const spikeWhen = `${date(spikeDay, { weekday: 'long' })} ${hour(ymd(spike.i).h)}`
  return (
    <>
      <div className="home-top">
        <div>
          <p className="greet">{t('home.morning', { name })}</p>
          <h1 className="date-h">{date(NOW, { weekday: 'long', day: 'numeric', month: 'long' })}</h1>
        </div>
        <Link to={{ name: 'events' }} className="icon-btn bell" label={t('home.timeline', { n: nNew })}><IconBell />{nNew > 0 && <span className="dot" />}</Link>
      </div>

      <div className="home-grid">
        <div className="col">
          <Link to={{ name: 'usage' }} className="card hero" label={t('home.where')}>
            <div className="hero-temp">{num(S.temp[NOW - 1], 0)} °C</div>
            <House />
            {HB && <span className="chip chip-a">{t('cat.heating')} {share('heating')}%</span>}
            {HB && <span className="chip chip-b">{t('cat.car')} {share('car')}%</span>}
          </Link>

          <section className="card" aria-labelledby="sofar">
            <div className="row between">
              <h2 id="sofar" className="eyebrow">{t('home.soFar', { month: month(NOW_M) })}</h2>
              <Link to={{ name: 'report' }} className="textlink">{t('home.report')}</Link>
            </div>
            <Link to={{ name: 'bill' }} className="big-num">{sek(sf.sek)} <span className="muted small">{kwh(sf.kwh)} · {t('home.days', { n: sf.days })}</span></Link>
            <div className="trio">
              <Link to={{ name: 'compare', vs: 'month' }} className="trio-i" label={`${t('home.vsMonth', { month: month(prev.m) })}`}>
                <span className="muted small">{t('home.vsMonth', { month: month(prev.m) })}</span><Delta ratio={sf.vsPrevMonth} /></Link>
              {HAS_LY && (
              <Link to={{ name: 'compare', vs: 'year' }} className="trio-i">
                <span className="muted small">{t('home.vsYear', { month: month(NOW_M).slice(0, 3), year: NOW_Y - 1 })}</span><Delta ratio={sf.vsLastYear} /></Link>
              )}
              <Link to={{ name: 'performance' }} className="trio-i">
                <span className="muted small">{t('home.vsSimilar')}</span><Delta ratio={sf.vsSimilar} /></Link>
            </div>
            {HB && (
            <Link to={{ name: 'usage' }} className="where-row">
              <span className="eyebrow">{t('home.whereItGoes')}</span>
              <div className="where-body">
                <Donut data={cats.map((r) => ({ value: r.kwh, color: brand.catColors[CATS.indexOf(r.cat)] }))} size={96} label={t('home.whereItGoes')} />
                <ul className="legend">
                  {cats.slice(0, 4).map((r) => <li key={r.cat}><i style={{ background: brand.catColors[CATS.indexOf(r.cat)] }} />{t(`cat.${r.cat}` as never)} {pct(r.share)}%</li>)}
                </ul>
              </div>
            </Link>
            )}
          </section>

          <Link to={{ name: 'prices' }} className="card price-card">
            <div className="row between"><span className="eyebrow">{t('home.spot')}</span><span className="muted small">{t('home.now')} <strong>{ore(S.price[NOW])}</strong></span></div>
            <Spark prices={pd.p} nowH={ymd(NOW).h} />
          </Link>
        </div>

        <div className="col">
          <section className="card hero-red">
            <div className="eyebrow light">{t('home.forecast')}</div>
            <p className="hero-red-text">{HB ? t('home.forecastText', { month: month(NOW_M), amt: sek(Math.round(fc.total / 10) * 10), p: pct(fc.vsPrev), dir: t(fc.vsPrev >= 0 ? 'above' : 'below'), prev: month(prev.m), top: t(`cat.${top.cat}` as never) }) : t('home.forecastTextNoCat', { month: month(NOW_M), amt: sek(Math.round(fc.total / 10) * 10), p: pct(fc.vsPrev), dir: t(fc.vsPrev >= 0 ? 'above' : 'below'), prev: month(prev.m) })}</p>
            <Link to={{ name: 'coach' }} className="btn btn-light">{t('home.forecastCta')} <IconArrow /></Link>
            {inv && (
            <Link to={{ name: 'bill' }} className="latest-bill">
              <IconDoc /><span><strong>{sek(inv.amount)}</strong> · {t('home.due', { d: date(inv.due, { day: 'numeric', month: 'short' }) })}</span>
              <span className={`pill ${inv.status}`}>{t(inv.status === 'overdue' ? 'home.overdue' : inv.status === 'open' ? 'bill.open' : 'home.paid')}</span><IconChevron />
            </Link>
            )}
          </section>

          <Link to={{ name: 'day', d0: spikeDay }} className="card row-card">
            <span className="round"><IconTrend /></span>
            <span><strong>{t('home.spike', { when: spikeWhen, kwh: kwh(spike.kwh), n: Math.round(spike.ratio) })}</strong></span><IconChevron />
          </Link>

          <Link to={{ name: 'coach' }} className="card dark">
            <div className="row between"><span className="eyebrow light"><i className="coach-dot" /> {t('home.coach')}</span><IconArrow /></div>
            <p className="dark-title">{HAS_CAR ? t('home.coachEv', { p: pct(ev.share) }) : t('coach.q.bill')}</p>
            <p className="light-text">{HAS_CAR ? t('home.coachEvSub', { amt: sek(Math.round(ev.saving / 10) * 10), day: date(ev.bigDay, { weekday: 'long' }), kwh: kwh(ev.bigKwh), p: pct(ev.bigShare) }) : t('coach.d.bill')}</p>
          </Link>

          {invs.length > 2 && (
          <Link to={{ name: 'coach' }} className="card row-card">
            <span className="round"><IconDoc /></span>
            <span><strong>{t('home.monthCost', { month: month(prev.m), amt: sek(prevPrevCost.amount), p: pct(prevPrevCost.amount / (invs[2]?.amount ?? prevPrevCost.amount) - 1), dir: t(prevPrevCost.amount >= (invs[2]?.amount ?? 0) ? 'more' : 'less'), prev: month(addMonths(NOW_Y, NOW_M, -2).m) })}</strong></span><IconChevron />
          </Link>
          )}
        </div>
      </div>
    </>
  )
}

function Spark({ prices, nowH }: { prices: number[]; nowH: number }) {
  const max = Math.max(...prices), min = Math.min(0, ...prices)
  const mean = prices.reduce((s, v) => s + v, 0) / prices.length
  return (
    <svg viewBox="0 0 240 56" preserveAspectRatio="none" className="spark" aria-hidden="true">
      {prices.map((p, h) => {
        const hgt = Math.max(2, ((p - min) / (max - min || 1)) * 48)
        return <rect key={h} x={h * 10 + 1} y={52 - hgt} width="8" height={hgt} rx="2" fill={p < mean * 0.85 ? 'var(--good)' : p > mean * 1.15 ? 'var(--primary)' : '#8C8279'} opacity={h === nowH ? 1 : 0.5} />
      })}
    </svg>
  )
}
