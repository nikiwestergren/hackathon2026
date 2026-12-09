const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
const wrap = (d: React.ReactNode, size = 22) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...P}>{d}</svg>
)
export const IconHome = () => wrap(<><path d="M4 11l8-7 8 7" /><path d="M6 10v9h12v-9" /></>)
export const IconChart = () => wrap(<><path d="M5 20V10M12 20V4M19 20v-7" /></>)
export const IconSpark = () => wrap(<><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" /><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z" /></>)
export const IconUser = () => wrap(<><circle cx="12" cy="8" r="4" /><path d="M4 20c1-4 4-6 8-6s7 2 8 6" /></>)
export const IconBell = () => wrap(<><path d="M6 17V11a6 6 0 0112 0v6l1.5 2h-15z" /><path d="M10 21h4" /></>)
export const IconChevron = ({ dir = 'right' }: { dir?: 'left' | 'right' | 'down' }) =>
  wrap(<path d={dir === 'left' ? 'M15 5l-7 7 7 7' : dir === 'down' ? 'M5 9l7 7 7-7' : 'M9 5l7 7-7 7'} />, 18)
export const IconArrow = () => wrap(<path d="M5 12h14M13 6l6 6-6 6" />, 18)
export const IconDoc = () => wrap(<><path d="M7 3h7l4 4v14H7z" /><path d="M14 3v4h4M9.5 12h5M9.5 16h5" /></>, 20)
export const IconTrend = () => wrap(<path d="M4 16l5-5 4 4 7-8M15 7h5v5" />, 20)
export const IconCamera = () => wrap(<><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>, 20)
export const IconSend = () => wrap(<path d="M4 12l16-8-6 16-3-7z" />, 20)
export const IconBolt = () => wrap(<path d="M13 3L5 13h6l-1 8 8-10h-6z" />, 18)
