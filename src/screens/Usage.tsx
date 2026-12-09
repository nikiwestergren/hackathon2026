import { useMemo, useState } from 'react'
import { brand } from '../brand'
import { useApp } from '../ctx'
import { categories, periodView, ymd, type Period } from '../data/calc'
import { CATS, NOW } from '../data/gen'
import { BarChart, ShareBars } from '../ui/Charts'
import { IconArrow, IconChevron } from '../ui/Icons'
import { Link, PageHeader, Segmented } from '../ui/bits'

export default function Usage() {
  const { t, unit, setUnit, kwh, sek, num, date, month, unitSek, data } = useApp()
  const [period, setPeriod] = useState<Period>('month')
  const [anchor, setAnchor] = useState(NOW - 1)
  const [showPrice, setShowPrice] = useState(false)
  const [showTemp, setShowTemp] = useState(false)
  const view = useMemo(() => periodView(period, anchor), [period, anchor])
  const cats = useMemo(() => categories(view.a, view.b), [view])
  const totKwh = view.bars.reduce((s, b) => s + b.kwh, 0), totSek = view.bars.reduce((s, b) => s + b.sek, 0)

  const title = period === 'day' ? date(view.a, { weekday: 'long', day: 'numeric', month: 'long' })
    : period === 'week' ? `${date(view.a, { day: 'numeric', month: 'short' })} – ${date(view.b - 1, { day: 'numeric', month: 'short' })}`
    : period === 'month' ? `${month(ymd(view.a).m)} ${ymd(view.a).y}` : String(ymd(view.a).y)
  const label = (s: number) => {
    if (view.kind === 'hour') return ymd(s).h % 3 === 0 ? String(ymd(s).h).padStart(2, '0') : ''
    if (view.kind === 'month') return month(ymd(s).m).slice(0, 1)
    return period === 'week' ? date(s, { weekday: 'short' }) : String(ymd(s).d)
  }
  const bars = view.bars.map((b) => ({
    value: unit === 'kwh' ? b.kwh : b.sek, label: label(b.s), future: b.future,
    title: `${view.kind === 'hour' ? `${String(ymd(b.s).h).padStart(2, '0')}:00` : date(b.s, view.kind === 'month' ? { month: 'long' } : { weekday: 'short', day: 'numeric', month: 'short' })}: ${kwh(b.kwh)} · ${sek(b.sek)}`,
  }))
  const overlays = [
    ...(showPrice ? [{ name: 'price', color: 'var(--ink)', values: view.bars.map((b) => (b.price === null ? null : b.price)) }] : []),
    ...(showTemp ? [{ name: 'temp', color: '#8C8279', dashed: true, values: view.bars.map((b) => (b.future ? null : b.temp)) }] : []),
  ]
  const drill = (i: number) => {
    const b = view.bars[i]
    if (period === 'year') { setPeriod('month'); setAnchor(b.s) } else if (period !== 'day') { setPeriod('day'); setAnchor(b.s) }
  }
  const change = (p: Period) => { setPeriod(p); setAnchor(p === 'day' ? NOW - 1 : anchor) }

  return (
    <>
      <PageHeader title={t('usage.title')} right={<Segmented value={unit} onChange={setUnit} label={t('usage.title')} options={[{ id: 'kwh', label: t('unit.kwh') }, { id: 'sek', label: unitSek }]} />} />
      <Segmented<Period> value={period} onChange={change} label={t('usage.title')} options={(['day', 'week', 'month', 'year'] as Period[]).map((p) => ({ id: p, label: t(`period.${p}` as never) }))} />
      <div className={data.hasBreakdown ? 'two-col' : ''}>
        <section className="card">
          <div className="row between period-nav">
            <button type="button" className="icon-btn" disabled={view.prev === null} aria-label={t('usage.prev')} onClick={() => view.prev !== null && setAnchor(view.prev)}><IconChevron dir="left" /></button>
            <strong>{title}</strong>
            <button type="button" className="icon-btn" disabled={view.next === null} aria-label={t('usage.next')} onClick={() => view.next !== null && setAnchor(view.next)}><IconChevron /></button>
          </div>
          <p className="muted small center">{t('usage.total')}: <strong>{kwh(totKwh)}</strong> · <strong>{sek(totSek)}</strong></p>
          <BarChart bars={bars} overlays={overlays} label={t('usage.chart')} onSelect={period === 'day' ? undefined : drill} labelEvery={view.kind === 'day' && period === 'month' ? 2 : 1}
            yFormat={(v) => num(v)} />
          <div className="chips">
            <button type="button" className="chip-btn" aria-pressed={showPrice} onClick={() => setShowPrice(!showPrice)}><i className="ln" style={{ background: 'var(--ink)' }} />{t('overlay.price')}</button>
            <button type="button" className="chip-btn" aria-pressed={showTemp} onClick={() => setShowTemp(!showTemp)}><i className="ln dashed" />{t('overlay.temp')}</button>
          </div>
        </section>
        {data.hasBreakdown && (
        <section className="card">
          <div className="row between"><h2>{t('usage.where')}</h2><span className="muted small">{title}</span></div>
          <ShareBars rows={cats.map((r) => ({ label: t(`cat.${r.cat}` as never), value: `${kwh(r.kwh)} · ${Math.round(r.share * 100)}%`, share: r.share, color: brand.catColors[CATS.indexOf(r.cat)] }))} />
          <p className="muted small">{t('usage.estimated')}</p>
          <Link to={{ name: 'coach' }} className="textlink">{t('usage.ask')} <IconArrow /></Link>
        </section>
        )}
      </div>
    </>
  )
}
