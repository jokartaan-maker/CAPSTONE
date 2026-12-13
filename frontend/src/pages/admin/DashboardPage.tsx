import { adminApi } from '../../api/admin'
import { useAdminAuth } from '../../context/StaffAuthContext'
import { useLoad } from '../../hooks/useLoad'
import { StaffPage } from '../../components/layout/StaffPage'
import { EmptyState } from '../../components/ui/EmptyState'
import {
  DashSkeleton, PanelSkeleton, Figures, MeterRow, NextUp, Panel, Quiet, StageRail, Tag, WorkQueue, teamStages, todayLine, type QueueItem,
} from '../../components/dash/Dash'
import { AR, countAr, formatDayMonth, parseDate } from '../../lib/format'

const LIST_MAX = 5

async function load() {
  const [supervisors, students, members, terms] = await Promise.all([
    adminApi.supervisors({ registration_status: 'pending' }), adminApi.students(), adminApi.members(), adminApi.terms(),
  ])
  const term = terms.terms.find(t => t.is_current) ?? null
  return { supervisors, students: students.summary, members: members.summary, term }
}

export function AdminDashboardPage() {
  const { user } = useAdminAuth()
  const { data, loading, error, reload } = useLoad(load, [])
  return (
    <StaffPage crumbs={[{ label: 'نظرة عامة' }]} title={`أهلاً، ${user?.name ?? ''}`} sub={todayLine(data?.term?.name)}>
      {data ? <Board {...data} /> : loading ? <DashSkeleton />
        : <EmptyState card art="error" title="تعذّر تحميل البيانات" text={error} action={{ label: 'إعادة المحاولة', onClick: reload }} />}
    </StaffPage>
  )
}

/** نسبة ما مضى من الفصل */
function termProgress(start: string, end: string): number {
  const [a, b] = [parseDate(start).getTime(), parseDate(end).getTime()]
  return b > a ? Math.min(Math.max(((Date.now() - a) / (b - a)) * 100, 0), 100) : 0
}

