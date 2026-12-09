import { useMemo } from 'react'
import { useApp } from '../ctx'
import { CUR_A, CUR_END, NOW_M, NOW_Y, addMonths, forecast, invoices, soFar, ymd } from '../data/calc'
import { IconChevron } from '../ui/Icons'
import { Link, PageHeader } from '../ui/bits'

export default function Bill() {
  const { t, sek, kwh, month, date, pct } = useApp()
  const sf = soFar(), fc = forecast()
  const prev = addMonths(NOW_Y, NOW_M, -1)
  const inv = useMemo(() => invoices(), [])
  const years = [...new Set(inv.map((i) => i.y))].filter((y) => y >= NOW_Y - 1)
  const yoy = useMemo(() => {
    const cur = inv.filter((i) => i.y === NOW_Y), ms = new Set(cur.map((i) => i.m))
    const last = inv.filter((i) => i.y === NOW_Y - 1 && ms.has(i.m))
    const a = cur.reduce((s, i) => s + i.amount, 0), b = last.reduce((s, i) => s + i.amount, 0)
    return { r: b ? a / b - 1 : 0, b }
  }, [inv])
  return (
    <>
      <PageHeader title={t('bill.title', { month: month(NOW_M) })} back={{ name: 'home' }} />
      <div className="two-col">
        <section className="card hero-red">
          <div className="eyebrow light">{t('bill.soFar', { n: sf.days })}</div>
          <div className="giant">{sek(sf.sek)}</div>
          <div className="light-text">{t('bill.expected')}: <strong>{sek(fc.total)}</strong> · {date(CUR_END - 24, { day: 'numeric', month: 'short' })}</div>
          <p className="light-text">{t('bill.vsPrev', { amt: sek(Math.abs(fc.total - fc.prev)), dir: t(fc.total >= fc.prev ? 'more' : 'less'), prev: month(prev.m), prevAmt: sek(fc.prev) })}</p>
        </section>
        <section className="card">
          <dl className="stats">
            <div><dt>{t('bill.used')}</dt><dd>{t('bill.kwhSoFar', { kwh: kwh(sf.kwh) })}</dd></div>
            <div><dt>{t('bill.costSoFar')}</dt><dd>{sek(sf.sek)}</dd></div>
            <div><dt>{t('bill.lastMonth')}</dt><dd>{sek(fc.prev)}</dd></div>
          </dl>
          <Link to={{ name: 'coach' }} className="btn btn-secondary">{t('bill.bring')}</Link>
        </section>
      </div>
      <h2 className="eyebrow sect" id="invoices">{t('bill.invoices')}</h2>
      {years.map((y) => (
        <section className="card list" key={y}>
          <div className="list-head"><strong>{t('bill.yearTotal', { year: y, amt: sek(inv.filter((i) => i.y === y).reduce((s, i) => s + i.amount, 0)) })}</strong></div>
          {y === NOW_Y && <p className="muted small pad">{t('bill.yoy', { p: pct(yoy.r), dir: t(yoy.r >= 0 ? 'more' : 'less'), amt: sek(yoy.b) })}</p>}
          {inv.filter((i) => i.y === y).map((i) => (
            <div className="list-row" key={`${i.y}-${i.m}`}>
              <span><strong>{month(i.m)} {i.y}</strong><br /><span className="muted small">{t('bill.due', { d: date(i.due, { day: 'numeric', month: 'short' }) })} · {kwh(i.kwh)}</span></span>
              <span className="right"><strong>{sek(i.amount)}</strong><br /><span className={`pill ${i.status}`}>{t(i.status === 'overdue' ? 'bill.overdue' : i.status === 'open' ? 'bill.open' : 'bill.paid')}</span></span>
            </div>
          ))}
        </section>
      ))}
      <p className="muted small center">{inv.some((i) => i.estimated) ? t('bill.note') : t('bill.noteReal')}</p>
      <span hidden>{CUR_A}{ymd(CUR_A).y}<IconChevron /></span>
    </>
  )
}
