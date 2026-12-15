import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { CapstoneLogotype } from '../../components/ui/CapstoneLogotype'
import { NotificationsProvider } from '../../context/NotificationsContext'
import { CommandPalette } from '../ui/CommandPalette'
import { AppShell } from './AppShell'
import { NavMarker } from './NavMarker'
import { Tour } from '../tour/Tour'
import { UserMenu } from './UserMenu'
import { PageOutlet } from '../ErrorBoundary'
import { Icon, type IconName } from '../ui/icons'
import './DashboardLayout.css'

const NAV_SECTIONS: { title: string | null; links: { to: string; end?: boolean; icon: IconName; label: string }[] }[] = [
  {
    title: null,
    links: [
      { to: '/student/dashboard', icon: 'home', end: true, label: 'نظرة عامة' },
      { to: '/student/calendar', icon: 'calendar',             label: 'التقويم والمواعيد' },
    ],
  },
  {
    title: 'المشروع',
    links: [
      { to: '/student/ideas', icon: 'bulb',            label: 'بنك الأفكار'      },
      { to: '/student/my-ideas', icon: 'sparkle',         label: 'أفكاري'            },
      { to: '/student/teams/explore', icon: 'compass',    label: 'استكشاف الفرق'     },
      { to: '/student/my-team', icon: 'users',          label: 'فريقي'             },
      { to: '/student/join-requests', icon: 'inbox',    label: 'طلبات الانضمام'    },
      { to: '/student/team/tasks', icon: 'task',       label: 'مهام الفريق'       },
      { to: '/student/reports', icon: 'file',          label: 'التقارير والملفات' },
      { to: '/student/supervisor-notes', icon: 'message', label: 'ملاحظات المشرف'    },
      { to: '/student/final-grade', icon: 'grade',      label: 'علامتي النهائية'   },
    ],
  },
  {
    title: 'الحساب',
    links: [
      { to: '/student/account', icon: 'user', label: 'حسابي والإشعارات' },
    ],
  },
]

export function DashboardLayout() {
  const { student, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/student/login', { replace: true })
  }

  return (
    <NotificationsProvider role="student">
    <CommandPalette role="student" onLogout={handleLogout} />
    <AppShell className="ds-shell">

      {/* ════════ SIDEBAR ════════ */}
      <aside className="ds-sidebar">

        {/* Logo */}
        <div className="ds-logo">
          <CapstoneLogotype variant="white" height={38} tagline="Student Portal" />
        </div>

        {/* Nav */}
        <nav className="ds-nav">
          {NAV_SECTIONS.map((section, si) => (
            <div key={si} className="ds-nav-section">
              {section.title && (
                <div className="ds-nav-section-title">{section.title}</div>
              )}
              {section.links.map(link => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.end}
                  className={({ isActive }) =>
                    'ds-nav-link' + (isActive ? ' active' : '')
                  }
                >
                  <Icon name={link.icon} size={18} strokeWidth={1.8} /><span>{link.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
          <NavMarker />
        </nav>

        <UserMenu name={student?.name} email={student?.email} roleLabel="طالب"
          profileTo="/student/account" profileLabel="حسابي والإشعارات" onLogout={handleLogout} />

      </aside>

      {/* ════════ MAIN ════════ */}
      <div className="ds-main">
        <PageOutlet />
      </div>

    </AppShell>
    <Tour role="student" userId={student?.id} />
    </NotificationsProvider>
  )
}
