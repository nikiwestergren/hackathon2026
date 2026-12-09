import { useApp } from '../ctx'

export interface BarDatum { value: number; label?: string; color?: string; muted?: boolean; future?: boolean; title?: string }
export interface Line { values: (number | null)[]; color: string; dashed?: boolean; name: string }

const W = 640

/** Bars with optional overlay lines (each overlay uses its own right-hand scale). */
export function BarChart({ bars, overlays = [], height = 240, label, onSelect, selected, yFormat, labelEvery = 1 }: {
  bars: BarDatum[]; overlays?: Line[]; height?: number; label: string; onSelect?: (i: number) => void; selected?: number | null
  yFormat?: (v: number) => string; labelEvery?: number
}) {
  const padL = 40, padR = overlays.length ? 8 : 6, padT = 10, padB = 26
  const iw = W - padL - padR, ih = height - padT - padB
  const vals = bars.map((b) => b.value)
  const max = Math.max(1e-9, ...vals, 0), min = Math.min(0, ...vals)
  const span = max - min || 1
  const y = (v: number) => padT + ih - ((v - min) / span) * ih
  const bw = iw / Math.max(1, bars.length)
  const ticks = [0, 0.5, 1].map((f) => min + span * f)
  const ov = overlays.map((o) => {
    const nums = o.values.filter((v): v is number => v !== null)
    const lo = Math.min(...nums), hi = Math.max(...nums), sp = hi - lo || 1
    const pts = o.values.map((v, i) => (v === null ? null : [padL + bw * (i + 0.5), padT + ih - ((v - lo) / sp) * ih * 0.9 - ih * 0.05] as const))
    return { o, pts }
  })
  return (
    <svg viewBox={`0 0 ${W} ${height}`} className="chart" role="img" aria-label={label}>
      {ticks.map((tv, i) => (
        <g key={i}>
          <line x1={padL} x2={W - padR} y1={y(tv)} y2={y(tv)} stroke="var(--line)" />
          <text x={padL - 6} y={y(tv) + 4} textAnchor="end" className="axis">{yFormat ? yFormat(tv) : Math.round(tv)}</text>
        </g>
      ))}
      {bars.map((b, i) => {
        const x = padL + bw * i + bw * 0.14
        const w = bw * 0.72
        const top = y(Math.max(b.value, 0)), base = y(0)
        const h = Math.max(b.value === 0 ? 0 : 1.5, Math.abs(base - y(b.value)))
        return (
          <g key={i} onClick={onSelect && !b.future ? () => onSelect(i) : undefined} style={{ cursor: onSelect && !b.future ? 'pointer' : 'default' }}>
            <title>{b.title ?? b.label ?? ''}</title>
            <rect x={padL + bw * i} y={padT} width={bw} height={ih} fill="transparent" />
            <rect x={x} y={b.value >= 0 ? top : base} width={w} height={h} rx={Math.min(4, w / 3)}
              fill={b.future ? 'var(--line)' : b.color ?? 'var(--primary)'} opacity={b.muted || (selected != null && selected !== i) ? 0.45 : 1} />
            {b.label && i % labelEvery === 0 && <text x={padL + bw * (i + 0.5)} y={height - 8} textAnchor="middle" className="axis">{b.label}</text>}
          </g>
        )
      })}
      {ov.map(({ o, pts }) => {
        let d = ''
        pts.forEach((p) => { if (p) d += `${d ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}` })
        return <path key={o.name} d={d} fill="none" stroke={o.color} strokeWidth={2} strokeDasharray={o.dashed ? '5 4' : undefined} strokeLinejoin="round" />
      })}
    </svg>
  )
}

