import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useStaffAuth } from '../../context/StaffAuthContext'
import type { StaffRole } from '../../api/staffAuth'
import { CapstoneLogotype } from '../ui/CapstoneLogotype'
import { NotificationsProvider } from '../../context/NotificationsContext'
import { CommandPalette } from '../ui/CommandPalette'
import { Icon } from '../ui/icons'
import { initials } from '../../lib/utils'
import './SupervisorLayout.css'
import './StaffLayout.css'

interface NavSection { title: string | null; links: { to: string; label: string }[] }

const PORTAL: Record<StaffRole, { tagline: string; nav: NavSection[] }> = {
  committee: {
    tagline: 'Committee Portal',
    nav: [
      { title: null, links: [{ to: '/committee/dashboard', label: 'نظرة عامة' }] },
      { title: 'أعمال اللجنة', links: [
        { to: '/committee/ideas',       label: 'مراجعة الأفكار' },
        { to: '/committee/evaluations', label: 'تقييم العروض' },
        { to: '/committee/deadlines',   label: 'مراحل التسليم' },
      ] },
      { title: 'الحساب', links: [{ to: '/committee/profile', label: 'ملفي الشخصي' }] },
    ],
  },
  admin: {
    tagline: 'Admin Portal',
    nav: [
      { title: null, links: [{ to: '/admin/dashboard', label: 'نظرة عامة' }] },
      { title: 'الحسابات', links: [
        { to: '/admin/supervisors', label: 'المشرفون' },
        { to: '/admin/students',    label: 'الطلاب' },
        { to: '/admin/committee',   label: 'أعضاء اللجنة' },
      ] },
      { title: 'الإعدادات', links: [{ to: '/admin/terms', label: 'الفصول الدراسية' }] },
      { title: 'الحساب',    links: [{ to: '/admin/profile', label: 'ملفي الشخصي' }] },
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
      <div className="sl-shell">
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
                    <span>{l.label}</span>
                  </NavLink>
                ))}
              </div>
            ))}
          </nav>

          <div className="sl-user">
            <div className="sl-user-avatar">{initials(user?.name)}</div>
            <div className="sl-user-info">
              <span className="sl-user-name">{user?.name ?? '—'}</span>
              <span className="sl-user-role">{roleLabel}</span>
            </div>
            <button className="sl-logout-btn" onClick={() => void handleLogout()} title="تسجيل الخروج" aria-label="تسجيل الخروج">
              <Icon name="logout" size={15} strokeWidth={2.2} />
            </button>
          </div>
        </aside>

        <div className="sl-main"><Outlet /></div>
      </div>
    </NotificationsProvider>
  )
}
