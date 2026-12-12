import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './DashboardPage.css'
import { supDashboardApi } from '../../api/supervisor/dashboard'
import { HeaderBrand } from '../../components/ui/HeaderBrand'
import { DashboardPageSkeleton } from '../../components/ui/Skeleton'
import type { SupervisorDashboardResponse } from '../../types/supervisor'

import { EmptyState } from '../../components/ui/EmptyState'
import { DashboardCharts } from './DashboardCharts'
export function SupervisorDashboardPage() {
  const [data,    setData]    = useState<SupervisorDashboardResponse | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    void supDashboardApi.show().then(setData).finally(() => setLoading(false))
  }, [])

  if (loading) return <DashboardPageSkeleton />
  if (!data) return <div className="sl-wrap"><div className="sl-body"><div className="sl-body-inner"><EmptyState card art="error" title="تعذّر تحميل البيانات" text="تحقق من اتصالك ثم أعد المحاولة." action={{ label: 'إعادة المحاولة', onClick: () => window.location.reload() }} /></div></div></div>

  const d = data

  return (
    <div className="sl-wrap">
      <header className="sl-topbar">
        <div className="sl-topbar-breadcrumb">
          <span className="sl-topbar-current">نظرة عامة</span>
        </div>
        <HeaderBrand />
      </header>

      <div className="sl-body">
        <div className="sl-body-inner">

          {/* Heading */}
          <div className="sl-page-head">
            <h1 className="sl-page-title">{d.supervisor.greeting}</h1>
            <p className="sl-page-sub">
              {d.academic_term && <span>{d.academic_term} · </span>}
              {d.supervisor.academic_title}
            </p>
          </div>

          {/* Stats row */}
          <div className="sup-stats-row">
            {[
              { label: 'فرقي الحالية',       val: d.workload.current_teams, sub: `${d.workload.free_slots} مقعد متاح`,      cls: 'blue'   },
              { label: 'تحتاج مراجعة',       val: d.teams_to_review.count,  sub: 'فرق قيد الانتظار',                       cls: 'amber'  },
              { label: 'تسليمات معلّقة',      val: d.pending_submissions.count, sub: 'تنتظر التقييم',                      cls: 'purple' },
              { label: 'ملاحظات تنتظر رد',  val: d.notes_awaiting_reply.count, sub: 'الطالب ردّ وينتظر',                   cls: 'teal'   },
              { label: 'فرق تحتاج متابعة',  val: d.teams_need_attention.count, sub: 'تأخير أو فوات',                      cls: 'red'    },
            ].map(s => (
              <div key={s.label} className="sup-stat-card">
                <div className={`sup-stat-dot sup-stat-dot-${s.cls}`} />
                <div className="sup-stat-val">{s.val}</div>
                <div className="sup-stat-label">{s.label}</div>
                <div className="sup-stat-sub">{s.sub}</div>
              </div>
            ))}
          </div>

          {/* رسوم بيانية */}
          <DashboardCharts />

          {/* Two-col grid */}
          <div className="sup-dash-grid">

            {/* Left col */}
            <div className="sup-dash-left">

              {/* Teams to review */}
              <div className="sl-card" style={{ marginBottom: 16 }}>
                <div className="sl-card-header">
                  <div className="sl-card-title">فرق تحتاج قرارك</div>
                  <Link to="/supervisor/teams?status=forming" className="sl-card-link">عرض الكل</Link>
                </div>
                <div className="sup-list">
                  {d.teams_to_review.items.length === 0 ? (
                    <EmptyState compact art="done" title="لا توجد فرق تنتظر قرارك" text="ستظهر هنا الفرق الجديدة عندما تحتاج اعتمادك." />
                  ) : d.teams_to_review.items.map(t => (
                    <div key={t.id} className="sup-list-row">
                      <div className="sup-list-info">
                        <div className="sup-list-title">{t.name}</div>
                        <div className="sup-list-sub">{t.members}/{t.capacity} أعضاء · {t.created_at}</div>
                      </div>
                      <Link to={`/supervisor/teams/${t.id}`} className="sup-action-link">مراجعة</Link>
                    </div>
                  ))}
                </div>
              </div>

              {/* Teams need attention */}
              <div className="sl-card">
                <div className="sl-card-header">
                  <div className="sl-card-title">فرق تحتاج متابعة</div>
                  <Link to="/supervisor/teams" className="sl-card-link">عرض الكل</Link>
                </div>
                <div className="sup-list">
                  {d.teams_need_attention.items.length === 0 ? (
                    <EmptyState compact art="done" title="جميع الفرق على المسار" text="لا مهام متأخرة ولا ملاحظات عاجلة." />
                  ) : d.teams_need_attention.items.map(t => (
                    <div key={t.id} className="sup-list-row">
                      <div className="sup-list-info">
                        <div className="sup-list-title">{t.name}</div>
                        <div className="sup-list-sub sup-list-warn">{t.reasons.slice(0, 2).join(' · ')}</div>
                      </div>
                      <Link to={`/supervisor/teams/${t.id}`} className="sup-action-link">عرض</Link>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* Right col */}
            <div className="sup-dash-right">

              {/* Next deadline */}
              {d.next_deadline && (
                <div className="sl-card" style={{ marginBottom: 14 }}>
                  <div className="sl-card-header">
                    <div className="sl-card-title">الموعد القادم</div>
                  </div>
                  <div className="sl-card-body">
                    <div className="sup-deadline-box">
                      <div className="sup-deadline-days">
                        {d.next_deadline.days_left === 0 ? 'اليوم'
                          : d.next_deadline.days_left <= 3 ? `${d.next_deadline.days_left} أيام`
                          : `${d.next_deadline.days_left} يوماً`}
                      </div>
                      <div className="sup-deadline-title">{d.next_deadline.title}</div>
                      <div className="sup-deadline-progress">
                        {d.next_deadline.teams_submitted}/{d.next_deadline.teams_total} فريق سلّم
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Pending submissions */}
              <div className="sl-card" style={{ marginBottom: 14 }}>
                <div className="sl-card-header">
                  <div className="sl-card-title">تسليمات تنتظر التقييم</div>
                  <Link to="/supervisor/submissions?status=pending" className="sl-card-link">عرض الكل</Link>
                </div>
                <div className="sup-list">
                  {d.pending_submissions.items.length === 0 ? (
                    <EmptyState compact art="inbox" title="لا توجد تسليمات معلّقة" text="كل التسليمات مقيّمة." action={{ label: 'كل التسليمات', to: '/supervisor/submissions' }} />
                  ) : d.pending_submissions.items.map(s => (
                    <div key={s.id} className="sup-list-row">
                      <div className="sup-list-info">
                        <div className="sup-list-title">{s.team.name}</div>
                        <div className="sup-list-sub">{s.deadline} · v{s.version} · {s.waiting_days} يوم انتظار</div>
                      </div>
                      <Link to="/supervisor/submissions" className="sup-action-link">قيّم</Link>
                    </div>
                  ))}
                </div>
              </div>

              {/* Notes awaiting reply */}
              <div className="sl-card">
                <div className="sl-card-header">
                  <div className="sl-card-title">ملاحظات تنتظر ردّك</div>
                  <Link to="/supervisor/notes" className="sl-card-link">عرض الكل</Link>
                </div>
                <div className="sup-list">
                  {d.notes_awaiting_reply.items.length === 0 ? (
                    <EmptyState compact art="notes" title="لا توجد ردود تنتظرك" text="ستظهر هنا الملاحظات التي ردّ عليها الطلاب." />
                  ) : d.notes_awaiting_reply.items.map(n => (
                    <div key={n.id} className="sup-list-row">
                      <div className="sup-list-info">
                        <div className="sup-list-title">{n.title}</div>
                        <div className="sup-list-sub">{n.team.name} · {n.priority_label}</div>
                      </div>
                      <Link to={`/supervisor/notes/${n.id}`} className="sup-action-link">ردّ</Link>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>

        </div>
      </div>
    </div>
  )
}
