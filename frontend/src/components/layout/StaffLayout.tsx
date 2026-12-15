import { NavLink, useNavigate } from 'react-router-dom'
import { useStaffAuth } from '../../context/StaffAuthContext'
import type { StaffRole } from '../../api/staffAuth'
import { CapstoneLogotype } from '../ui/CapstoneLogotype'
import { NotificationsProvider } from '../../context/NotificationsContext'
import { CommandPalette } from '../ui/CommandPalette'
import { AppShell } from './AppShell'
import { NavMarker } from './NavMarker'
import { Tour } from '../tour/Tour'
import { UserMenu } from './UserMenu'
import { PageOutlet } from '../ErrorBoundary'
import { Icon, type IconName } from '../ui/icons'
import './SupervisorLayout.css'
import './StaffLayout.css'

interface NavSection { title: string | null; links: { to: string; icon: IconName; label: string }[] }

const PORTAL: Record<StaffRole, { tagline: string; nav: NavSection[] }> = {
  committee: {
    tagline: 'Committee Portal',
    nav: [
      { title: null, links: [{ to: '/committee/dashboard', icon: 'home', label: 'نظرة عامة' }] },
      { title: 'أعمال اللجنة', links: [
        { to: '/committee/ideas', icon: 'bulb',       label: 'مراجعة الأفكار' },
        { to: '/committee/evaluations', icon: 'grade', label: 'تقييم العروض' },
        { to: '/committee/deadlines', icon: 'calendar',   label: 'مراحل التسليم' },
      ] },
      { title: 'الحساب', links: [{ to: '/committee/profile', icon: 'user', label: 'ملفي الشخصي' }] },
    ],
  },
  admin: {
    tagline: 'Admin Portal',
    nav: [
      { title: null, links: [
        { to: '/admin/dashboard', icon: 'home',  label: 'نظرة عامة' },
        { to: '/admin/statistics', icon: 'chart', label: 'الإحصائيات' },
      ] },
      { title: 'الحسابات', links: [
        { to: '/admin/supervisors', icon: 'shield', label: 'المشرفون' },
        { to: '/admin/students', icon: 'users',    label: 'الطلاب' },
        { to: '/admin/committee', icon: 'checkCircle',   label: 'أعضاء اللجنة' },
      ] },
      { title: 'الإعدادات', links: [{ to: '/admin/terms', icon: 'calendar', label: 'الفصول الدراسية' }] },
      { title: 'الحساب',    links: [{ to: '/admin/profile', icon: 'user', label: 'ملفي الشخصي' }] },
    ],
  },
}

/** هيكل بوابتي اللجنة والإدارة — نفس هوية SupervisorLayout */
export function StaffLayout({ role }: { role: StaffRole }) {
  const { user, logout } = useStaffAuth(role)
  const navigate = useNavigate()
  const { tagline, nav } = PORTAL[role]

  const handleLogout = async () => {
    await logout()
    navigate(`/${role}/login`, { replace: true })
  }

  const roleLabel = user && 'role_label' in user ? user.role_label : 'مدير النظام'

  return (
    <NotificationsProvider role={role}>
      <CommandPalette role={role} onLogout={handleLogout} />
      <AppShell className="sl-shell">
        <aside className="sl-sidebar">
          <div className="sl-logo">
            <CapstoneLogotype variant="white" height={38} tagline={tagline} />
          </div>

          <nav className="sl-nav">
            {nav.map((section, i) => (
              <div key={i} className="sl-nav-section">
                {section.title && <div className="sl-nav-section-title">{section.title}</div>}
                {section.links.map(l => (
                  <NavLink key={l.to} to={l.to} className={({ isActive }) => 'sl-nav-link' + (isActive ? ' active' : '')}>
                    <Icon name={l.icon} size={18} strokeWidth={1.8} /><span>{l.label}</span>
                  </NavLink>
                ))}
              </div>
            ))}
            <NavMarker />
          </nav>

          <UserMenu name={user?.name} email={user?.email} roleLabel={roleLabel}
            profileTo={`/${role}/profile`} profileLabel="ملفي الشخصي" onLogout={handleLogout} />
        </aside>

        <div className="sl-main"><PageOutlet /></div>
      </AppShell>
      <Tour role={role} userId={user?.id} />
    </NotificationsProvider>
  )
}
