import type { ReactNode } from 'react'
import { routeHash, useApp, type Route } from '../ctx'
import { IconChevron } from './Icons'

export function Link({ to, className, children, label }: { to: Route; className?: string; children: ReactNode; label?: string }) {
  return <a href={routeHash(to)} className={className} aria-label={label}>{children}</a>
}

export function PageHeader({ title, back, right }: { title: string; back?: Route; right?: ReactNode }) {
  const { t } = useApp()
  return (
    <header className="page-head">
      {back && <a className="icon-btn" href={routeHash(back)} aria-label={t('back')}><IconChevron dir="left" /></a>}
      <h1>{title}</h1>
      <div className="page-head-right">{right}</div>
    </header>
  )
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)}>{o.label}</button>
      ))}
    </div>
  )
}

export function Delta({ ratio, goodWhenDown = true }: { ratio: number; goodWhenDown?: boolean }) {
  const { pct } = useApp()
  const up = ratio >= 0
  const good = up !== goodWhenDown
  return <span className={`delta ${Math.abs(ratio) < 0.02 ? '' : good ? 'good' : 'bad'}`}>{up ? '↑' : '↓'} {pct(ratio)}%</span>
}
