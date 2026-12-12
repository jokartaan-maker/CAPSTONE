import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useSupervisorAuth } from '../../context/SupervisorAuthContext'
import { CapstoneLogotype } from '../../components/ui/CapstoneLogotype'
import { NotificationsProvider } from '../../context/NotificationsContext'
import { CommandPalette } from '../ui/CommandPalette'
import './SupervisorLayout.css'

const NAV = [
  {
    title: null,
    links: [
      { to: '/supervisor/dashboard', end: true, label: 'نظرة عامة' },
      { to: '/supervisor/calendar',             label: 'التقويم والمواعيد' },
    ],
  },
  {
    title: 'الإشراف',
    links: [
      { to: '/supervisor/teams',       label: 'فرقي'          },
      { to: '/supervisor/submissions', label: 'التسليمات'      },
      { to: '/supervisor/notes',       label: 'ملاحظاتي'       },
    ],
  },
  {
    title: 'الحساب',
    links: [
      { to: '/supervisor/profile', label: 'ملفي الشخصي' },
    ],
  },
]

export function SupervisorLayout() {
  const { supervisor, logout } = useSupervisorAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/supervisor/login', { replace: true })
  }

  const initials = supervisor?.name
    ? supervisor.name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()
    : '؟'

  return (
    <NotificationsProvider role="supervisor">
    <CommandPalette role="supervisor" onLogout={handleLogout} />
    <div className="sl-shell">

      {/* ════ SIDEBAR ════ */}
      <aside className="sl-sidebar">

        <div className="sl-logo">
          <CapstoneLogotype variant="white" height={38} tagline="Supervisor Portal" />
        </div>

        <nav className="sl-nav">
          {NAV.map((section, si) => (
            <div key={si} className="sl-nav-section">
              {section.title && (
                <div className="sl-nav-section-title">{section.title}</div>
              )}
              {section.links.map(link => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={'end' in link ? link.end : false}
                  className={({ isActive }) => 'sl-nav-link' + (isActive ? ' active' : '')}
                >
                  <span>{link.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sl-user">
          <div className="sl-user-avatar">{initials}</div>
          <div className="sl-user-info">
            <span className="sl-user-name">{supervisor?.name ?? '—'}</span>
            <span className="sl-user-role">
              {supervisor?.academic_title_label ?? 'مشرف أكاديمي'}
            </span>
          </div>
          <button className="sl-logout-btn" onClick={handleLogout} title="تسجيل الخروج">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2.2"
              strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
          </button>
        </div>

      </aside>

      {/* ════ MAIN ════ */}
      <div className="sl-main">
        <Outlet />
      </div>

    </div>
    </NotificationsProvider>
  )
}
