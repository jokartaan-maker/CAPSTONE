/**
 * Month calendar + day agenda. Pure presentation — pages feed it CalEvent[].
 * Week starts on Saturday (Syrian academic week); grid flows right-to-left.
 */
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon, type IconName } from '../ui/icons'
import { toast } from '../ui/Toast'
import { saveBlob } from '../../api/client'
import { buildIcs } from '../../lib/ics'
import { dayKey, formatDate, formatTime } from '../../lib/format'
import { WEEKDAYS, buildMonth, satIndex } from '../../lib/calendar'
import './CalendarView.css'

export type CalKind   = 'deadline' | 'task'
export type CalStatus = 'done' | 'overdue' | 'upcoming' | 'pending'

export interface CalEvent {
  id:        string
  date:      Date
  /** true when the source only has a date (tasks) — hides the time */
  allDay?:   boolean
  kind:      CalKind
  status:    CalStatus
  title:     string
  subtitle?: string
  url?:      string
}

const KIND_LABEL: Record<CalKind, string>  = { deadline: 'موعد تسليم', task: 'مهمة' }
const KIND_ICON:  Record<CalKind, IconName> = { deadline: 'upload', task: 'task' }
const STATUS_LABEL: Record<CalStatus, string> = {
  done: 'مكتمل', overdue: 'متأخر', upcoming: 'قادم', pending: 'بانتظار المراجعة',
}

const sameDay  = (a: Date, b: Date) => dayKey(a) === dayKey(b)


function EventChip({ e }: { e: CalEvent }) {
  return (
    <span className={`cal-chip kind-${e.kind} st-${e.status}`} title={`${KIND_LABEL[e.kind]}: ${e.title}`}>
      <span className="cal-chip-dot" />
      <span className="cal-chip-text">{e.title}</span>
    </span>
  )
}

function AgendaItem({ e, showDate }: { e: CalEvent; showDate?: boolean }) {
  const navigate = useNavigate()
  const Tag = e.url ? 'button' : 'div'
  return (
    <Tag
      type={e.url ? 'button' : undefined}
      className={`cal-ag-item kind-${e.kind} st-${e.status}`}
      onClick={e.url ? () => navigate(e.url!) : undefined}
    >
      <span className="cal-ag-icon"><Icon name={KIND_ICON[e.kind]} size={15} /></span>
      <span className="cal-ag-main">
        <span className="cal-ag-title">{e.title}</span>
        <span className="cal-ag-meta">
          {showDate && <>{formatDate(e.date, { weekday: 'short', day: 'numeric', month: 'short' })} · </>}
          {!e.allDay && <>{formatTime(e.date)} · </>}
          {e.subtitle ?? KIND_LABEL[e.kind]}
        </span>
      </span>
      <span className={`cal-ag-status st-${e.status}`}>{STATUS_LABEL[e.status]}</span>
    </Tag>
  )
}

interface CalendarViewProps {
  events:   CalEvent[]
  loading?: boolean
}

