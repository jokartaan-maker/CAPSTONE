import { useId } from 'react'
import './CapstoneLogotype.css'

/* ─────────────────────────────────────────────────────────────
   CapstoneMark — vector emblem (graduation cap + check).
   Crisp at any size and themed through CSS variables
   (--mark-a / --mark-b), so it works in light and dark mode.
   ───────────────────────────────────────────────────────────── */
export function CapstoneMark({ size = 36, className = '' }: { size?: number; className?: string }) {
  const uid  = useId().replace(/:/g, '')
  const grad = `cm-g-${uid}`
  const shine = `cm-s-${uid}`

  return (
    <svg
      className={`cap-mark ${className}`}
      width={size}
      height={size}
      viewBox="0 0 40 40"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={grad} x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0" style={{ stopColor: 'var(--mark-a)' }} />
          <stop offset="1" style={{ stopColor: 'var(--mark-b)' }} />
        </linearGradient>
        <linearGradient id={shine} x1="20" y1="0" x2="20" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff" stopOpacity=".28" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* tile */}
      <rect x="1" y="1" width="38" height="38" rx="11" fill={`url(#${grad})`} />
      <rect x="1" y="1" width="38" height="20" rx="11" fill={`url(#${shine})`} />
      <rect x="1.5" y="1.5" width="37" height="37" rx="10.5" fill="none" stroke="#fff" strokeOpacity=".14" />

      {/* mortarboard */}
      <path d="M20 7.6 33.4 13.6 20 19.6 6.6 13.6Z" fill="#fff" />
      <path d="M12.2 16.6v4.6c0 1.9 3.5 3.5 7.8 3.5s7.8-1.6 7.8-3.5v-4.6L20 20.1Z" fill="#fff" fillOpacity=".78" />
      {/* tassel */}
      <path d="M33.4 13.6v6.4" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="33.4" cy="21.1" r="1.5" fill="var(--mark-accent)" />

      {/* check — "project done" */}
      <path
        className="cap-mark-check"
        d="M14.6 29.6 18.4 33 25.6 26.4"
        fill="none"
        stroke="var(--mark-accent)"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

interface CapstoneLogotypeProps {
  /** dark = on light surfaces (default, follows the theme) | white = always on a dark brand panel */
  variant?: 'dark' | 'white'
  /** overall height in px — mark + text scale together */
  height?: number
  /** small caption under the wordmark; pass null to hide */
  tagline?: string | null
}

/**
 * Capstone emblem + wordmark lockup.
 * Always laid out LTR (Latin wordmark), regardless of page direction.
 */
export function CapstoneLogotype({ variant = 'dark', height = 36, tagline = 'Graduation Platform' }: CapstoneLogotypeProps) {
  const nameFs = Math.round(height * 0.47)
  const tagFs  = Math.max(8, Math.round(height * 0.215))

  return (
    <div className={`cap-logotype cap-logotype-${variant}`} style={{ height }} dir="ltr">
      <CapstoneMark size={height} />
      <div className="cap-logotype-text">
        <span className="cap-logotype-name" style={{ fontSize: nameFs }}>Capstone</span>
        {tagline && (
          <span className="cap-logotype-tag" style={{ fontSize: tagFs }}>{tagline}</span>
        )}
      </div>
    </div>
  )
}
