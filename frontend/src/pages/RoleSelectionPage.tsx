import { useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CapstoneLogotype } from '../components/ui/CapstoneLogotype'
import { ThemeToggle } from '../components/ui/ThemeToggle'
import { Icon } from '../components/ui/icons'
import { RoleBackdrop, usePointerDrift } from '../components/auth/RoleBackdrop'
import { RoleScene } from '../components/auth/RoleScene'
import { ROLE_LIST, openGate } from '../components/auth/roles'
import './RoleSelectionPage.css'

export function RoleSelectionPage() {
  const navigate = useNavigate()
  const gates = useRef<HTMLDivElement>(null)
  usePointerDrift(gates)
  return (
    <div className="rs-page">
      <header className="rs-bar">
        <CapstoneLogotype height={40} />
        <div className="rs-intro">
          <h1>اختر بوابتك</h1>
          <p>منصة واحدة لمشاريع التخرج، ولكل دور مساحة عمله.</p>
        </div>
        <ThemeToggle />
      </header>

      <main className="rs-main">
        <div ref={gates} className="gates">
          {ROLE_LIST.map(r => (
            <article key={r.key} className="gate" data-role={r.key}>
              <RoleBackdrop />
              <div className="gate-scene"><RoleScene role={r.key} /></div>
              <div className="gate-copy">
                <h2><Icon name={r.icon} size={19} />{r.title}</h2>
                <p>{r.short}</p>
              </div>
              <div className="gate-actions">
                <Link to={`/${r.key}/login`} className="gate-login" aria-label={`تسجيل الدخول: ${r.title}`}
                  onClick={e => openGate(e, `/${r.key}/login`, navigate)}>
                  تسجيل الدخول <Icon name="arrowL" size={15} />
                </Link>
                {r.canRegister
                  ? <Link to={`/${r.key}/register`} className="gate-register" aria-label={`إنشاء حساب: ${r.title}`}
                      onClick={e => openGate(e, `/${r.key}/register`, navigate)}>إنشاء حساب</Link>
                  : <span className="gate-note">{r.accountNote}</span>}
              </div>
            </article>
          ))}
        </div>
      </main>

      <footer className="rs-foot">
        <span>العام الأكاديمي <bdi>2026–2027</bdi></span>
        <nav aria-label="روابط قانونية">
          <Link to="/privacy">سياسة الخصوصية</Link>
          <Link to="/terms">شروط الاستخدام</Link>
        </nav>
      </footer>
    </div>
  )
}
