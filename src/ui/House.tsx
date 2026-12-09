// If you add src/assets/house.(png|jpg|jpeg|webp|svg) it is used instead of the built-in illustration.
const found = import.meta.glob('../assets/house.{png,jpg,jpeg,webp,svg}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
const custom = Object.values(found)[0]

/** Home illustration. Uses your own picture when present, else a simple original SVG drawn with the brand colours. */
export default function House() {
  if (custom) return <img src={custom} alt="" className="house house-img" />
  return (
    <svg viewBox="0 0 320 200" className="house" role="img" aria-hidden="true">
      <ellipse cx="160" cy="176" rx="140" ry="14" fill="rgba(0,0,0,.08)" />
      <rect x="40" y="86" width="240" height="84" rx="4" fill="#fff" />
      <polygon points="28,90 160,24 292,90" fill="var(--primary-strong)" />
      <polygon points="28,90 160,24 292,90 292,98 28,98" fill="var(--primary-dark)" opacity=".18" />
      <rect x="70" y="108" width="34" height="34" rx="3" fill="#FFE9A8" /><rect x="70" y="108" width="34" height="34" rx="3" fill="none" stroke="var(--ink)" strokeWidth="3" />
      <rect x="143" y="116" width="34" height="54" rx="3" fill="var(--ink)" />
      <rect x="216" y="108" width="34" height="34" rx="3" fill="#FFE9A8" /><rect x="216" y="108" width="34" height="34" rx="3" fill="none" stroke="var(--ink)" strokeWidth="3" />
      <rect x="226" y="40" width="16" height="30" fill="var(--ink)" />
      <circle cx="262" cy="30" r="14" fill="#FFC531" />
    </svg>
  )
}
