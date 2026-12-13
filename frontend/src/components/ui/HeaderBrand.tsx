import { Link, useLocation } from 'react-router-dom'
import { CapstoneLogotype } from './CapstoneLogotype'
import { ThemeToggle } from './ThemeToggle'
import { NotificationBell } from './NotificationBell'
import { SearchTrigger } from './CommandPalette'
import { NavToggle } from '../layout/AppShell'
import { useNotifications } from '../../context/NotificationsContext'
import './ThemeToggle.css'

const PORTALS: Record<string, string | undefined> = {
  student:    'Student Portal',
  supervisor: 'Supervisor Portal',
  committee:  'Committee Portal',
  admin:      'Admin Portal',
}

/**
 * Right-hand block of every page topbar: theme toggle + Capstone lockup.
 * The caption and home link follow the current portal.
 */
export function HeaderBrand({ height = 34 }: { height?: number }) {
  const { pathname } = useLocation()
  const inApp = useNotifications() !== null
  const portal = PORTALS[pathname.split('/')[1]]

  const tagline = portal ?? 'Graduation Platform'
  const isAuth  = /\/(login|register|forgot-password|reset-password)$/.test(pathname)
  const home    = isAuth || !portal ? '/' : `/${pathname.split('/')[1]}/dashboard`

  return (
    <div className={`header-brand${inApp ? ' header-brand--app' : ''}`}>
      {inApp && <NavToggle />}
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
