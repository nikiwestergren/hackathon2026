import { brand } from '../brand'
import { useApp } from '../ctx'
import { HAS_CAR, NOW_M, NOW_Y, addMonths, categories, evInsight, kwh, monthRange, sek } from '../data/calc'
import { CATS, DS } from '../data/gen'
import { BarChart, ShareBars } from '../ui/Charts'
import { Link, PageHeader } from '../ui/bits'

export default function Report() {
  const { t, month, sek: fs, kwh: fk, pct, date } = useApp()
  const p = addMonths(NOW_Y, NOW_M, -1)
  const [a, b] = monthRange(p.y, p.m)
  const cats = categories(a, b)
  const ev = evInsight()
  const bars = Array.from({ length: 12 }, (_, k) => {
    const mm = addMonths(p.y, p.m, k - 11); const [s, e] = monthRange(mm.y, mm.m)
    return { value: sek(s, e), label: month(mm.m).slice(0, 1), color: k === 11 ? 'var(--primary)' : '#D2C4B8', title: `${month(mm.m)} ${mm.y}: ${fs(sek(s, e))}` }
  })
  return (
    <>
      <PageHeader title={t('report.title')} back={{ name: 'home' }} />
      <section className="card">
        <span className="eyebrow">{month(p.m).toUpperCase()} {p.y}</span>
        <div className="two-stat">
          <div><div className="muted small">{t('report.cost')}</div><div className="giant ink">{fs(sek(a, b))}</div></div>
          <div><div className="muted small">{t('report.electricity')}</div><div className="giant ink">{fk(kwh(a, b))}</div></div>
        </div>
        <span className="eyebrow">{t('report.last12').toUpperCase()}</span>
        <BarChart bars={bars} height={170} label={t('report.last12')} yFormat={(v) => String(Math.round(v))} />
      </section>
      {DS.hasBreakdown && (
      <section className="card">
        <h2 className="eyebrow">{t('report.what').toUpperCase()}</h2>
        <ShareBars rows={cats.map((r) => ({ label: t(`cat.${r.cat}` as never), value: `${fk(r.kwh)} · ${Math.round(r.share * 100)}%`, share: r.share, color: brand.catColors[CATS.indexOf(r.cat)] }))} />
      </section>
      )}
      <section className="card dark">
        <span className="eyebrow light">{t('report.one', { month: month(NOW_M) }).toUpperCase()}</span>
        <p className="dark-title">{HAS_CAR ? t('home.coachEv', { p: pct(ev.share) }) : t('coach.q.bill')}</p>
        <p className="light-text">{HAS_CAR ? t('home.coachEvSub', { amt: fs(Math.round(ev.saving / 10) * 10), day: date(ev.bigDay, { weekday: 'long' }), kwh: fk(ev.bigKwh), p: pct(ev.bigShare) }) : t('coach.d.bill')}</p>
        <Link to={{ name: 'coach' }} className="btn btn-light">{t('report.ask')}</Link>
      </section>
    </>
  )
}