function Board({ supervisors, students, members, term }: Awaited<ReturnType<typeof load>>) {
  // الإحصائيات تُحمَّل بعد ظهور اللوحة، وفشلها لا يعطّلها
  const { data: stats, loading: statsLoading } = useLoad(async () => term ? adminApi.dashboardStatistics(term.id) : null, [term?.id])
  const pending = supervisors.summary.pending
  const setup: QueueItem[] = []
  if (!term) setup.push({
    id: 'term', kind: 'setup', icon: 'calendar', tone: 'bad', title: 'لا يوجد فصل حالي',
    meta: 'لا يستطيع الطلاب العمل قبل تفعيل فصل', to: '/admin/terms', action: 'تفعيل',
  })
  if (!members.chair) setup.push({
    id: 'chair', kind: 'setup', icon: 'shield', tone: 'bad', title: 'اللجنة بلا رئيس',
    meta: 'لا أحد يستطيع اعتماد العلامات النهائية', to: '/admin/committee', action: 'تعيين',
  })
  if (term && term.counts.deadlines === 0) setup.push({
    id: 'stages', kind: 'setup', icon: 'clock', tone: 'warn', title: 'لم تُضف مراحل تسليم لهذا الفصل',
    meta: 'تضيفها اللجنة من بوابتها', to: '/admin/committee', action: 'اللجنة',
  })
  if (students.without_team > 0) setup.push({
    id: 'alone', kind: 'setup', icon: 'users', tone: 'muted', title: `${countAr(students.without_team, AR.student)} بلا فريق`,
    meta: `من أصل ${students.total} في المنصة`, to: '/admin/students', action: 'عرض',
  })
  const items: QueueItem[] = [
    ...supervisors.supervisors.map((s): QueueItem => ({
      id: `sup-${s.id}`, kind: 'request', icon: 'user', tone: 'warn', title: `${s.name} يطلب حساب مشرف`,
      meta: `${s.academic_title_label} · ${s.department}`, tag: formatDayMonth(s.registered_at),
      to: `/admin/supervisors?status=pending&id=${s.id}`, action: 'مراجعة',
    })),
    ...setup,
  ]

  return (
    <div className="dx">
      <div className="dx-cols next-first">
        <WorkQueue items={items} empty="لا طلبات تسجيل ولا إعدادات ناقصة." kinds={[
          { key: 'request', label: 'طلبات التسجيل',  count: pending,      to: '/admin/supervisors?status=pending' },
          { key: 'setup',   label: 'تحتاج انتباهك', count: setup.length, to: '/admin/terms' },
        ]} />
        <NextUp label="نهاية الفصل الحالي" title={term?.name} due={term?.end_date} empty="لا يوجد فصل حالي." action={{ to: '/admin/terms', label: 'إدارة الفصول' }}>
          {term && (
            <div className="dx-next-teams">
              <div className="dx-next-bar" aria-hidden="true"><span style={{ width: `${termProgress(term.start_date, term.end_date)}%` }} /></div>
              <span>مضى {Math.round(termProgress(term.start_date, term.end_date))}% من الفصل، بدأ {formatDayMonth(term.start_date)}</span>
            </div>
          )}
        </NextUp>
      </div>

      <Figures items={[
        { label: 'الطلاب',       value: students.total,               sub: `${students.with_team} ضمن فريق`, to: '/admin/students' },
        { label: 'المشرفون',     value: supervisors.summary.approved, sub: supervisors.summary.inactive ? `${supervisors.summary.inactive} حساب معطّل` : 'كل الحسابات مفعّلة', to: '/admin/supervisors?status=approved' },
        { label: 'أعضاء اللجنة', value: members.active,               sub: members.chair ? `الرئيس ${members.chair}` : 'بلا رئيس', to: '/admin/committee' },
        { label: 'الفرق',        value: term?.counts.teams ?? 0,      sub: stats ? `${stats.teams.active} معتمدة` : 'في الفصل الحالي', to: '/admin/statistics' },
        { label: 'الأفكار',      value: term?.counts.ideas ?? 0,      sub: stats ? `${stats.ideas.pending} قيد المراجعة` : 'في الفصل الحالي', to: '/admin/statistics' },
      ]} />

      {!stats && term && statsLoading && <PanelSkeleton />}
      {stats && (
        <Panel title="مراحل التسليم" sub="كم فريقاً سلّم في كل مرحلة" link={{ to: '/admin/statistics', label: 'الإحصائيات' }}>
          {stats.submissions.deadlines.length === 0
            ? <Quiet icon="calendar" title="لا توجد مراحل بعد">تضيفها اللجنة من بوابتها.</Quiet>
            : <StageRail stages={teamStages(stats.submissions.deadlines.map(d => ({ ...d, total: stats.submissions.teams_total })), '/admin/statistics')} />}
        </Panel>
      )}

      {stats && (
        <div className="dx-cols even">
          <Panel title="رحلة الطلاب هذا الفصل" sub="من التسجيل حتى العلامة النهائية">
            <ul className="dx-meters">
              {[
                { title: 'مسجّلون في المنصة',    n: stats.people.students.total },
                { title: 'ضمن فريق',              n: stats.people.students.with_team },
                { title: 'صدرت علاماتهم النهائية', n: stats.results.students_graded },
                { title: 'ناجحون',                n: stats.results.passed },
              ].map(r => (
                <MeterRow key={r.title} title={r.title} value={`${r.n} من ${stats.people.students.total}`}
                  percent={stats.people.students.total ? (r.n / stats.people.students.total) * 100 : 0} />
              ))}
            </ul>
          </Panel>
          <Panel title="حمل المشرفين" sub={`${countAr(stats.load.total_teams, AR.team)} من أصل ${stats.load.total_capacity}`} link={{ to: '/admin/supervisors?status=approved', label: 'المشرفون' }}>
            {stats.load.supervisors.length === 0 ? <Quiet icon="users" title="لا يوجد مشرفون مقبولون بعد" /> : (
              <ul className="dx-meters">
                {[...stats.load.supervisors].sort((a, b) => b.percent - a.percent).slice(0, LIST_MAX).map(p => (
                  <MeterRow key={p.id} title={p.name} value={`${p.teams} من ${p.max_teams}`} percent={p.percent} to={`/admin/supervisors?status=approved&id=${p.id}`}
                    end={!p.is_active ? <Tag tone="muted">حساب معطّل</Tag> : p.is_full ? <Tag tone="warn">اكتمل عدده</Tag> : undefined} />
                ))}
              </ul>
            )}
          </Panel>
        </div>
      )}
    </div>
  )
}
