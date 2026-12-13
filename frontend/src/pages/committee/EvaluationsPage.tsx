import { Link } from 'react-router-dom'
import { committeeApi } from '../../api/committee'
import { useLoad } from '../../hooks/useLoad'
import { StaffPage, LoadState, StatCards, Badge } from '../../components/layout/StaffPage'
import { EmptyState } from '../../components/ui/EmptyState'

export function CommitteeEvaluationsPage() {
  const state = useLoad(() => committeeApi.evaluations(), [])
  const r = state.data?.rules

  return (
    <StaffPage crumbs={[{ label: 'نظرة عامة', to: '/committee/dashboard' }, { label: 'تقييم العروض' }]}
      title="تقييم العروض النهائية"
      sub={r ? `العلامة النهائية: ${r.supervisor_weight}% للمشرف و${r.committee_weight}% للجنة، والنجاح من ${r.pass_mark}. يلزم ${r.min_evaluators} مقيّمين لكل طالب.` : 'قيّم عرض كل طالب في الفرق المعتمدة.'}>
      <LoadState {...state} onRetry={state.reload}>
        {({ teams, summary: s }) => (
          <>
            <StatCards items={[
              { label: 'فرق معتمدة',       value: s.teams,     sub: 'في الفصل الحالي',    tone: 'blue' },
              { label: 'اعتُمدت علاماتها', value: s.finalized, sub: 'يراها الطلاب الآن',  tone: 'teal' },
              { label: 'متبقية',           value: s.remaining, sub: 'بانتظار الاعتماد',   tone: 'amber' },
            ]} />
            {teams.length === 0 ? (
              <EmptyState card art="team" title="لا توجد فرق جاهزة للتقييم" text="تظهر هنا الفرق بعد أن يعتمدها مشرفوها." />
            ) : (
              <div className="sl-card">
                <div className="st-table-wrap">
                  <table className="st-table">
                    <thead><tr><th>الفريق</th><th>علامة المشرف</th><th>تقييمي</th><th>اكتمل تقييمهم</th><th>الحالة</th><th /></tr></thead>
                    <tbody>
                      {teams.map(t => (
                        <tr key={t.id}>
                          <td><div className="st-cell-main">{t.name}</div><div className="st-cell-sub">{t.supervisor ?? '—'}{t.external_members > 0 && ` · ${t.external_members} غير مسجّل`}</div></td>
                          <td>{t.supervisor_score} من 100</td>
                          <td>{t.evaluated_by_me} من {t.members}</td>
                          <td>{t.students_fully_evaluated} من {t.members}</td>
                          <td>
                            {t.is_finalized ? <Badge tone="success">معتمدة</Badge>
                              : t.students_fully_evaluated === t.members && t.members > 0 ? <Badge tone="info">اكتمل التقييم</Badge>
                              : <Badge tone="warning">قيد التقييم</Badge>}
                          </td>
                          <td>
                            <div className="st-row-actions">
                              <Link to={`/committee/evaluations/${t.id}`} className="st-btn">{t.is_finalized ? 'عرض' : 'تقييم'}</Link>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </LoadState>
    </StaffPage>
  )
}
