import { Link, useLocation } from 'react-router-dom'
import { CapstoneLogotype } from './CapstoneLogotype'
import { ThemeToggle } from './ThemeToggle'
import { NotificationBell } from './NotificationBell'
import { SearchTrigger } from './CommandPalette'
import { useNotifications } from '../../context/NotificationsContext'
import './ThemeToggle.css'

/**
 * Right-hand block of every page topbar: theme toggle + Capstone lockup.
 * The caption and home link follow the current portal.
 */
export function HeaderBrand({ height = 34 }: { height?: number }) {
  const { pathname } = useLocation()
  const inApp = useNotifications() !== null
  const isSupervisor = pathname.startsWith('/supervisor')
  const isStudent    = pathname.startsWith('/student')

  const tagline = isSupervisor ? 'Supervisor Portal' : isStudent ? 'Student Portal' : 'Graduation Platform'
  const isAuth  = /\/(login|register|forgot-password|reset-password)$/.test(pathname)
  const home    = isAuth ? '/' : isSupervisor ? '/supervisor/dashboard' : isStudent ? '/student/dashboard' : '/'

  return (
    <div className="header-brand">
      {inApp && <SearchTrigger />}
      {inApp && <NotificationBell />}
      <ThemeToggle />
      <span className="header-brand-sep" aria-hidden="true" />
      <Link to={home} className="header-brand-logo" aria-label="Capstone — الصفحة الرئيسية">
        <CapstoneLogotype height={height} tagline={tagline} />
      </Link>
    </div>
  )
}
