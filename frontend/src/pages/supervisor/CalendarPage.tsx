import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supTeamsApi } from '../../api/supervisor/teams'
import { supTasksApi } from '../../api/supervisor/tasks'
import { HeaderBrand } from '../../components/ui/HeaderBrand'
import { Alert } from '../../components/ui/Alert'
import { CalendarView, type CalEvent } from '../../components/calendar/CalendarView'
import { parseDate } from '../../lib/format'
import type { SupTeamDetail } from '../../types/supervisor'

/**
 * No dedicated backend endpoint needed: deadlines come from each team's detail
 * (with per-team submission state) and tasks from /teams/{id}/tasks.
 */
async function loadEvents(): Promise<CalEvent[]> {
  const { teams } = await supTeamsApi.index()
  const relevant = teams.filter(t => t.status === 'active' || t.status === 'forming')

  const [details, taskLists] = await Promise.all([
    Promise.all(relevant.map(t => supTeamsApi.show(t.id).then(r => r.team).catch(() => null))),
    Promise.all(relevant.filter(t => t.status === 'active').map(t =>
      supTasksApi.index(t.id).then(r => ({ team: t, tasks: r.tasks })).catch(() => null))),
  ])

  // merge the same deadline across teams
  const dl = new Map<number, { title: string; due: string; total: number; submitted: number }>()
  for (const team of details.filter(Boolean) as SupTeamDetail[]) {
    if (team.status !== 'active') continue
    for (const d of team.deadlines) {
      const cur = dl.get(d.id) ?? { title: d.title, due: d.due_at, total: 0, submitted: 0 }
      cur.total++
      if (d.submitted) cur.submitted++
      dl.set(d.id, cur)
    }
  }

  const now = new Date()
  const out: CalEvent[] = [...dl.entries()].map(([id, d]) => {
    const date = parseDate(d.due)
    const all = d.total > 0 && d.submitted === d.total
    return {
      id: `d-${id}`, kind: 'deadline', date, title: d.title,
      status: all ? 'done' : date < now ? 'overdue' : 'upcoming',
      subtitle: `سلّمت ${d.submitted} من ${d.total} فرق`,
      url: '/supervisor/submissions',
    }
  })

  for (const entry of taskLists) {
    if (!entry) continue
    for (const t of entry.tasks) {
      if (!t.due_date) continue
      out.push({
        id: `t-${t.id}`, kind: 'task', date: parseDate(t.due_date), allDay: true,
        status: t.status === 'done' ? 'done' : t.is_overdue ? 'overdue' : 'upcoming',
        title: t.title,
        subtitle: `${entry.team.name} · ${t.assignee?.name ?? 'بلا مسؤول'}`,
        url: `/supervisor/teams/${entry.team.id}/tasks`,
      })
    }
  }
  return out
}

export function SupervisorCalendarPage() {
  const [events, setEvents]   = useState<CalEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState('')

  useEffect(() => {
    let alive = true
    loadEvents()
      .then(ev => { if (alive) setEvents(ev) })
      .catch(() => { if (alive) setError('تعذّر تحميل المواعيد، حاول مجدداً.') })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [])

  return (
    <div className="sl-wrap">
      <header className="sl-topbar">
        <div className="sl-topbar-breadcrumb">
          <Link to="/supervisor/dashboard">نظرة عامة</Link>
          <span className="sl-topbar-sep">/</span>
          <span className="sl-topbar-current">التقويم والمواعيد</span>
        </div>
        <HeaderBrand />
      </header>

      <div className="sl-body">
        <div className="sl-body-inner" style={{ maxWidth: 1240 }}>
          <div className="sl-page-head">
            <h1 className="sl-page-title">التقويم والمواعيد</h1>
            <p className="sl-page-sub">مواعيد التسليم وحالة تسليم فرقك، ومهام الفرق النشطة.</p>
          </div>

          {error && <Alert variant="error">{error}</Alert>}
          <CalendarView events={events} loading={loading} />
        </div>
      </div>
    </div>
  )
}
