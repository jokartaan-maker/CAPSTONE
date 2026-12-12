import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { deadlinesApi } from '../../api/deadlines'
import { tasksApi } from '../../api/tasks'
import { HeaderBrand } from '../../components/ui/HeaderBrand'
import { Alert } from '../../components/ui/Alert'
import { CalendarView, type CalEvent, type CalStatus } from '../../components/calendar/CalendarView'
import { parseDate } from '../../lib/format'
import type { Deadline, Task } from '../../types/api'

function deadlineStatus(d: Deadline): CalStatus {
  switch (d.status) {
    case 'graded':    return 'done'
    case 'submitted':
    case 'late':      return 'pending'
    case 'missed':    return 'overdue'
    default:          return d.is_past ? 'overdue' : 'upcoming'
  }
}

function toEvents(deadlines: Deadline[], tasks: Task[]): CalEvent[] {
  const out: CalEvent[] = deadlines.map(d => ({
    id: `d-${d.id}`, kind: 'deadline', date: parseDate(d.due_at),
    status: deadlineStatus(d), title: d.title,
    subtitle: d.status_label, url: `/student/reports/${d.id}`,
  }))
  for (const t of tasks) {
    if (!t.due_date) continue
    out.push({
      id: `t-${t.id}`, kind: 'task', date: parseDate(t.due_date), allDay: true,
      status: t.status === 'done' ? 'done' : t.is_overdue ? 'overdue' : 'upcoming',
      title: t.title,
      subtitle: [t.assignee?.name ?? 'بلا مسؤول', t.priority_label].join(' · '),
      url: '/student/team/tasks',
    })
  }
  return out
}

export function CalendarPage() {
  const [events, setEvents]   = useState<CalEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [hasTeam, setHasTeam] = useState(true)
  const [error, setError]     = useState('')

  useEffect(() => {
    let alive = true
    void (async () => {
      try {
        const dl = await deadlinesApi.index()
        if (!alive) return
        setHasTeam(dl.has_team)
        const tasks = dl.has_team ? await tasksApi.index().then(r => r.tasks).catch(() => []) : []
        if (alive) setEvents(toEvents(dl.deadlines, tasks))
      } catch {
        if (alive) setError('تعذّر تحميل المواعيد، حاول مجدداً.')
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => { alive = false }
  }, [])

  return (
    <div className="ds-page-wrap">
      <header className="ds-topbar">
        <div className="ds-topbar-breadcrumb">
          <Link to="/student/dashboard">مساحة الطالب</Link>
          <span className="ds-topbar-sep">/</span>
          <span className="ds-topbar-current">التقويم والمواعيد</span>
        </div>
        <HeaderBrand />
      </header>

      <div className="ds-body">
        <div className="ds-body-inner" style={{ maxWidth: 1240 }}>
          <div className="ds-page-head">
            <h1 className="ds-page-title">التقويم والمواعيد</h1>
            <p className="ds-page-sub">مواعيد التسليم ومهام فريقك في مكان واحد. اضغط على أي يوم لعرض تفاصيله.</p>
          </div>

          {error && <Alert variant="error">{error}</Alert>}
          {!loading && !hasTeam && (
            <Alert variant="info">
              لست في فريق بعد، لذلك لا توجد مواعيد أو مهام. <Link to="/student/teams/explore">استكشف الفرق</Link>
            </Alert>
          )}

          <CalendarView events={events} loading={loading} />
        </div>
      </div>
    </div>
  )
}
