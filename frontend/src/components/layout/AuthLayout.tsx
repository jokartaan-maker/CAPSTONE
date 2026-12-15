import { useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CapstoneLogotype } from '../ui/CapstoneLogotype'
import { ThemeToggle } from '../ui/ThemeToggle'
import { Icon } from '../ui/icons'
import { RoleBackdrop, usePointerDrift } from '../auth/RoleBackdrop'
import { RoleScene } from '../auth/RoleScene'
import { ROLES, type RoleKey } from '../auth/roles'
import './AuthLayout.css'

/** لوحة بلون الدور + النموذج. على الموبايل تصير اللوحة شريطاً أعلى الصفحة. */
export function AuthLayout({ role, back, footer, next, wide = false, children }: {
  role:     RoleKey
  back:     { to: string; label: string }
  footer?:  ReactNode
  /** ما يحدث بعد التسجيل: يظهر على اللوحة بدل المشهد */
  next?:    { title: string; steps: string[] }
  wide?:    boolean
  children: ReactNode
}) {
  const info = ROLES[role]
  const panel = useRef<HTMLElement>(null)
  usePointerDrift(panel)
  return (
    <div className="al-shell">
      <aside ref={panel} className="al-panel">
        <RoleBackdrop />
        <div className="al-panel-top">
          <Link to="/" aria-label="Capstone، الصفحة الأولى"><CapstoneLogotype variant="white" height={38} /></Link>
          <span className="al-portal"><Icon name={info.icon} size={14} />{info.portal}</span>
        </div>

        {next ? (
          <div className="al-next">
            <h2>{next.title}</h2>
            <ol>{next.steps.map((s, i) => <li key={s}><span>{i + 1}</span>{s}</li>)}</ol>
          </div>
        ) : (
          <>
            <div className="al-scene"><RoleScene role={role} /></div>
            <div className="al-panel-copy">
              <h2>{info.panelTitle}</h2>
              <p>{info.panelText}</p>
            </div>
          </>
        )}
      </aside>

      <div className="al-side">
        <header className="al-bar">
          <Link to={back.to} className="al-back"><Icon name="arrowL" size={16} className="al-back-arrow" />{back.label}</Link>
          <ThemeToggle />
        </header>

        <main className="al-main">
          <div className={`al-box${wide ? ' wide' : ''}`}>
            {children}
            {footer && <p className="al-foot">{footer}</p>}
          </div>
        </main>

        <footer className="al-legal">
          <Link to="/privacy">سياسة الخصوصية</Link>
          <Link to="/terms">شروط الاستخدام</Link>
        </footer>
      </div>
    </div>
  )
}
