import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { ActivityEvent, ActivityKind } from '../../lib/activity'
import { dayKey, formatDate, formatTime, toDate } from '../../lib/format'
import { EmptyState } from './EmptyState'
import './ActivityTimeline.css'

/* ── أيقونة ولون لكل نوع حدث ── */
const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
const KIND: Record<ActivityKind, { tone: string; icon: ReactNode }> = {
  team_created:  { tone: 'brand',   icon: <svg viewBox="0 0 24 24" {...P}><path d="M12 5v14M5 12h14"/></svg> },
  member_joined: { tone: 'brand',   icon: <svg viewBox="0 0 24 24" {...P}><circle cx="9" cy="8" r="4"/><path d="M2 21v-1a6 6 0 0 1 12 0v1M19 8v6M16 11h6"/></svg> },
  team_approved: { tone: 'success', icon: <svg viewBox="0 0 24 24" {...P}><path d="M20 6L9 17l-5-5"/></svg> },
  team_rejected: { tone: 'danger',  icon: <svg viewBox="0 0 24 24" {...P}><path d="M18 6L6 18M6 6l12 12"/></svg> },
  task_created:  { tone: 'neutral', icon: <svg viewBox="0 0 24 24" {...P}><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg> },
  task_done:     { tone: 'success', icon: <svg viewBox="0 0 24 24" {...P}><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 12l3 3 5-6"/></svg> },
  submission:    { tone: 'brand',   icon: <svg viewBox="0 0 24 24" {...P}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/></svg> },
  graded:        { tone: 'purple',  icon: <svg viewBox="0 0 24 24" {...P}><path d="M12 2l3 7h7l-5.5 4.5L18 21l-6-4-6 4 1.5-7.5L2 9h7z"/></svg> },
  returned:      { tone: 'warning', icon: <svg viewBox="0 0 24 24" {...P}><path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/></svg> },
  note:          { tone: 'warning', icon: <svg viewBox="0 0 24 24" {...P}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg> },
  note_resolved: { tone: 'success', icon: <svg viewBox="0 0 24 24" {...P}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 10l2.5 2.5L16 7"/></svg> },
}

const PAGE = 12

function dayLabel(d: Date): string {
  const today = new Date()
  const yesterday = new Date(); yesterday.setDate(today.getDate() - 1)
  if (dayKey(d) === dayKey(today))     return 'اليوم'
  if (dayKey(d) === dayKey(yesterday)) return 'أمس'
  return formatDate(d, { weekday: 'long', day: 'numeric', month: 'long' })
}

/**
 * سجل نشاط الفريق: من عمل ماذا ومتى، مجمّعاً حسب اليوم (الأحدث أولاً).
 * `load` تجلب الأحداث، و`reloadKey` يعيد الجلب عند تغيّره.
 */
export function ActivityTimeline({ load, reloadKey, title = 'نشاط الفريق', cardClass = 'db-card' }: {
  load: () => Promise<ActivityEvent[]>
  reloadKey?: unknown
  title?: string
  /** db-card للطالب، sl-card للمشرف */
  cardClass?: string
}) {
  const [events,  setEvents]  = useState<ActivityEvent[] | null>(null)
  const [error,   setError]   = useState('')
  const [visible, setVisible] = useState(PAGE)

  useEffect(() => {
    let active = true
    setError('')
    load()
      .then(e => { if (active) { setEvents(e); setVisible(PAGE) } })
      .catch(() => { if (active) setError('تعذّر تحميل سجل النشاط') })
    return () => { active = false }
    // load تتغيّر مع كل render؛ نعيد الجلب فقط عند تغيّر reloadKey
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadKey])

  const shown = events?.slice(0, visible) ?? []
  const groups: { key: string; label: string; items: ActivityEvent[] }[] = []
  for (const e of shown) {
    const d = toDate(e.at)
    const key = dayKey(d)
    const g = groups[groups.length - 1]
    if (g && g.key === key) g.items.push(e)
    else groups.push({ key, label: dayLabel(d), items: [e] })
  }

  return (
    <div className={`${cardClass} at-card`}>
      <div className="at-head">
        <div className="at-title">{title}</div>
        {events && events.length > 0 && <span className="at-count">{events.length} حدث</span>}
      </div>

      {error ? (
        <EmptyState compact art="error" title={error} />
      ) : !events ? (
        <div className="at-body">
          {[1, 2, 3].map(i => (
            <div key={i} className="at-item">
              <div className="skel-block" style={{ width: 30, height: 30, borderRadius: '50%', flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <div className="skel-block" style={{ width: '60%', height: 12, borderRadius: 4, marginBottom: 6 }} />
                <div className="skel-block" style={{ width: '35%', height: 10, borderRadius: 4 }} />
              </div>
            </div>
          ))}
        </div>
      ) : events.length === 0 ? (
        <EmptyState compact art="calendar" title="لا يوجد نشاط بعد"
          text="ستظهر هنا المهام المنجزة والملفات المرفوعة والملاحظات فور حدوثها." />
      ) : (
        <div className="at-body">
          {groups.map(g => (
            <div key={g.key} className="at-group">
              <div className="at-day">{g.label}</div>
              <ol className="at-list">
                {g.items.map(e => {
                  const k = KIND[e.kind]
                  const content = (
                    <>
                      <div className="at-text">
                        {e.actor && <strong>{e.actor} </strong>}
                        {e.title}
                      </div>
                      {e.detail && <div className="at-detail">{e.detail}</div>}
                    </>
                  )
                  return (
                    <li key={e.id} className="at-item">
                      <span className={`at-icon at-tone-${k.tone}`} aria-hidden>{k.icon}</span>
                      <div className="at-main">
                        {e.to ? <Link to={e.to} className="at-link">{content}</Link> : content}
                      </div>
                      {!e.dateOnly && <time className="at-time" dateTime={toDate(e.at).toISOString()}>{formatTime(toDate(e.at))}</time>}
                    </li>
                  )
                })}
              </ol>
            </div>
          ))}
          {events.length > visible && (
            <button type="button" className="btn btn-ghost at-more" onClick={() => setVisible(v => v + PAGE)}>
              عرض المزيد ({events.length - visible})
            </button>
          )}
        </div>
      )}
    </div>
  )
}
