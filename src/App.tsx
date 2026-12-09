import { useEffect, useMemo, useState } from 'react'
import { brand } from './brand'
import { AppCtx, makeFormatters, routeHash, type Route } from './ctx'
import type { Lang } from './i18n'
import { DS, hi } from './data/gen'
import Welcome from './screens/Welcome'
import Home from './screens/Home'
import Usage from './screens/Usage'
import Coach from './screens/Coach'
import MyHome, { Profile, Wrapped } from './screens/MyHome'
import Bill from './screens/Bill'
import Compare from './screens/Compare'
import Performance from './screens/Performance'
import Prices from './screens/Prices'
import Events from './screens/Events'
import Report from './screens/Report'
import Day from './screens/Day'
import { IconChart, IconHome, IconSpark, IconUser } from './ui/Icons'

function parse(hash: string): Route {
  const h = hash.replace(/^#\/?/, '')
  const day = h.match(/^day-(\d{4})-(\d{2})-(\d{2})$/)
  if (day) return { name: 'day', d0: hi(+day[1], +day[2] - 1, +day[3]) }
  if (h === 'compare-year') return { name: 'compare', vs: 'year' }
  if (h === 'compare-month' || h === 'compare') return { name: 'compare', vs: 'month' }
  const simple = ['welcome', 'home', 'usage', 'coach', 'myhome', 'bill', 'performance', 'prices', 'events', 'report', 'profile', 'wrapped'] as const
  const hit = simple.find((s) => s === h)
  return hit ? ({ name: hit } as Route) : { name: 'welcome' }
}

const TABS = [
  { id: 'home', icon: <IconHome />, key: 'nav.home' },
  { id: 'usage', icon: <IconChart />, key: 'nav.usage' },
  { id: 'coach', icon: <IconSpark />, key: 'nav.coach' },
  { id: 'myhome', icon: <IconUser />, key: 'nav.myhome' },
] as const
const tabOf = (r: Route): string => (r.name === 'usage' ? 'usage' : r.name === 'coach' ? 'coach' : ['myhome', 'profile', 'wrapped'].includes(r.name) ? 'myhome' : 'home')

export default function App() {
  const [route, setRoute] = useState<Route>(() => parse(window.location.hash))
  const [lang, setLang] = useState<Lang>(() => (navigator.language.toLowerCase().startsWith('en') ? 'en' : 'sv'))
  const [unit, setUnit] = useState<'kwh' | 'sek'>('kwh')
  const fmt = useMemo(() => makeFormatters(lang, DS.meta.currency), [lang])

  useEffect(() => {
    const on = () => { setRoute(parse(window.location.hash)); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  useEffect(() => { document.documentElement.lang = lang; document.title = `${brand.productName} – demo` }, [lang])

  const go = (r: Route) => { window.location.hash = routeHash(r) }
  const sym = new Intl.NumberFormat(lang === 'sv' ? 'sv-SE' : 'en-GB', { style: 'currency', currency: DS.meta.currency, currencyDisplay: 'narrowSymbol' }).formatToParts(0).find((p) => p.type === 'currency')?.value ?? DS.meta.currency
  const ctx = { lang, setLang, unit, setUnit, go, route, name: DS.meta.customerName, budget: DS.meta.monthlyBudget, fullName: DS.meta.fullName ?? DS.meta.customerName, email: DS.meta.email ?? '', unitSek: sym, data: { label: DS.meta.label, source: DS.source, warnings: DS.warnings, hasBreakdown: DS.hasBreakdown }, ...fmt }
  const { t } = fmt
  const tab = tabOf(route)

  let page
  switch (route.name) {
    case 'home': page = <Home />; break
    case 'usage': page = <Usage />; break
    case 'coach': page = <Coach />; break
    case 'myhome': page = <MyHome />; break
    case 'profile': page = <Profile />; break
    case 'wrapped': page = <Wrapped />; break
    case 'bill': page = <Bill />; break
    case 'compare': page = <Compare vs={route.vs} />; break
    case 'performance': page = <Performance />; break
    case 'prices': page = <Prices />; break
    case 'events': page = <Events />; break
    case 'report': page = <Report />; break
    case 'day': page = <Day d0={route.d0} />; break
    default: page = null
  }

  return (
    <AppCtx.Provider value={ctx}>
      {route.name === 'welcome' ? <Welcome /> : (
        <div className="shell">
          <a className="skip" href="#main">Skip to content</a>
          <aside className="side">
            <img src={brand.logo} alt={brand.logoAlt} className="side-logo" />
            <nav aria-label={t('nav.main')}>
              {TABS.map((x) => <a key={x.id} href={`#${x.id}`} aria-current={tab === x.id ? 'page' : undefined}>{x.icon}<span>{t(x.key)}</span></a>)}
            </nav>
            <div className="side-foot">
              <div className="your-home"><span className="muted small">{t('nav.yourHome')}</span><strong>{t('nav.homeName')}</strong></div>
              <div className="langs">{(['sv', 'en'] as const).map((l) => <button key={l} type="button" className="lang-btn" aria-pressed={lang === l} aria-label={`${t('lang.label')}: ${l}`} onClick={() => setLang(l)}>{l.toUpperCase()}</button>)}</div>
            </div>
          </aside>
          <div className="content">
            <span className="demo-pill" title={t('demo.note')}>{t('demo')}</span>
            <main id="main">{page}</main>
            <p className="demo-note muted small">{DS.source === 'mock' ? t('demo.note') : t('demo.noteData', { label: DS.meta.label })}</p>
          </div>
          <nav className="tabbar" aria-label={t('nav.main')}>
            {TABS.map((x) => <a key={x.id} href={`#${x.id}`} aria-current={tab === x.id ? 'page' : undefined}>{x.icon}<span>{t(x.key)}</span></a>)}
          </nav>
        </div>
      )}
    </AppCtx.Provider>
  )
}
