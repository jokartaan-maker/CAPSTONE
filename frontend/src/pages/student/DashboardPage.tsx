import './DashboardPage.css'
import { Link } from 'react-router-dom'
import { dashboardApi } from '../../api/dashboard'
import { deadlinesApi } from '../../api/deadlines'
import { teamsApi } from '../../api/teams'
import { useAuth } from '../../context/AuthContext'
import { useLoad } from '../../hooks/useLoad'
import { StaffPage } from '../../components/layout/StaffPage'
import { EmptyState } from '../../components/ui/EmptyState'
import { CountUp } from '../../components/ui/CountUp'
import { Icon } from '../../components/ui/icons'
import {
  DashSkeleton, Figures, NextUp, Panel, Quiet, Split, StageRail, Tag, WorkQueue, todayLine,
  type QueueItem, type Stage, type Tone,
} from '../../components/dash/Dash'
import { AR, countAr, daysUntil, formatDayMonth } from '../../lib/format'
import { initials } from '../../lib/utils'
import type { DashboardNoTeam, DashboardWithTeam, Deadline, MyTeam } from '../../types/api'

const STAGE_STATE: Record<Deadline['status'], Stage['state']> = {
  graded: 'done', submitted: 'wait', late: 'wait', returned: 'bad', missed: 'bad', not_submitted: 'later',
}

function toStages(deadlines: Deadline[], hasTeam: boolean): Stage[] {
  const next = deadlines.find(d => !d.is_past)?.id
  return deadlines.map(d => {
    const sub = d.latest_submission
    const past = new Date(d.due_at) < new Date()
    const state = !hasTeam ? 'later' : d.status === 'not_submitted' && past ? 'bad' : STAGE_STATE[d.status]
    return {
      id: d.id, title: d.title, due_at: d.due_at,
      state: state === 'later' && d.id === next ? 'next' : state,
      note:  !hasTeam ? (past ? 'انتهى موعدها' : d.max_score ? `${d.max_score} علامة` : '')
        : d.status === 'graded' && sub ? `العلامة ${sub.grade} من ${d.max_score}`
        : d.status === 'submitted' || d.status === 'late' ? 'ينتظر التقييم'
        : d.status === 'returned' ? 'معاد للتعديل'
        : d.status === 'not_submitted' ? (past ? 'لم يُسلَّم' : d.id === next ? 'الموعد القادم' : d.max_score ? `${d.max_score} علامة` : '')
        : d.status_label,
      to: hasTeam ? `/student/reports/${d.id}` : undefined,
    }
  })
}

function Stages({ deadlines, hasTeam }: { deadlines: Deadline[]; hasTeam: boolean }) {
  const done = deadlines.filter(d => d.latest_submission && !d.latest_submission.is_returned).length
  return (
    <Panel title="مراحل التسليم" sub={hasTeam && deadlines.length > 0 ? `سلّمتم ${done} من ${deadlines.length}` : undefined}
      link={{ to: '/student/calendar', label: 'التقويم' }}>
      {deadlines.length === 0
        ? <Quiet icon="calendar" title="لم تُحدَّد مراحل التسليم بعد">تظهر هنا عندما تضيفها اللجنة.</Quiet>
        : <StageRail stages={toStages(deadlines, hasTeam)} />}
    </Panel>
  )
}

/* ════════ طالب في فريق ════════ */
const TEAM_TONE: Record<string, Tone> = { active: 'good', closed: 'good', rejected: 'bad' }

function queueOf({ team, my_tasks, notes, alerts, final_grade }: DashboardWithTeam, deadlines: Deadline[]): QueueItem[] {
  const out: QueueItem[] = []
  if (team.status === 'rejected') out.push({
    id: 'rejected', kind: 'team', icon: 'alert', tone: 'bad', title: 'المشرف رفض الفريق',
    meta: team.rejection_reason, to: '/student/my-team', action: 'فريقي',
  })
  for (const d of deadlines) if (d.status === 'returned') out.push({
    id: `returned-${d.id}`, kind: 'submission', icon: 'refresh', tone: 'bad', title: `عدّلوا تسليم «${d.title}» وارفعوه من جديد`,
    meta: d.latest_submission?.return_reason, to: `/student/reports/${d.id}`, action: 'التسليم',
  })
  if (alerts.pending_join_requests) out.push({
    id: 'join', kind: 'team', icon: 'users', tone: 'warn', title: `${countAr(alerts.pending_join_requests, AR.request)} للانضمام إلى فريقك`,
    meta: 'القبول أو الرفض لك كقائد للفريق', to: '/student/join-requests?tab=team', action: 'الرد',
  })
  if (final_grade) out.push({
    id: 'grade', kind: 'team', icon: 'grade', tone: 'info', title: 'صدرت علامتك النهائية',
    meta: 'اعتمدتها اللجنة', to: '/student/final-grade', action: 'عرض',
  })
  for (const n of notes.latest) out.push({
    id: `note-${n.id}`, kind: 'note', icon: 'message', tone: n.priority === 'urgent' ? 'bad' : n.priority === 'important' ? 'warn' : 'muted',
    title: n.title, meta: `ملاحظة من المشرف · ${formatDayMonth(n.created_at)}`, tag: n.priority_label, to: `/student/supervisor-notes/${n.id}`, action: 'قراءة',
  })
  for (const t of my_tasks.items) {
    const days = t.due_date ? daysUntil(t.due_date) : null
    out.push({
      id: `task-${t.id}`, kind: 'task', icon: 'task', tone: t.is_overdue ? 'bad' : days !== null && days <= 3 ? 'warn' : 'muted',
      title: t.title, meta: `مهمة ${t.status_label} · أولوية ${t.priority_label}`,
      tag: days === null ? undefined : days < 0 ? `متأخرة ${countAr(-days, AR.day)}` : days === 0 ? 'اليوم' : `بقي ${countAr(days, AR.day)}`,
      to: '/student/team/tasks', action: 'المهمة',
    })
  }
  return out
}

