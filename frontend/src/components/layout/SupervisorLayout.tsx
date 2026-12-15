import { NavLink, useNavigate } from 'react-router-dom'
import { useSupervisorAuth } from '../../context/SupervisorAuthContext'
import { CapstoneLogotype } from '../../components/ui/CapstoneLogotype'
import { NotificationsProvider } from '../../context/NotificationsContext'
import { CommandPalette } from '../ui/CommandPalette'
import { AppShell } from './AppShell'
import { NavMarker } from './NavMarker'
import { Tour } from '../tour/Tour'
import { UserMenu } from './UserMenu'
import { PageOutlet } from '../ErrorBoundary'
import { Icon, type IconName } from '../ui/icons'
import './SupervisorLayout.css'

const NAV: { title: string | null; links: { to: string; end?: boolean; icon: IconName; label: string }[] }[] = [
  {
    title: null,
    links: [
      { to: '/supervisor/dashboard', icon: 'home', end: true, label: 'نظرة عامة' },
      { to: '/supervisor/calendar', icon: 'calendar',             label: 'التقويم والمواعيد' },
    ],
  },
  {
    title: 'الإشراف',
    links: [
      { to: '/supervisor/teams', icon: 'users',       label: 'فرقي'          },
      { to: '/supervisor/submissions', icon: 'file', label: 'التسليمات'      },
      { to: '/supervisor/notes', icon: 'message',       label: 'ملاحظاتي'       },
    ],
  },
  {
    title: 'الحساب',
    links: [
      { to: '/supervisor/profile', icon: 'user', label: 'ملفي الشخصي' },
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

  return (
    <NotificationsProvider role="supervisor">
    <CommandPalette role="supervisor" onLogout={handleLogout} />
    <AppShell className="sl-shell">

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
                  end={link.end}
                  className={({ isActive }) => 'sl-nav-link' + (isActive ? ' active' : '')}
                >
                  <Icon name={link.icon} size={18} strokeWidth={1.8} /><span>{link.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
          <NavMarker />
        </nav>

        <UserMenu name={supervisor?.name} email={supervisor?.email} roleLabel={supervisor?.academic_title_label ?? 'مشرف أكاديمي'}
          profileTo="/supervisor/profile" profileLabel="ملفي الشخصي" onLogout={handleLogout} />

      </aside>

      {/* ════ MAIN ════ */}
      <div className="sl-main">
        <PageOutlet />
      </div>

    </AppShell>
    <Tour role="supervisor" userId={supervisor?.id} />
    </NotificationsProvider>
  )
}