/** Multi-series line chart on one shared scale. */
export function LineChart({ series, xLabels, height = 240, label, yFormat }: { series: Line[]; xLabels?: string[]; height?: number; label: string; yFormat?: (v: number) => string }) {
  const padL = 48, padR = 12, padT = 12, padB = 26
  const iw = W - padL - padR, ih = height - padT - padB
  const all = series.flatMap((s) => s.values.filter((v): v is number => v !== null))
  const min0 = Math.min(...all), max = Math.max(...all)
  const min = min0 > 0 && min0 > (max - min0) * 1.5 ? min0 - (max - min0) * 0.3 : Math.min(0, min0)
  const span = max - min || 1
  const n = Math.max(...series.map((s) => s.values.length))
  const x = (i: number) => padL + (n <= 1 ? 0 : (i / (n - 1)) * iw)
  const y = (v: number) => padT + ih - ((v - min) / span) * ih
  return (
    <svg viewBox={`0 0 ${W} ${height}`} className="chart" role="img" aria-label={label}>
      {[0, 0.5, 1].map((f) => { const v = min + span * f; return (
        <g key={f}><line x1={padL} x2={W - padR} y1={y(v)} y2={y(v)} stroke="var(--line)" /><text x={padL - 6} y={y(v) + 4} textAnchor="end" className="axis">{yFormat ? yFormat(v) : Math.round(v)}</text></g>
      ) })}
      {xLabels?.map((l, i) => l ? <text key={i} x={x(i)} y={height - 8} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'} className="axis">{l}</text> : null)}
      {series.map((s) => {
        let d = ''
        s.values.forEach((v, i) => { if (v !== null) d += `${d ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}` })
        const last = [...s.values].reverse().findIndex((v) => v !== null)
        const li = last < 0 ? -1 : s.values.length - 1 - last
        return (
          <g key={s.name}>
            <path d={d} fill="none" stroke={s.color} strokeWidth={s.dashed ? 2 : 3} strokeDasharray={s.dashed ? '5 4' : undefined} strokeLinejoin="round" strokeLinecap="round" />
            {li >= 0 && <circle cx={x(li)} cy={y(s.values[li] as number)} r={4.5} fill={s.color} stroke="#fff" strokeWidth={2} />}
          </g>
        )
      })}
    </svg>
  )
}

export function Donut({ data, size = 150, label }: { data: { value: number; color: string }[]; size?: number; label: string }) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1
  const r = 38, c = 2 * Math.PI * r
  let off = 0
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={label}>
      <circle cx="50" cy="50" r={r} fill="none" stroke="var(--line)" strokeWidth="14" />
      {data.map((d, i) => {
        const len = (d.value / total) * c
        const el = <circle key={i} cx="50" cy="50" r={r} fill="none" stroke={d.color} strokeWidth="14" strokeDasharray={`${Math.max(0, len - 1)} ${c}`} strokeDashoffset={-off} transform="rotate(-90 50 50)" />
        off += len
        return el
      })}
    </svg>
  )
}

/** Horizontal share bars (category lists). */
export function ShareBars({ rows }: { rows: { label: string; value: string; share: number; color: string }[] }) {
  return (
    <ul className="sharebars">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="sb-head"><span>{r.label}</span><span className="sb-val">{r.value}</span></div>
          <div className="sb-track" aria-hidden="true"><div className="sb-fill" style={{ width: `${Math.max(1.5, r.share * 100)}%`, background: r.color }} /></div>
        </li>
      ))}
    </ul>
  )
}

/** Range strip: shaded p10–p90 band, average tick, and a dot for "you". */
export function RangeStrip({ lo, hi, avg, you, format }: { lo: number; hi: number; avg: number; you: number; format: (n: number) => string }) {
  const { t } = useApp()
  const min = Math.min(lo, you) * 0.7, max = Math.max(hi, you) * 1.1
  const p = (v: number) => `${((v - min) / (max - min)) * 100}%`
  return (
    <div className="strip" role="img" aria-label={`${t('perf.you')}: ${format(you)}`}>
      <div className="strip-band" style={{ left: p(lo), width: `calc(${p(hi)} - ${p(lo)})` }} />
      <div className="strip-avg" style={{ left: p(avg) }} />
      <div className="strip-dot" style={{ left: p(you) }} />
      <div className="strip-labels"><span style={{ left: p(lo) }}>{format(lo)}</span><span style={{ left: p(hi) }}>{format(hi)}</span></div>
    </div>
  )
}