function TeamPanel({ team }: { team: MyTeam }) {
  const external = team.external_members ?? []
  return (
    <Panel title="الفريق" sub={team.free_seats > 0 ? `بقي ${countAr(team.free_seats, AR.seat)}` : 'مكتمل العدد'} link={{ to: '/student/my-team', label: 'فريقي' }}>
      <ul className="dx-people">
        {team.team_members.map(m => (
          <li key={m.id}>
            <span className="dx-avatar">{initials(m.name)}</span>
            <div><strong>{m.name}{m.is_me && ' (أنت)'}</strong><small>{m.major ?? '—'}</small></div>
            {m.role_key === 'leader' && <Tag tone="info">القائد</Tag>}
          </li>
        ))}
        {external.map(m => (
          <li key={`x-${m.id}`}>
            <span className="dx-avatar ghost">{initials(m.name)}</span>
            <div><strong>{m.name}</strong><small>لم يسجّل بالمنصة بعد</small></div>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

function WithTeam({ data, deadlines, team }: { data: DashboardWithTeam; deadlines: Deadline[]; team: MyTeam | null }) {
  const { team: t, progress, my_tasks, next_deadline: next, notes, alerts } = data
  const items = queueOf(data, deadlines)
  const count = (kind: string) => items.filter(i => i.kind === kind).length
  return (
    <div className="dx">
      <div className="dx-cols next-first">
        <section className="dx-panel dx-project">
          <div className="dx-project-top">
            <Tag tone={TEAM_TONE[t.status] ?? 'warn'}>{t.status_label}</Tag>
            <span>{t.idea.code}</span>
          </div>
          <h2>{t.idea.title}</h2>
          <p className="dx-facts">
            <span><Icon name="users" size={15} />{t.name}، {t.members} من {t.capacity} أعضاء</span>
            {t.supervisor && <span><Icon name="user" size={15} />المشرف {t.supervisor}</span>}
          </p>
          <div className="dx-project-progress">
            <div><span>{progress.total > 0 ? `مهام الفريق: أُنجز ${progress.done} من ${progress.total}` : 'لا توجد مهام بعد'}</span><strong><CountUp value={progress.percent} />%</strong></div>
            <Split label="مهام الفريق" parts={[
              { label: 'منجزة',       value: progress.done,        tone: 'good' },
              { label: 'قيد التنفيذ', value: progress.in_progress, tone: 'main' },
              { label: 'لم تبدأ',     value: progress.todo,        tone: 'none' },
            ]} />
          </div>
        </section>

        <NextUp title={next?.title} due={next?.due_at} empty="لا توجد مواعيد تسليم قادمة."
          action={next ? { to: `/student/reports/${next.id}`, label: next.is_submitted ? 'عرض التسليم' : 'رفع التسليم' } : { to: '/student/reports', label: 'كل التسليمات' }}>
          <div className="dx-next-state">
            <Icon name={next?.is_submitted ? 'checkCircle' : 'upload'} size={17} />
            {next?.is_submitted ? `تم التسليم، الإصدار ${next.latest_version}` : 'لم يرفع الفريق ملفاً بعد'}
          </div>
        </NextUp>
      </div>

      <Stages deadlines={deadlines} hasTeam />

      <div className="dx-cols">
        <WorkQueue items={items} empty="لا مهام ولا ملاحظات تنتظرك." kinds={[
          { key: 'task',       label: 'مهامي',          count: my_tasks.open_count, to: '/student/team/tasks' },
          { key: 'note',       label: 'ملاحظات المشرف', count: notes.open_count,    to: '/student/supervisor-notes' },
          { key: 'submission', label: 'تسليمات معادة',  count: count('submission'), to: '/student/reports' },
          { key: 'team',       label: 'الفريق',         count: count('team') - (alerts.pending_join_requests ? 1 : 0) + (alerts.pending_join_requests ?? 0), to: '/student/my-team' },
        ]} />
        {team && <TeamPanel team={team} />}
      </div>
    </div>
  )
}

/* ════════ طالب بلا فريق ════════ */
function NoTeam({ data, deadlines }: { data: DashboardNoTeam; deadlines: Deadline[] }) {
  const { available_ideas, alerts, invitations, my_ideas } = data
  const next = deadlines.find(d => !d.is_past)
  return (
    <div className="dx">
      <div className="dx-cols">
        <section className="dx-panel dx-project">
          <h2 style={{ marginTop: 0 }}>ابدأ بتشكيل فريقك</h2>
          <p className="dx-facts">اختر فكرة وأنشئ فريقاً عليها، أو انضم إلى فريق موجود.</p>
          <div className="dx-btns">
            <Link to="/student/ideas" className="btn btn-primary">بنك الأفكار</Link>
            <Link to="/student/teams/explore" className="btn btn-secondary">استكشاف الفرق</Link>
          </div>
          <ol className="dx-steps">
            <li><strong>اختر الفكرة</strong>من بنك الأفكار، أو اقترح فكرتك لتراجعها اللجنة.</li>
            <li><strong>شكّل الفريق</strong>ادعُ زملاءك. يحتاج الاعتماد إلى عضوين على الأقل.</li>
            <li><strong>اعتماد المشرف</strong>يراجع المشرف الفريق، وبعدها يبدأ العمل.</li>
          </ol>
        </section>
        <NextUp title={next?.title} due={next?.due_at} label="أول موعد قادم" empty="لا توجد مواعيد تسليم قادمة." action={{ to: '/student/calendar', label: 'التقويم' }}>
          <div className="dx-next-state"><Icon name="info" size={17} />يحتاج التسليم إلى فريق</div>
        </NextUp>
      </div>

      <WorkQueue empty="لا توجد دعوات من فرق تنتظر ردّك." kinds={[{ key: 'invite', label: 'دعوات', count: alerts.pending_invitations, to: '/student/join-requests?tab=received' }]}
        items={invitations.map(i => ({
          id: `inv-${i.id}`, kind: 'invite', icon: 'users' as const, tone: 'warn' as const, title: `دعوة من ${i.team}`,
          meta: i.message ? `«${i.message}»` : i.idea_title, to: '/student/join-requests?tab=received', action: 'الرد',
        }))} />

      <Figures items={[
        { label: 'أفكار متاحة',     value: available_ideas,            sub: 'بلا فريق حتى الآن',   to: '/student/ideas' },
        { label: 'دعوات واردة',     value: alerts.pending_invitations, sub: 'تنتظر ردّك',           to: '/student/join-requests?tab=received' },
        { label: 'طلبات أرسلتها',   value: alerts.my_pending_requests, sub: 'تنتظر رد القادة',      to: '/student/join-requests' },
        { label: 'أفكاري المعتمدة', value: my_ideas.approved,          sub: 'يمكن بناء فريق عليها', to: '/student/my-ideas' },
        { label: 'أفكاري المعلّقة', value: my_ideas.pending,           sub: 'لدى اللجنة',           to: '/student/my-ideas' },
      ]} />

      <Stages deadlines={deadlines} hasTeam={false} />
    </div>
  )
}

export function DashboardPage() {
  const { student } = useAuth()
  const { data, loading, error, reload } = useLoad(async () => {
    // المراحل والأعضاء إضافة: فشلها لا يعطّل اللوحة
    const [dash, deadlines, team] = await Promise.all([
      dashboardApi.show(),
      deadlinesApi.index().then(r => r.deadlines).catch(() => []),
      teamsApi.myTeam().then(r => r.team).catch(() => null),
    ])
    return { dash, deadlines, team }
  }, [])

  return (
    <StaffPage crumbs={[{ label: 'مساحة الطالب' }, { label: 'نظرة عامة' }]}
      title={data?.dash.student.greeting ?? `مرحباً، ${student?.name ?? ''}`} sub={todayLine(data?.dash.academic_term)}>
      {data
        ? data.dash.has_team
          ? <WithTeam data={data.dash} deadlines={data.deadlines} team={data.team} />
          : <NoTeam data={data.dash} deadlines={data.deadlines} />
        : loading ? <DashSkeleton />
        : <EmptyState card art="error" title="تعذّر تحميل البيانات" text={error} action={{ label: 'إعادة المحاولة', onClick: reload }} />}
    </StaffPage>
  )
}
