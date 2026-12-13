import { Link } from 'react-router-dom'
import { adminApi } from '../../api/admin'
import { useAdminAuth } from '../../context/StaffAuthContext'
import { useLoad } from '../../hooks/useLoad'
import { formatDate, parseDate } from '../../lib/format'
import { StaffPage, LoadState, StatCards, InfoList } from '../../components/layout/StaffPage'
import { EmptyState } from '../../components/ui/EmptyState'

const LIST_MAX = 6

export function AdminDashboardPage() {
  const { user } = useAdminAuth()
  const state = useLoad(async () => {
    const [supervisors, students, members, terms] = await Promise.all([
      adminApi.supervisors({ registration_status: 'pending' }),
      adminApi.students(),
      adminApi.members(),
      adminApi.terms(),
    ])
    return { supervisors, students: students.summary, members: members.summary, term: terms.terms.find(t => t.is_current) ?? null }
  }, [])

  return (
    <StaffPage crumbs={[{ label: 'نظرة عامة' }]} title={`أهلاً، ${user?.name ?? ''}`} sub="إدارة الحسابات والفصول الدراسية">
      <LoadState {...state} onRetry={state.reload}>
        {({ supervisors, students, members, term }) => (
          <>
            <StatCards items={[
              { label: 'طلبات تسجيل معلّقة', value: supervisors.summary.pending,  sub: 'مشرفون ينتظرون القبول', tone: 'amber', to: '/admin/supervisors?status=pending' },
              { label: 'مشرفون مقبولون',     value: supervisors.summary.approved, sub: `${supervisors.summary.inactive} حساب معطّل`, tone: 'blue', to: '/admin/supervisors?status=approved' },
              { label: 'طلاب',               value: students.total,               sub: `${students.without_team} بدون فريق`, tone: 'purple', to: '/admin/students' },
              { label: 'أعضاء اللجنة',       value: members.active,               sub: members.chair ? `الرئيس: ${members.chair}` : 'لا يوجد رئيس', tone: 'teal', to: '/admin/committee' },
            ]} />

            <div className="st-grid-2">
              <section className="sl-card">
                <div className="sl-card-header">
                  <div className="sl-card-title">طلبات تسجيل المشرفين</div>
                  <Link to="/admin/supervisors?status=pending" className="sl-card-link">عرض الكل</Link>
                </div>
                <div className="sup-list">
                  {supervisors.supervisors.length === 0
                    ? <EmptyState compact art="done" title="لا توجد طلبات معلّقة" text="تظهر هنا طلبات المشرفين الجدد." />
                    : supervisors.supervisors.slice(0, LIST_MAX).map(s => (
                      <div key={s.id} className="sup-list-row">
                        <div className="sup-list-info">
                          <div className="sup-list-title">{s.name}</div>
                          <div className="sup-list-sub">{s.academic_title_label} · {s.department} · {formatDate(s.registered_at)}</div>
                        </div>
                        <Link to={`/admin/supervisors?status=pending&id=${s.id}`} className="st-btn">مراجعة</Link>
                      </div>
                    ))}
                </div>
              </section>

              <section className="sl-card">
                <div className="sl-card-header">
                  <div className="sl-card-title">الفصل الحالي</div>
                  <Link to="/admin/terms" className="sl-card-link">إدارة الفصول</Link>
                </div>
                <div className="sl-card-body">
                  {term ? (
                    <InfoList rows={[
                      { label: 'الفصل',    value: term.name },
                      { label: 'البداية',  value: formatDate(parseDate(term.start_date)) },
                      { label: 'النهاية',  value: formatDate(parseDate(term.end_date)) },
                      { label: 'الأفكار',  value: term.counts.ideas },
                      { label: 'الفرق',    value: term.counts.teams },
                      { label: 'مراحل التسليم', value: term.counts.deadlines },
                    ]} />
                  ) : (
                    <EmptyState compact art="calendar" title="لا يوجد فصل حالي" text="فعّل فصلاً حتى يبدأ الطلاب العمل."
                      action={{ label: 'إدارة الفصول', to: '/admin/terms' }} />
                  )}
                </div>
              </section>
            </div>
          </>
        )}
      </LoadState>
    </StaffPage>
  )
}