export function CalendarView({ events, loading }: CalendarViewProps) {
  const today = useMemo(() => new Date(), [])
  const [cursor, setCursor]     = useState(() => new Date(today.getFullYear(), today.getMonth(), 1))
  const [selected, setSelected] = useState<Date>(today)
  const [filter, setFilter]     = useState<'all' | CalKind>('all')

  const visible = useMemo(() => events.filter(e => filter === 'all' || e.kind === filter), [events, filter])

  const byDay = useMemo(() => {
    const m = new Map<string, CalEvent[]>()
    for (const e of visible) {
      const k = dayKey(e.date)
      if (!m.has(k)) m.set(k, [])
      m.get(k)!.push(e)
    }
    for (const list of m.values()) list.sort((a, b) => +a.date - +b.date)
    return m
  }, [visible])

  const days = useMemo(() => buildMonth(cursor), [cursor])
  const monthTitle = formatDate(cursor, { month: 'long', year: 'numeric' })

  const selectedEvents = byDay.get(dayKey(selected)) ?? []
  const upcoming = useMemo(() => {
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
    const end = new Date(start); end.setDate(end.getDate() + 14)
    return visible
      .filter(e => e.date >= start && e.date < end && e.status !== 'done')
      .sort((a, b) => +a.date - +b.date)
      .slice(0, 8)
  }, [visible, today])
  const overdue = visible.filter(e => e.status === 'overdue').length

  const move = (delta: number) => setCursor(c => new Date(c.getFullYear(), c.getMonth() + delta, 1))
  const goToday = () => { setCursor(new Date(today.getFullYear(), today.getMonth(), 1)); setSelected(today) }

  /* ما بقي من المواعيد حسب التصفية الحالية */
  const ahead = visible.filter(e => e.status !== 'done' && dayKey(e.date) >= dayKey(today))
  const exportIcs = () => {
    const ics = buildIcs(ahead.map(e => ({ ...e, details: (e.kind === 'task' && e.subtitle) || KIND_LABEL[e.kind] })))
    saveBlob(new Blob([ics], { type: 'text/calendar;charset=utf-8' }), 'capstone.ics')
    toast.success('نُزّل ملف المواعيد', { description: 'افتحه لتضيفها إلى تقويم جهازك، مع تذكير قبل كل موعد بيوم.' })
  }

  return (
    <div className="cal">
      {/* ── toolbar ── */}
      <div className="cal-toolbar">
        <div className="cal-nav">
          <button type="button" className="cal-nav-btn" onClick={() => move(-1)} aria-label="الشهر السابق">
            <Icon name="chevronR" size={18} />
          </button>
          <h2 className="cal-month" aria-live="polite">{monthTitle}</h2>
          <button type="button" className="cal-nav-btn" onClick={() => move(1)} aria-label="الشهر التالي">
            <Icon name="chevronL" size={18} />
          </button>
          <button type="button" className="cal-today-btn" onClick={goToday}>اليوم</button>
        </div>

        <div className="cal-tools">
          <button type="button" className="cal-today-btn cal-export" disabled={!ahead.length} onClick={exportIcs}
            title={ahead.length ? 'ملف تضيفه إلى تقويم جوالك أو Google أو Outlook' : 'لا توجد مواعيد قادمة'}>
            <Icon name="calendar" size={14} />أضف إلى تقويمي
          </button>
          <div className="cal-filters" role="tablist" aria-label="تصفية">
            {([['all', 'الكل'], ['deadline', 'مواعيد التسليم'], ['task', 'المهام']] as const).map(([k, l]) => (
              <button key={k} role="tab" aria-selected={filter === k} className={filter === k ? 'is-on' : ''} onClick={() => setFilter(k)}>
                {k !== 'all' && <span className={`cal-legend-dot kind-${k}`} />}
                {l}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="cal-layout">
        {/* ── month grid ── */}
        <div className={`cal-grid-card${loading ? ' is-loading' : ''}`}>
          <div className="cal-weekdays">
            {WEEKDAYS.map((w, i) => <div key={w} className={i === 6 ? 'is-weekend' : ''}>{w}</div>)}
          </div>
          <div className="cal-grid">
            {days.map(d => {
              const k = dayKey(d)
              const list = byDay.get(k) ?? []
              const out = d.getMonth() !== cursor.getMonth()
              const isToday = sameDay(d, today)
              const isSel = sameDay(d, selected)
              return (
                <button
                  key={k}
                  type="button"
                  className={[
                    'cal-day',
                    out && 'is-out', isToday && 'is-today', isSel && 'is-selected',
                    satIndex(d) === 6 && 'is-weekend', list.some(e => e.status === 'overdue') && 'has-overdue',
                  ].filter(Boolean).join(' ')}
                  onClick={() => setSelected(d)}
                  aria-label={`${formatDate(d, { weekday: 'long', day: 'numeric', month: 'long' })}${list.length ? `، ${list.length} أحداث` : ''}`}
                  aria-pressed={isSel}
                >
                  <span className="cal-day-num">{d.getDate()}</span>
                  <span className="cal-day-events">
                    {list.slice(0, 3).map(e => <EventChip key={e.id} e={e} />)}
                    {list.length > 3 && <span className="cal-more">+{list.length - 3} أخرى</span>}
                  </span>
                  {list.length > 0 && (
                    <span className="cal-day-dots" aria-hidden="true">
                      {list.slice(0, 4).map(e => <span key={e.id} className={`kind-${e.kind} st-${e.status}`} />)}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
          {loading && <div className="cal-loading"><span className="sp-ring sp-ring--md" /></div>}
        </div>

        {/* ── side agenda ── */}
        <aside className="cal-side">
          <section className="cal-side-card">
            <div className="cal-side-head">
              <div>
                <div className="cal-side-eyebrow">{sameDay(selected, today) ? 'اليوم' : 'اليوم المحدد'}</div>
                <div className="cal-side-title">{formatDate(selected, { weekday: 'long', day: 'numeric', month: 'long' })}</div>
              </div>
              <span className="cal-side-count">{selectedEvents.length}</span>
            </div>
            {selectedEvents.length ? (
              <div className="cal-ag-list">{selectedEvents.map(e => <AgendaItem key={e.id} e={e} />)}</div>
            ) : (
              <div className="cal-side-empty">
                <Icon name="calendar" size={22} />
                <span>لا توجد أحداث في هذا اليوم</span>
              </div>
            )}
          </section>

          <section className="cal-side-card">
            <div className="cal-side-head">
              <div>
                <div className="cal-side-eyebrow">الأسبوعان القادمان</div>
                <div className="cal-side-title">ما ينتظرك</div>
              </div>
              {overdue > 0 && <span className="cal-overdue-pill">{overdue} متأخر</span>}
            </div>
            {upcoming.length ? (
              <div className="cal-ag-list">{upcoming.map(e => <AgendaItem key={e.id} e={e} showDate />)}</div>
            ) : (
              <div className="cal-side-empty">
                <Icon name="checkCircle" size={22} />
                <span>{loading ? 'جارٍ التحميل…' : 'لا شيء مستحق خلال أسبوعين 🎉'}</span>
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  )
}
