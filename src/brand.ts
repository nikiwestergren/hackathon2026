/**
 * ALL client branding lives in this file. To re-skin for another client edit the values here and
 * replace public/assets/logo.svg. Values below are taken from the public look of eon.se (red, charcoal, warm off-white).
 * E.ON's own typeface (EON Brix Sans) is proprietary and not bundled: the font stack falls back to the system UI font.
 */
export const brand = {
  clientName: 'E.ON',
  productName: 'Eliq Insights',
  logo: `${import.meta.env.BASE_URL}assets/logo.svg`,
  logoAlt: 'E.ON',

  colors: {
    primary: '#EA1C0A', // brand red: fills, graphics, large text
    primaryStrong: '#B30024', // text/buttons on white and white text on it (7:1)
    primaryDark: '#76020C',
    ink: '#222222', // headings, dark cards
    text: '#262626',
    muted: '#595959',
    background: '#F8F5F2', // warm off-white page background
    surface: '#FFFFFF',
    line: '#E7E2DD',
    good: '#17734F', // better than average
    warn: '#B30024', // worse than average
    tint: '#FDECEA', // light red tint
  },

  /** Colours for energy categories, in the order of CATS in src/data/gen.ts */
  catColors: ['#EA1C0A', '#76020C', '#222222', '#8C8279', '#FF8A78', '#D2C4B8', '#595959', '#B8ADA3'],

  fonts: {
    heading: '"EON Brix Sans", "Segoe UI", system-ui, -apple-system, Roboto, Helvetica, Arial, sans-serif',
    body: '"EON Brix Sans", "Segoe UI", system-ui, -apple-system, Roboto, Helvetica, Arial, sans-serif',
  },
  radius: { card: '20px', pill: '999px' },
}

export function applyBrand(): void {
  const s = document.documentElement.style
  const c = brand.colors
  const vars: Record<string, string> = {
    '--primary': c.primary, '--primary-strong': c.primaryStrong, '--primary-dark': c.primaryDark,
    '--ink': c.ink, '--text': c.text, '--muted': c.muted, '--bg': c.background, '--surface': c.surface,
    '--line': c.line, '--good': c.good, '--warn': c.warn, '--tint': c.tint,
    '--font-heading': brand.fonts.heading, '--font-body': brand.fonts.body,
    '--radius-card': brand.radius.card, '--radius-pill': brand.radius.pill,
  }
  for (const [k, v] of Object.entries(vars)) s.setProperty(k, v)
}
