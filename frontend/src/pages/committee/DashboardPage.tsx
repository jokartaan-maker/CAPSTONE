import { committeeApi } from '../../api/committee'
import { useCommitteeAuth } from '../../context/StaffAuthContext'
import { useLoad } from '../../hooks/useLoad'
import { StaffPage } from '../../components/layout/StaffPage'
import { EmptyState } from '../../components/ui/EmptyState'
import {
  DashSkeleton, MeterRow, NextUp, NextUpTeams, Panel, Quiet, StageRail, Tag, WorkQueue, teamStages, todayLine, type QueueItem,
} from '../../components/dash/Dash'
import { AR, countAr, formatDayMonth } from '../../lib/format'
import type { CmEvalTeam } from '../../types/committee'

const LIST_MAX = 5
const complete = (t: CmEvalTeam) => t.members > 0 && t.students_fully_evaluated === t.members

export function CommitteeDashboardPage() {
  const { user } = useCommitteeAuth()
  const { data, loading, error, reload } = useLoad(async () => {
    const [ideas, evaluations, deadlines] = await Promise.all([
      committeeApi.ideas({ status: 'pending' }), committeeApi.evaluations(), committeeApi.deadlines(),
    ])
    return { ideas, evaluations, deadlines }
  }, [])

  return (
    <StaffPage crumbs={[{ label: 'نظرة عامة' }]} title={`أهلاً، ${user?.name ?? ''}`} sub={todayLine(user?.role_label)}>
      {data ? <Board {...data} isChair={!!user?.is_chair} /> : loading ? <DashSkeleton />
        : <EmptyState card art="error" title="تعذّر تحميل البيانات" text={error} action={{ label: 'إعادة المحاولة', onClick: reload }} />}
    </StaffPage>
  )
}

