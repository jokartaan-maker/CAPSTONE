import { Link } from 'react-router-dom'
import { committeeApi } from '../../api/committee'
import { useCommitteeAuth } from '../../context/StaffAuthContext'
import { useLoad } from '../../hooks/useLoad'
import { daysLeftLabel, formatDateTime, formatDate } from '../../lib/format'
import { StaffPage, LoadState, StatCards } from '../../components/layout/StaffPage'
import { EmptyState } from '../../components/ui/EmptyState'

const LIST_MAX = 5

export function CommitteeDashboardPage() {
  const { user } = useCommitteeAuth()
  const state = useLoad(async () => {
    const [ideas, evaluations, deadlines] = await Promise.all([
      committeeApi.ideas({ status: 'pending', my_vote: 'not_voted' }),
      committeeApi.evaluations(),
      committeeApi.deadlines(),
    ])
    return { ideas, evaluations, deadlines }
  }, [])

  return (
    <StaffPage crumbs={[{ label: 'نظرة عامة' }]} title={`أهلاً، ${user?.name ?? ''}`}
      sub={user ? `${user.role_label} · ${user.department}` : undefined}>
      <LoadState {...state} onRetry={state.reload}>
        {({ ideas, evaluations, deadlines }) => {
          const toEvaluate = evaluations.teams.filter(t => !t.is_finalized && t.evaluated_by_me < t.members)
          const next = deadlines.deadlines.find(d => !d.is_past)
          const left = deadlines.summary.remaining
          return (
            <>
              <StatCards items={[
                { label: 'تنتظر صوتك',       value: ideas.summary.awaiting_my_vote, sub: `${ideas.summary.pending} فكرة قيد المراجعة`, tone: 'amber', to: '/committee/ideas?status=awaiting' },
                { label: 'فرق تنتظر تقييمك', value: toEvaluate.length,              sub: `من ${evaluations.summary.teams} فرق معتمدة`, tone: 'purple', to: '/committee/evaluations' },
                { label: 'علامات معتمدة',     value: evaluations.summary.finalized,  sub: `${evaluations.summary.remaining} فريق بانتظار الاعتماد`, tone: 'teal', to: '/committee/evaluations' },
                { label: 'مراحل التسليم',     value: deadlines.deadlines.length,     sub: left > 0 ? `${left} علامة غير موزّعة` : 'كل العلامات موزّعة', tone: 'blue', to: '/committee/deadlines' },
              ]} />

              <div className="st-grid-2">
                <div className="st-stack">
                  <section className="sl-card">
                    <div className="sl-card-header">
                      <div className="sl-card-title">أفكار تنتظر صوتك</div>
                      <Link to="/committee/ideas?status=awaiting" className="sl-card-link">عرض الكل</Link>
                    </div>
                    <div className="sup-list">
                      {ideas.ideas.length === 0
                        ? <EmptyState compact art="done" title="صوّتَّ على كل الأفكار" text="ستظهر هنا الأفكار الجديدة عند اقتراحها." />
                        : ideas.ideas.slice(0, LIST_MAX).map(i => (
                          <div key={i.id} className="sup-list-row">
                            <div className="sup-list-info">
                              <div className="sup-list-title">{i.title}</div>
                              <div className="sup-list-sub">{i.proposed_by ?? 'بنك الأفكار'} · {i.field} · {formatDate(i.created_at)}</div>
                            </div>
                            <Link to={`/committee/ideas/${i.id}`} className="st-btn">مراجعة</Link>
                          </div>
                        ))}
                    </div>
                  </section>

                  <section className="sl-card">
                    <div className="sl-card-header">
                      <div className="sl-card-title">عروض تنتظر تقييمك</div>
                      <Link to="/committee/evaluations" className="sl-card-link">عرض الكل</Link>
                    </div>
                    <div className="sup-list">
                      {toEvaluate.length === 0
                        ? <EmptyState compact art="done" title="لا توجد فرق تنتظر تقييمك" text="تظهر هنا الفرق التي اعتمدها مشرفوها." />
                        : toEvaluate.slice(0, LIST_MAX).map(t => (
                          <div key={t.id} className="sup-list-row">
                            <div className="sup-list-info">
                              <div className="sup-list-title">{t.name}</div>
                              <div className="sup-list-sub">قيّمتَ {t.evaluated_by_me} من {t.members} طلاب · المشرف: {t.supervisor ?? '—'}</div>
                            </div>
                            <Link to={`/committee/evaluations/${t.id}`} className="st-btn">تقييم</Link>
                          </div>
                        ))}
                    </div>
                  </section>
                </div>

                <section className="sl-card">
                  <div className="sl-card-header"><div className="sl-card-title">الموعد القادم</div></div>
                  <div className="sl-card-body">
                    {next ? (
                      <div className="sup-deadline-box">
                        <div className="sup-deadline-days" style={{ fontSize: 'var(--fs-2xl)' }}>{daysLeftLabel(next.days_left)}</div>
                        <div className="sup-deadline-title">{next.title}</div>
                        <div className="sup-deadline-progress">{formatDateTime(next.due_at)}</div>
                        {next.stats && <div className="sup-deadline-progress">سلّم {next.stats.teams_submitted} من {next.stats.teams_total} فرق</div>}
                      </div>
                    ) : (
                      <EmptyState compact art="calendar" title="لا مواعيد قادمة"
                        action={{ label: 'إدارة المراحل', to: '/committee/deadlines' }} />
                    )}
                  </div>
                </section>
              </div>
            </>
          )
        }}
      </LoadState>
    </StaffPage>
  )
}
