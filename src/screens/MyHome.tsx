import { useState } from 'react'
import { useApp } from '../ctx'
import { wrapped } from '../data/calc'
import { BUDGET } from '../data/coach'
import { IconChevron } from '../ui/Icons'
import { Link, PageHeader, Segmented } from '../ui/bits'
import { parseHome } from '../data/contract'
import { STORAGE_KEY, STORAGE_NAME } from '../data/store'

export const PROFILE_QS = [
  { id: 'type', opts: ['house', 'apartment', 'town'] },
  { id: 'size', opts: ['s', 'm', 'l'] },
  { id: 'heating', opts: ['electric', 'pump', 'district'] },
  { id: 'ev', opts: ['yes', 'no'] },
  { id: 'solar', opts: ['yes', 'no'] },
] as const
export const profileAnswers: Record<string, string> = {}
let notifOn = true

export default function MyHome() {
  const { t, lang, setLang, name, fullName, email, sek, go, data } = useApp()
  const [, force] = useState(0)
  const left = PROFILE_QS.filter((q) => !profileAnswers[q.id]).length
  return (
    <>
      <PageHeader title={t('myhome.title')} />
      <section className="card profile-card">
        <span className="avatar" aria-hidden="true">{name.charAt(0)}</span>
        <div><strong>{fullName}</strong><div className="muted small">{email}</div></div>
      </section>
      <h2 className="eyebrow sect">{t('myhome.yourHome')}</h2>
      <div className="card list">
        <Link to={{ name: 'profile' }} className="list-row"><span>{t('myhome.profile')}</span><span className="muted small">{left ? t('myhome.toAnswer', { n: left }) : t('myhome.complete')}</span><IconChevron /></Link>
        <Link to={{ name: 'wrapped' }} className="list-row"><span>{t('myhome.wrapped')} ✨</span><IconChevron /></Link>
        <div className="list-row"><span>{t('myhome.budget')}</span><span className="muted">{sek(BUDGET)}</span></div>
      </div>
      <h2 className="eyebrow sect">{t('myhome.settings')}</h2>
      <div className="card list">
        <div className="list-row"><span>{t('myhome.notifications')}</span>
          <button type="button" className="switch" role="switch" aria-checked={notifOn} aria-label={t('myhome.notifications')} onClick={() => { notifOn = !notifOn; force((x) => x + 1) }}><i /></button></div>
        <div className="list-row"><span>{t('myhome.language')}</span>
          <Segmented value={lang} onChange={setLang} label={t('myhome.language')} options={[{ id: 'sv', label: 'Svenska' }, { id: 'en', label: 'English' }]} /></div>
        <button type="button" className="list-row link-row" onClick={() => go({ name: 'welcome' })}>{t('myhome.exit')}</button>
      </div>
      <DataCard />
      <p className="muted small center">{data.source === 'mock' ? t('demo.note') : t('demo.noteData', { label: data.label })}</p>
    </>
  )
}

export function Profile() {
  const { t } = useApp()
  const [, force] = useState(0)
  return (
    <>
      <PageHeader title={t('profile.title')} back={{ name: 'myhome' }} />
      <p className="lead">{t('profile.intro')}</p>
      <div className="stack">
        {PROFILE_QS.map((q) => (
          <section className="card" key={q.id}>
            <h2>{t(`profile.${q.id}` as never)}</h2>
            <div className="opts" role="radiogroup" aria-label={t(`profile.${q.id}` as never)}>
              {q.opts.map((o) => (
                <button key={o} type="button" role="radio" aria-checked={profileAnswers[q.id] === o} className="opt"
                  onClick={() => { profileAnswers[q.id] = o; force((x) => x + 1) }}>
                  {t((q.id === 'ev' || q.id === 'solar' ? `profile.${o}` : `profile.${q.id}.${o}`) as never)}
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  )
}

export function Wrapped() {
  const { t, kwh, sek, pct, date } = useApp()
  const w = wrapped()
  const cards = [
    t('wrapped.used', { kwh: kwh(w.kwh) }),
    ...(w.hasLy ? [t('wrapped.vs', { p: pct(w.vsLy), dir: t(w.vsLy >= 0 ? 'more' : 'less') })] : []),
    t('wrapped.cost', { amt: sek(w.sek) }),
    t('wrapped.big', { day: date(w.bigD, { weekday: 'long', day: 'numeric', month: 'long' }), kwh: kwh(w.bigK) }),
    t('wrapped.top', { cat: t(`cat.${w.topCat.cat}` as never), p: pct(w.topCat.share) }),
    ...(w.negH > 0 ? [t('wrapped.neg', { n: w.negH })] : []),
  ]
  return (
    <>
      <PageHeader title={t('wrapped.title')} back={{ name: 'myhome' }} />
      <p className="lead">{t('wrapped.intro')}</p>
      <div className="wrap-grid">{cards.map((c, i) => <div key={i} className={`card wrap-card ${i % 3 === 0 ? 'red' : i % 3 === 1 ? 'dark' : ''}`}><p>{c}</p></div>)}</div>
    </>
  )
}

function DataCard() {
  const { t, data } = useApp()
  const [msg, setMsg] = useState<{ errors: string[]; warnings: string[] } | null>(null)
  const onFile = async (f?: File) => {
    if (!f) return
    const text = await f.text()
    let json: unknown
    try { json = JSON.parse(text) } catch (e) { setMsg({ errors: [(e as Error).message], warnings: [] }); return }
    const r = parseHome(json)
    if (!r.ds) { setMsg({ errors: r.errors, warnings: r.warnings }); return }
    try { sessionStorage.setItem(STORAGE_KEY, text); sessionStorage.setItem(STORAGE_NAME, f.name) } catch { setMsg({ errors: [t('myhome.dataTooBig')], warnings: [] }); return }
    window.location.reload()
  }
  const reset = () => { try { sessionStorage.removeItem(STORAGE_KEY); sessionStorage.removeItem(STORAGE_NAME) } catch { /* ignore */ } window.location.hash = '#myhome'; window.location.search = '?mock'; }
  return (
    <>
      <h2 className="eyebrow sect">{t('myhome.data')}</h2>
      <div className="card list">
        <div className="list-row"><span>{t('myhome.dataSource')}</span><span className="muted">{data.label}</span></div>
        <label className="list-row link-row">{t('myhome.loadData')}<input type="file" accept=".json,application/json" hidden onChange={(e) => onFile(e.target.files?.[0])} /></label>
        {data.source !== 'mock' && <button type="button" className="list-row link-row" onClick={reset}>{t('myhome.resetData')}</button>}
        {msg && msg.errors.length > 0 && <div className="list-row err"><span><strong>{t('myhome.dataErr')}</strong><ul>{msg.errors.map((m) => <li key={m}>{m}</li>)}</ul></span></div>}
        {data.warnings.length > 0 && <div className="list-row"><span className="muted small"><strong>{t('myhome.dataWarn')}</strong><ul>{data.warnings.map((m) => <li key={m}>{m}</li>)}</ul></span></div>}
      </div>
    </>
  )
}
