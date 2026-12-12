import { useId, type MouseEvent } from 'react'
import { useTheme } from '../../context/ThemeContext'
import './ThemeToggle.css'

interface ThemeToggleProps {
  /** 'surface' = on normal page chrome, 'glass' = on a dark brand panel */
  tone?: 'surface' | 'glass'
  className?: string
}

export function ThemeToggle({ tone = 'surface', className = '' }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme()
  const maskId = `tt-mask-${useId().replace(/:/g, '')}`
  const dark = theme === 'dark'

  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    toggleTheme({ x: r.left + r.width / 2, y: r.top + r.height / 2 })
  }

  const label = dark ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي'

  return (
    <button
      type="button"
      className={`theme-toggle theme-toggle--${tone} ${dark ? 'is-dark' : 'is-light'} ${className}`}
      onClick={onClick}
      aria-label={label}
      title={`${label}  (Alt+Shift+D)`}
      aria-pressed={dark}
    >
      <svg className="tt-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <mask id={maskId}>
          <rect x="0" y="0" width="24" height="24" fill="#fff" />
          <circle className="tt-moon-cut" cx="24" cy="2" r="8" fill="#000" />
        </mask>
        <circle className="tt-core" cx="12" cy="12" r="5" fill="currentColor" mask={`url(#${maskId})`} />
        <g className="tt-rays" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <line x1="12" y1="1.5" x2="12" y2="3.5" />
          <line x1="12" y1="20.5" x2="12" y2="22.5" />
          <line x1="1.5" y1="12" x2="3.5" y2="12" />
          <line x1="20.5" y1="12" x2="22.5" y2="12" />
          <line x1="4.6" y1="4.6" x2="6" y2="6" />
          <line x1="18" y1="18" x2="19.4" y2="19.4" />
          <line x1="4.6" y1="19.4" x2="6" y2="18" />
          <line x1="18" y1="6" x2="19.4" y2="4.6" />
        </g>
        <g className="tt-stars" fill="currentColor">
          <path d="M19 3.2l.45 1.1 1.1.45-1.1.45L19 6.3l-.45-1.1-1.1-.45 1.1-.45z" />
          <path d="M21.4 8.6l.3.7.7.3-.7.3-.3.7-.3-.7-.7-.3.7-.3z" />
        </g>
      </svg>
      <span className="tt-glow" aria-hidden="true" />
    </button>
  )
}
