import { brand } from '../brand'
import { routeHash, useApp } from '../ctx'
import House from '../ui/House'
import { DS } from '../data/gen'

export default function Welcome() {
  const { t, lang, setLang } = useApp()
  return (
    <div className="welcome">
      <div className="welcome-art"><House /></div>
      <div className="welcome-panel">
        <div className="welcome-lang">
          {(['sv', 'en'] as const).map((l) => <button key={l} type="button" className="lang-btn" aria-pressed={lang === l} onClick={() => setLang(l)}>{l.toUpperCase()}</button>)}
        </div>
        <img src={brand.logo} alt={brand.logoAlt} className="welcome-logo" />
        <h1 className="welcome-title">{t('land.title1')}<br /><strong>{t('land.title2')}</strong></h1>
        <p>{t('land.sub')}</p>
        <button type="button" className="btn btn-primary" disabled aria-describedby="signin-note">{t('land.signin')}</button>
        <p id="signin-note" className="muted small">{t('land.signinNote')}</p>
        <a className="btn btn-secondary" href={routeHash({ name: 'home' })}>{t('land.demo')}</a>
        <p className="muted small demo-foot">{DS.source === 'mock' ? t('demo.note') : t('demo.noteData', { label: DS.meta.label })}</p>
      </div>
    </div>
  )
}
