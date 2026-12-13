import './DashboardPage.css'
import { supDashboardApi } from '../../api/supervisor/dashboard'
import { useSupervisorAuth } from '../../context/SupervisorAuthContext'
import { useLoad } from '../../hooks/useLoad'
import { StaffPage } from '../../components/layout/StaffPage'
import { EmptyState } from '../../components/ui/EmptyState'
import { DashSkeleton, NextUp, NextUpTeams, WorkQueue, todayLine, type QueueItem } from '../../components/dash/Dash'
import { AR, countAr, formatDayMonth, timeAgo } from '../../lib/format'
import type { SupervisorDashboardResponse } from '../../types/supervisor'
import { DashboardOverview } from './DashboardCharts'

function queueOf(d: SupervisorDashboardResponse): QueueItem[] {
  return [
    ...d.teams_need_attention.items.map((t): QueueItem => ({
      id: `attention-${t.id}`, kind: 'attention', icon: 'alert', tone: 'bad', title: `${t.name} متأخر`,
      meta: t.reasons.join('، '), to: `/supervisor/teams/${t.id}`, action: 'متابعة',
    })),
    ...d.pending_submissions.items.map((s): QueueItem => ({
      id: `sub-${s.id}`, kind: 'submission', icon: 'file', tone: 'warn', title: `${s.deadline}، ${s.team.name}`,
      meta: `الإصدار ${s.version}${s.is_late ? '، سُلّم بعد الموعد' : ''}`,
      tag: s.waiting_days > 0 ? `ينتظر منذ ${countAr(s.waiting_days, AR.day)}` : 'وصل اليوم',
      to: '/supervisor/submissions?status=pending', action: 'تقييم',
    })),
    ...d.notes_awaiting_reply.items.map((n): QueueItem => ({
      id: `note-${n.id}`, kind: 'note', icon: 'message', tone: n.priority === 'urgent' ? 'bad' : 'info', title: n.title,
      meta: `ردّ ${n.team.name} ${timeAgo(n.last_reply_at)}`, tag: n.priority_label, to: `/supervisor/notes/${n.id}`, action: 'رد',
    })),
    ...d.teams_to_review.items.map((t): QueueItem => ({
      id: `review-${t.id}`, kind: 'review', icon: 'users', tone: t.can_approve ? 'warn' : 'muted', title: `${t.name} ينتظر قرارك`,
      meta: `${t.members} من ${t.capacity} أعضاء، أُنشئ ${formatDayMonth(t.created_at)}`,
      tag: t.can_approve ? 'جاهز للاعتماد' : 'العدد غير كافٍ', to: `/supervisor/teams/${t.id}`, action: 'مراجعة',
    })),
  ]
}

export function SupervisorDashboardPage() {
  const { supervisor } = useSupervisorAuth()
  const { data: d, loading, error, reload } = useLoad(() => supDashboardApi.show(), [])
  const next = d?.next_deadline

  return (
    <StaffPage crumbs={[{ label: 'نظرة عامة' }]} title={d?.supervisor.greeting ?? `مرحباً، ${supervisor?.name ?? ''}`} sub={todayLine(d?.academic_term)}>
      {d ? (
        <div className="dx">
          <div className="dx-cols next-first">
            <WorkQueue items={queueOf(d)} empty="لا تسليمات ولا ردود ولا فرق تنتظر قرارك." kinds={[
              { key: 'submission', label: 'تسليمات للتقييم', count: d.pending_submissions.count,  to: '/supervisor/submissions?status=pending' },
              { key: 'note',       label: 'ردود الطلاب',      count: d.notes_awaiting_reply.count, to: '/supervisor/notes' },
              { key: 'review',     label: 'فرق للمراجعة',     count: d.teams_to_review.count,      to: '/supervisor/teams?status=forming' },
              { key: 'attention',  label: 'فرق متأخرة',       count: d.teams_need_attention.count, to: '/supervisor/teams' },
            ]} />
            <NextUp title={next?.title} due={next?.due_at} empty="لا توجد مواعيد تسليم قادمة." action={{ to: '/supervisor/calendar', label: 'التقويم' }}>
              {next && <NextUpTeams done={next.teams_submitted} total={next.teams_total} />}
            </NextUp>
          </div>
          <DashboardOverview workload={d.workload} />
        </div>
      ) : loading ? <DashSkeleton />
        : <EmptyState card art="error" title="تعذّر تحميل البيانات" text={error} action={{ label: 'إعادة المحاولة', onClick: reload }} />}
    </StaffPage>
  )
}
