import { CapstoneMark } from './CapstoneLogotype'
import './Spinner.css'

export type SpinnerVariant = 'page' | 'inline' | 'overlay'
export type SpinnerSize    = 'sm' | 'md' | 'lg'

interface SpinnerProps {
  /**
   * - `page`    → يغطي كامل الشاشة (تحميل أوّلي للصفحة)
   * - `inline`  → داخل بطاقة أو قسم
   * - `overlay` → يغطي الحاوية النسبية
   */
  variant?: SpinnerVariant
  size?:    SpinnerSize
  /** النص الظاهر تحت الحلقة — مرره null لإخفائه */
  label?: string | null
}

export function Spinner({
  variant = 'inline',
  size    = 'md',
  label   = 'جارٍ التحميل...',
}: SpinnerProps) {

  /* ── Page variant: full branded loading screen (same look as the boot splash) ── */
  if (variant === 'page') {
    return (
      <div className="ld-screen" role="status" aria-live="polite" aria-label={label ?? 'جارٍ التحميل'}>
        <div className="ld-stage">
          <div className="ld-orbit" aria-hidden="true">
            <span className="ld-ring" />
            <span className="ld-ring ld-ring--2" />
            <span className="ld-mark"><CapstoneMark size={56} /></span>
          </div>
          <div className="ld-word" dir="ltr">Capstone</div>
          <div className="ld-bar" aria-hidden="true"><span /></div>
          {label && <p className="ld-label">{label}</p>}
          <p className="ld-tagline">منصة إدارة مشاريع التخرج</p>
        </div>
      </div>
    )
  }

  /* ── Overlay variant ── */
  if (variant === 'overlay') {
    return (
      <div className="sp-overlay" role="status" aria-live="polite" aria-label={label ?? 'جارٍ التحميل'}>
        <div className="sp-overlay-inner">
          <span className={`sp-ring sp-ring--${size}`} aria-hidden="true" />
          {label && <span className="sp-label">{label}</span>}
        </div>
      </div>
    )
  }

  /* ── Inline variant (default) ── */
  return (
    <span
      className={`sp-inline sp-inline--${size}`}
      role="status"
      aria-live="polite"
      aria-label={label ?? 'جارٍ التحميل'}
    >
      <span className={`sp-ring sp-ring--${size}`} aria-hidden="true" />
      {label && <span className="sp-label">{label}</span>}
    </span>
  )
}