function Board({ ideas, evaluations, deadlines, isChair }: {
  ideas:       Awaited<ReturnType<typeof committeeApi.ideas>>
  evaluations: Awaited<ReturnType<typeof committeeApi.evaluations>>
  deadlines:   Awaited<ReturnType<typeof committeeApi.deadlines>>
  isChair:     boolean
}) {
  const toVote     = ideas.ideas.filter(i => !i.my_vote)
  const toEvaluate = evaluations.teams.filter(t => !t.is_finalized && t.evaluated_by_me < t.members)
  const toFinalize = isChair ? evaluations.teams.filter(t => !t.is_finalized && complete(t) && !t.external_members) : []
  const next       = deadlines.deadlines.find(d => !d.is_past)
  const left       = deadlines.summary.remaining

  const items: QueueItem[] = [
    ...toFinalize.map((t): QueueItem => ({
      id: `final-${t.id}`, kind: 'finalize', icon: 'checkCircle', tone: 'warn', title: `علامات ${t.name} جاهزة للاعتماد`,
      meta: `اكتمل تقييم ${countAr(t.members, AR.student)}`, to: `/committee/evaluations/${t.id}`, action: 'اعتماد',
    })),
    ...toVote.map((i): QueueItem => {
      const last = Math.max(i.votes.approve, i.votes.reject) === i.votes.required - 1
      return {
        id: `idea-${i.id}`, kind: 'vote', icon: 'bulb', tone: last ? 'warn' : 'info', title: i.title,
        meta: `${i.proposed_by ?? 'بنك الأفكار'} · ${i.field} · ${formatDayMonth(i.created_at)}`,
        tag: last ? 'صوتك قد يحسمها' : undefined, to: `/committee/ideas/${i.id}`, action: 'تصويت',
      }
    }),
    ...toEvaluate.map((t): QueueItem => ({
      id: `eval-${t.id}`, kind: 'evaluate', icon: 'grade', tone: 'info', title: `عرض ${t.name}`,
      meta: t.evaluated_by_me ? `قيّمتَ ${t.evaluated_by_me} من ${t.members} طلاب` : `لم تقيّم أحداً بعد من ${countAr(t.members, AR.student)}`,
      to: `/committee/evaluations/${t.id}`, action: 'تقييم',
    })),
  ]
  if (left > 0) items.push({
    id: 'scores', kind: 'setup', icon: 'calendar', tone: 'warn', title: `بقي ${left} علامة غير موزّعة على المراحل`,
    meta: `وُزّع ${deadlines.summary.total_max_score} من ${deadlines.summary.max_total}`, to: '/committee/deadlines', action: 'توزيع',
  })

  return (
    <div className="dx">
      <div className="dx-cols next-first">
        <WorkQueue items={items} empty="صوّتَّ على كل الأفكار وقيّمتَ كل الفرق." kinds={[
          { key: 'finalize', label: 'جاهزة للاعتماد', count: toFinalize.length, to: '/committee/evaluations' },
          { key: 'vote',     label: 'أفكار للتصويت',  count: toVote.length,     to: '/committee/ideas?status=awaiting' },
          { key: 'evaluate', label: 'عروض للتقييم',   count: toEvaluate.length, to: '/committee/evaluations' },
          { key: 'setup',    label: 'المراحل',        count: left > 0 ? 1 : 0,  to: '/committee/deadlines' },
        ]} />
        <NextUp title={next?.title} due={next?.due_at} empty="لا توجد مراحل تسليم قادمة." action={{ to: '/committee/deadlines', label: 'إدارة المراحل' }}>
          {next?.stats && <NextUpTeams done={next.stats.teams_submitted} total={next.stats.teams_total} />}
        </NextUp>
      </div>

      <Panel title="مراحل التسليم" sub={`وُزّع ${deadlines.summary.total_max_score} من ${deadlines.summary.max_total} علامة`} link={{ to: '/committee/deadlines', label: 'كل المراحل' }}>
        {deadlines.deadlines.length === 0
          ? <Quiet icon="calendar" title="لا توجد مراحل بعد">أضف مراحل الفصل حتى تبدأ الفرق بالتسليم.</Quiet>
          : <StageRail stages={teamStages(deadlines.deadlines.map(d => ({
              ...d, submitted: d.stats?.teams_submitted ?? 0, total: d.stats?.teams_total ?? 0, pending: d.stats?.pending ?? 0,
            })), '/committee/deadlines')} />}
      </Panel>

      <div className="dx-cols even">
        <Panel title="أفكار قيد المراجعة" sub={`تُحسم الفكرة عند ${countAr(ideas.summary.votes_required, ['صوت واحد', 'صوتين متطابقين', 'أصوات متطابقة', 'صوتاً متطابقاً'])}`} link={{ to: '/committee/ideas', label: 'كل الأفكار' }}>
          {ideas.ideas.length === 0 ? <Quiet title="لا توجد أفكار قيد المراجعة" /> : (
            <ul className="dx-meters">
              {ideas.ideas.slice(0, LIST_MAX).map(i => (
                <MeterRow key={i.id} title={i.title} to={`/committee/ideas/${i.id}`}
                  value={`${Math.max(i.votes.approve, i.votes.reject)} من ${i.votes.required}`}
                  percent={(Math.max(i.votes.approve, i.votes.reject) / i.votes.required) * 100}
                  meta={`موافق ${i.votes.approve}، رافض ${i.votes.reject}`}
                  end={i.my_vote ? <Tag tone={i.my_vote === 'approve' ? 'good' : 'bad'}>{i.my_vote === 'approve' ? 'صوتك: موافق' : 'صوتك: رافض'}</Tag> : <Tag tone="muted">لم تصوّت</Tag>} />
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="تقييم الفرق" sub={evaluations.summary.finalized ? `اعتُمدت علامات ${evaluations.summary.finalized} من ${evaluations.summary.teams}` : 'لم تُعتمد علامات أي فريق بعد'} link={{ to: '/committee/evaluations', label: 'كل الفرق' }}>
          {evaluations.teams.length === 0 ? <Quiet icon="users" title="لا توجد فرق للتقييم">تظهر هنا الفرق التي اعتمدها مشرفوها.</Quiet> : (
            <ul className="dx-meters">
              {evaluations.teams.slice(0, LIST_MAX).map(t => (
                <MeterRow key={t.id} title={t.name} to={`/committee/evaluations/${t.id}`}
                  value={`${t.students_fully_evaluated} من ${t.members}`} percent={t.members ? (t.students_fully_evaluated / t.members) * 100 : 0}
                  meta={t.external_members ? `${t.external_members} غير مسجّل بالمنصة` : `المشرف: ${t.supervisor ?? '—'}`}
                  end={t.is_finalized ? <Tag tone="good">معتمدة</Tag> : complete(t) ? <Tag tone="info">اكتمل التقييم</Tag> : <Tag tone="warn">قيد التقييم</Tag>} />
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  )
}
