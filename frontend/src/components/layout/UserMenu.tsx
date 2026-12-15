import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '../ui/icons'
import { initials } from '../../lib/utils'
import { safeLogout } from '../../lib/unsaved'
import { startTour } from '../tour/events'
import './UserMenu.css'

interface Props {
  name?:        string | null
  email?:       string | null
  /** الدور كما يظهر تحت الاسم: طالب، أستاذ مشارك، رئيس اللجنة... */
  roleLabel:    string
  profileTo:    string
  profileLabel: string
  onLogout:     () => Promise<void>
}

/** قائمة الحساب أسفل القائمة الجانبية، مشتركة بين البوابات الأربع */
export function UserMenu({ name, email, roleLabel, profileTo, profileLabel, onLogout }: Props) {
  const [open, setOpen]       = useState(false)
  const [leaving, setLeaving] = useState(false)
  const wrap    = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const menuId  = useId()

  const items = () => [...(wrap.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])]

  useEffect(() => {
    if (!open) return
    items()[0]?.focus()
    const onDown = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])

  const onKey = (e: KeyboardEvent) => {
    if (!open) return
    if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); trigger.current?.focus(); return }
    if (e.key === 'Tab')    { setOpen(false); return }
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key]
    if (!step) return
    e.preventDefault()
    const list = items()
    list[(list.indexOf(document.activeElement as HTMLElement) + step + list.length) % list.length]?.focus()
  }

  const leave = async () => {
    setLeaving(true)
    try { await safeLogout(onLogout) } finally { setLeaving(false); setOpen(false) }
  }

  return (
    <div className="um" ref={wrap} onKeyDown={onKey}>
      {open && (
        <div className="um-menu" id={menuId} role="menu" aria-label="قائمة الحساب">
          <div className="um-head">
            <strong>{name ?? '—'}</strong>
            {email && <bdi>{email}</bdi>}
          </div>
          <Link to={profileTo} role="menuitem" className="um-item" onClick={() => setOpen(false)}>
            <Icon name="user" size={17} strokeWidth={1.8} />{profileLabel}
          </Link>
          <button type="button" role="menuitem" className="um-item" onClick={() => { setOpen(false); startTour() }}>
            <Icon name="compass" size={17} strokeWidth={1.8} />جولة تعريفية
          </button>
          <button type="button" role="menuitem" className="um-item um-item--danger" disabled={leaving} onClick={() => void leave()}>
            <Icon name="logout" size={17} strokeWidth={1.8} />{leaving ? 'جارٍ تسجيل الخروج...' : 'تسجيل الخروج'}
          </button>
        </div>
      )}

      <button ref={trigger} type="button" className="um-trigger" aria-haspopup="menu" aria-expanded={open}
        aria-controls={open ? menuId : undefined} onClick={() => setOpen(o => !o)}>
        <span className="um-avatar" aria-hidden="true">{initials(name)}</span>
        <span className="um-id">
          <span className="um-name">{name ?? '—'}</span>
          <span className="um-role">{roleLabel}</span>
        </span>
        <Icon name="chevronsUD" size={16} className="um-caret" />
      </button>
    </div>
  )
}
