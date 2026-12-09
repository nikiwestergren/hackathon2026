import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useApp, routeHash } from '../ctx'
import { answer, matchQuestion, QIDS, type Answer, type QId } from '../data/coach'
import { kwh as kwhRange, sek as sekRange } from '../data/calc'
import { NOW } from '../data/gen'
import { IconCamera, IconSend } from '../ui/Icons'
import { PageHeader } from '../ui/bits'

interface Msg { who: 'you' | 'coach'; text: string; ans?: Answer }

export default function Coach() {
  const app = useApp()
  const { t } = app
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { if (msgs.length) end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [msgs])

  const ask = (text: string, id: QId | null) => {
    const reply: Msg = id ? { who: 'coach', text: '', ans: answer(id, app) } : { who: 'coach', text: t('coach.fallback') }
    setMsgs((m) => [...m, { who: 'you', text }, reply])
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const v = input.trim()
    if (!v) return
    setInput('')
    ask(v, matchQuestion(v))
  }
  const onPhoto = (f?: File) => {
    if (!f) return
    const price = sekRange(NOW - 8760, NOW) / (kwhRange(NOW - 8760, NOW) || 1)
    setMsgs((m) => [...m, { who: 'you', text: `📷 ${t('coach.photoMsg')}` }, { who: 'coach', text: t('coach.snapAnswer', { amt: app.sek(150 * price) }) }])
  }

  return (
    <>
      <PageHeader title={t('coach.title')} />
      {msgs.length === 0 && (
        <section className="card snap">
          <span className="eyebrow">{t('coach.snapLabel')}</span>
          <h2>{t('coach.snapTitle')}</h2>
          <p>{t('coach.snapText')}</p>
          <label className="btn btn-secondary"><IconCamera /> {t('coach.snapBtn')}<input type="file" accept="image/*" hidden onChange={(e) => onPhoto(e.target.files?.[0])} /></label>
        </section>
      )}
      <div className="thread" aria-live="polite">
        {msgs.map((m, i) => (
          <div key={i} className={`msg ${m.who}`}>
            <span className="msg-who">{m.who === 'you' ? t('coach.you') : t('coach.coach')}</span>
            <p>{m.ans ? m.ans.text : m.text}</p>
            {m.ans?.bullets && <ul>{m.ans.bullets.map((b) => <li key={b}>{b}</li>)}</ul>}
            {m.ans?.link && <a className="textlink" href={routeHash(m.ans.link.to)}>{m.ans.link.label} →</a>}
          </div>
        ))}
        <div ref={end} />
      </div>
      <h2 className="eyebrow sect">{t('coach.things')}</h2>
      <div className="q-grid" role="group" aria-label={t('coach.things')}>
        {QIDS.map((q) => (
          <button key={q} type="button" className="card q-card" onClick={() => ask(t(`coach.q.${q}` as never), q)}>
            <span className="eyebrow">{t(`coach.t.${q}` as never)}</span>
            <strong>{t(`coach.q.${q}` as never)}</strong>
            <span className="muted small">{t(`coach.d.${q}` as never)}</span>
          </button>
        ))}
      </div>
      <form className="ask" onSubmit={submit}>
        <label className="icon-btn photo"><IconCamera /><span className="sr">{t('coach.snapBtn')}</span><input type="file" accept="image/*" hidden onChange={(e) => onPhoto(e.target.files?.[0])} /></label>
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={t('coach.placeholder')} aria-label={t('coach.placeholder')} />
        <button type="submit" className="btn btn-primary round-btn" aria-label={t('coach.send')}><IconSend /></button>
      </form>
      <p className="muted small center">{t('coach.disclaimer')}</p>
    </>
  )
}
