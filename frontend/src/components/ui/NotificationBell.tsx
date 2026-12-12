import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useNotifications } from '../../context/NotificationsContext'
import type { AppNotification, NotificationType } from '../../api/notifications'
import { timeAgo } from '../../lib/format'
import { Icon, type IconName } from './icons'
import './NotificationBell.css'

export const NOTIF_ICON: Record<NotificationType, IconName> = {
  join_request: 'users',
  team:         'users',
  note:         'message',
  task:         'task',
  deadline:     'clock',
  submission:   'upload',
  idea:         'bulb',
  system:       'info',
}
export const NOTIF_TONE: Record<NotificationType, string> = {
  join_request: 'blue',
  team:         'teal',
  note:         'purple',
  task:         'slate',
  deadline:     'amber',
  submission:   'green',
  idea:         'amber',
  system:       'slate',
}

export function NotificationRow({ n, onOpen }: { n: AppNotification; onOpen: (n: AppNotification) => void }) {
  return (
    <button
      type="button"
      className={`nb-item${n.read_at ? '' : ' is-unread'}${n.level === 'urgent' ? ' is-urgent' : ''}`}
      onClick={() => onOpen(n)}
    >
      <span className={`nb-item-icon tone-${NOTIF_TONE[n.type]}`}>
        <Icon name={NOTIF_ICON[n.type]} size={16} />
      </span>
      <span className="nb-item-main">
        <span className="nb-item-title">{n.title}</span>
        {n.body && <span className="nb-item-body">{n.body}</span>}
        <span className="nb-item-time">{timeAgo(n.created_at)}</span>
      </span>
      {!n.read_at && <span className="nb-item-dot" aria-label="غير مقروء" />}
    </button>
  )
}

export function NotificationBell() {
  const ctx = useNotifications()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<'all' | 'unread'>('all')
  const wrapRef = useRef<HTMLDivElement>(null)
  const prevUnread = useRef(0)
  const [ring, setRing] = useState(false)

  // close on outside click / Esc
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (!wrapRef.current?.contains(e.target as Node)) setOpen(false) }
    const onKey  = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])

  // wiggle the bell when the unread count goes up
  const unread = ctx?.unreadCount ?? 0
  useEffect(() => {
    if (unread > prevUnread.current) {
      setRing(true)
      const t = window.setTimeout(() => setRing(false), 900)
      prevUnread.current = unread
      return () => window.clearTimeout(t)
    }
    prevUnread.current = unread
  }, [unread])

  if (!ctx) return null
  const { items, loading, markRead, markAllRead, role } = ctx
  const list = tab === 'unread' ? items.filter(n => !n.read_at) : items

  const openItem = (n: AppNotification) => {
    markRead(n.id)
    setOpen(false)
    if (n.url) navigate(n.url)
  }

  return (
    <div className="nb-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`hb-icon-btn${open ? ' is-active' : ''}${ring ? ' nb-ring' : ''}`}
        onClick={() => setOpen(o => !o)}
        aria-label={unread ? `الإشعارات، ${unread} غير مقروءة` : 'الإشعارات'}
        aria-expanded={open}
        aria-haspopup="dialog"
        title="الإشعارات"
      >
        <Icon name="bell" size={18} />
        {unread > 0 && <span className="nb-badge">{unread > 9 ? '9+' : unread}</span>}
      </button>

      {open && (
        <div className="nb-panel" role="dialog" aria-label="الإشعارات">
          <div className="nb-head">
            <div className="nb-head-title">
              الإشعارات
              {unread > 0 && <span className="nb-head-count">{unread} جديدة</span>}
            </div>
            <button type="button" className="nb-link" onClick={markAllRead} disabled={!unread}>
              <Icon name="check" size={13} /> تحديد الكل كمقروء
            </button>
          </div>

          <div className="nb-tabs" role="tablist">
            <button role="tab" aria-selected={tab === 'all'} className={tab === 'all' ? 'is-on' : ''} onClick={() => setTab('all')}>
              الكل <span>{items.length}</span>
            </button>
            <button role="tab" aria-selected={tab === 'unread'} className={tab === 'unread' ? 'is-on' : ''} onClick={() => setTab('unread')}>
              غير المقروءة <span>{unread}</span>
            </button>
          </div>

          <div className="nb-list">
            {loading && !items.length ? (
              [0, 1, 2].map(i => <div key={i} className="nb-skel"><span /><span /></div>)
            ) : list.length ? (
              list.map(n => <NotificationRow key={n.id} n={n} onOpen={openItem} />)
            ) : (
              <div className="nb-empty">
                <span className="nb-empty-icon"><Icon name="bell" size={22} /></span>
                <strong>{tab === 'unread' ? 'لا شيء جديد' : 'لا توجد إشعارات'}</strong>
                <span>كل شيء تحت السيطرة ✨</span>
              </div>
            )}
          </div>

          {role === 'student' && (
            <button type="button" className="nb-foot" onClick={() => { setOpen(false); navigate('/student/account') }}>
              كل الإشعارات والتفضيلات
              <Icon name="arrowL" size={14} />
            </button>
          )}
        </div>
      )}
    </div>
  )
}
