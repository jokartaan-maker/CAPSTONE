import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { Icon } from '../ui/icons'
import { onStartTour } from '../tour/events'
import './AppShell.css'

const NavContext = createContext<{ open: boolean; toggle: () => void } | null>(null)

/** هيكل البوابات الأربع: أول ابن هو <aside>، ويتحوّل إلى درج تحت 860px */
export function AppShell({ className, children }: { className: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => setOpen(false), [pathname])
  useEffect(() => onStartTour(() => setOpen(false)), [])

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    const aside = ref.current?.querySelector('aside')
    aside?.querySelector<HTMLElement>('a.active, a')?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey); previous?.focus?.() }
  }, [open])

  return (
    <NavContext.Provider value={{ open, toggle: () => setOpen(o => !o) }}>
      <div ref={ref} className={`app-shell ${className}${open ? ' nav-open' : ''}`}
        onClick={e => { if ((e.target as HTMLElement).closest('aside a')) setOpen(false) }}>
        {children}
        <div className="nav-scrim" onClick={() => setOpen(false)} />
      </div>
    </NavContext.Provider>
  )
}

/** زر القائمة في الشريط العلوي — يظهر على الشاشات الصغيرة فقط */
export function NavToggle() {
  const nav = useContext(NavContext)
  if (!nav) return null
  return (
    <button type="button" className="nav-toggle" onClick={nav.toggle} aria-expanded={nav.open} aria-label="القائمة">
      <Icon name="menu" size={18} />
    </button>
  )
}
