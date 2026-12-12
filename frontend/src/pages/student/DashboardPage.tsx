import './DashboardPage.css'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { dashboardApi } from '../../api/dashboard'
import { HeaderBrand } from '../../components/ui/HeaderBrand'
import { DashboardPageSkeleton } from '../../components/ui/Skeleton'
import type {
  DashboardResponse,
  DashboardWithTeam,
  DashboardNoTeam,
  DashboardTaskItem,
} from '../../types/api'

import { EmptyState } from '../../components/ui/EmptyState'
import { formatDate, formatDayMonth } from '../../lib/format'
/* ════════════════════════════════════════
   Milestone — مشتق من team.status + idea
════════════════════════════════════════ */
const MILESTONES = [
  { key: 'form',   label: 'تشكيل الفريق',    desc: 'اختر أعضاء الفريق وأكمل التسجيل' },
  { key: 'idea',   label: 'اعتماد الفكرة',    desc: 'قدّم فكرة المشروع للمشرف'         },
  { key: 'design', label: 'التحليل والتصميم', desc: 'ضع خطة المشروع والتصميم التقني'  },
  { key: 'dev',    label: 'التطوير',           desc: 'ابدأ تطوير المشروع حسب الخطة'     },
  { key: 'final',  label: 'التسليم النهائي',  desc: 'الاختبار والتسليم النهائي'         },
]

function getMilestoneIndex(data: DashboardWithTeam): number {
  if (data.team.status === 'closed') return 5
  if (data.team.idea)                   return 2
  return 1
}

/* ── SVG icons ── */
const ICONS = {
  team: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  tasks: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>,
  reports: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>,
  notes: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>,
  calendar: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>,
}

/* ════════════════════════════════════════
   WITH-TEAM view
════════════════════════════════════════ */
function WithTeamView({ data }: { data: DashboardWithTeam }) {
  const { team, progress, my_tasks, next_deadline, notes, alerts } = data
  const milestoneIdx = getMilestoneIndex(data)
  const pct = progress.percent

  return (
    <>
      {/* Hero */}
      <div className="db-project-card">
        <div className="db-project-card-inner">
          <div className="db-project-badges">
            <span className="db-badge db-badge-muted">مشروع التخرج · {team.name}</span>
            <span className={`db-badge db-badge-${team.status === 'active' || team.status === 'closed' ? 'success' : team.status === 'rejected' ? 'danger' : 'warning'}`}>
              <span className="db-badge-dot" />{team.status_label}
            </span>
            {team.is_leader && alerts.pending_join_requests != null && alerts.pending_join_requests > 0 && (
              <Link to="/student/join-requests" className="db-badge db-badge-warning" style={{ textDecoration:'none' }}>
                {alerts.pending_join_requests} طلب انضمام
              </Link>
            )}
          </div>
          <div className="db-project-name">{team.idea.title}</div>
          <div className="db-project-meta">
            {[team.supervisor && `إشراف: ${team.supervisor}`, data.academic_term].filter(Boolean).join(' · ')}
          </div>
          <div className="db-progress-wrap">
            <div className="db-progress-label">
              <span>تقدم المهام</span>
              <span className="db-progress-pct">{pct}%</span>
            </div>
            <div className="db-progress-bar-track">
              <div className="db-progress-bar-fill" style={{ width: `${pct}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="db-stats-row">
        <div className="db-stat-card">
          <div className="db-stat-icon db-stat-icon-blue">{ICONS.team}</div>
          <div className="db-stat-body">
            <div className="db-stat-label">أعضاء الفريق</div>
            <div className="db-stat-value">{team.members}</div>
            <div className="db-stat-sub">{team.members}/{team.capacity} عضو</div>
          </div>
        </div>
        <div className="db-stat-card">
          <div className="db-stat-icon db-stat-icon-purple">{ICONS.tasks}</div>
          <div className="db-stat-body">
            <div className="db-stat-label">المهام المكتملة</div>
            <div className="db-stat-value">{progress.done}<span className="db-stat-total">/{progress.total}</span></div>
            <div className="db-stat-sub">{my_tasks.overdue_count > 0 ? `${my_tasks.overdue_count} متأخرة` : `${progress.total - progress.done} متبقية`}</div>
          </div>
        </div>
        <div className="db-stat-card">
          <div className="db-stat-icon db-stat-icon-amber">{ICONS.notes}</div>
          <div className="db-stat-body">
            <div className="db-stat-label">ملاحظات المشرف</div>
            <div className="db-stat-value">{notes.open_count}</div>
            <div className="db-stat-sub">{notes.urgent_count > 0 ? `${notes.urgent_count} عاجلة` : 'مفتوحة'}</div>
          </div>
        </div>
        <div className="db-stat-card">
          <div className="db-stat-icon db-stat-icon-green">{ICONS.calendar}</div>
          <div className="db-stat-body">
            <div className="db-stat-label">الموعد التالي</div>
            <div className="db-stat-value" style={{ fontSize: next_deadline ? 20 : 28 }}>
              {next_deadline ? `${next_deadline.days_left}` : '—'}
            </div>
            <div className="db-stat-sub">
              {next_deadline ? `يوم · ${next_deadline.title}` : 'لا مواعيد قادمة'}
            </div>
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="db-grid">
        <div className="db-left-col">

          {/* Timeline */}
          <div className="db-card" style={{ marginBottom: 16 }}>
            <div className="db-card-header">
              <div>
                <div className="db-card-title">مسار مشروع التخرج</div>
                <div className="db-card-sub">أنت في مرحلة: {MILESTONES[milestoneIdx]?.label ?? '—'}</div>
              </div>
              <div className="db-card-badge">{milestoneIdx + 1} / {MILESTONES.length}</div>
            </div>
            <div className="db-timeline">
              {MILESTONES.map((m, idx) => {
                const done   = milestoneIdx > idx
                const active = milestoneIdx === idx
                return (
                  <div className="db-timeline-step" key={m.key}>
                    <div className={`db-timeline-node${done ? ' done' : active ? ' active' : ''}`}>
                      {done ? (
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12"/>
                        </svg>
                      ) : active ? (
                        <div className="db-timeline-pulse" />
                      ) : (
                        <span className="db-timeline-num">{idx + 1}</span>
                      )}
                    </div>
                    <div className="db-timeline-info">
                      <div className={`db-timeline-step-label${!done && !active ? ' muted' : ''}`}>{m.label}</div>
                      <div className="db-timeline-step-desc">{m.desc}</div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Two-col: tasks + notes */}
          <div className="db-row">

            {/* مهامي */}
            <div className="db-card">
              <div className="db-card-header">
                <div className="db-card-title">مهامي القادمة</div>
                {my_tasks.open_count > 0 && (
                  <Link to="/student/team/tasks" className="db-card-link">عرض الكل</Link>
                )}
              </div>
              <div className="db-task-list">
                {my_tasks.items.length === 0 ? (
                  <EmptyState compact art="tasks" title="لا توجد مهام مسندة إليك"
                    text="عندما يسند لك القائد مهمة ستظهر هنا."
                    action={{ label: 'مهام الفريق', to: '/student/team/tasks' }} />
                ) : (
                  my_tasks.items.map((t: DashboardTaskItem) => (
                    <div key={t.id} className="db-task-item">
                      <div className={`db-task-status-dot ${t.is_overdue ? 'pending' : 'soon'}`} />
                      <div className="db-task-info">
                        <div className="db-task-title">{t.title}</div>
                        <div className="db-task-date">
                          {t.due_date
                            ? formatDayMonth(t.due_date)
                            : t.status_label}
                        </div>
                      </div>
                      <span className={`db-task-badge ${t.is_overdue ? 'db-task-badge-warning' : 'db-task-badge-info'}`}>
                        {t.priority_label}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* ملاحظات المشرف */}
            <div className="db-card">
              <div className="db-card-header">
                <div className="db-card-title">ملاحظات المشرف</div>
                {notes.open_count > 0 && (
                  <Link to="/student/supervisor-notes" className="db-card-link">عرض الكل</Link>
                )}
              </div>
              <div className="db-task-list">
                {notes.latest.length === 0 ? (
                  <EmptyState compact art="done" title="لا توجد ملاحظات مفتوحة"
                    text="كل ملاحظات المشرف تم التعامل معها." />
                ) : (
                  notes.latest.map(n => (
                    <div key={n.id} className="db-task-item">
                      <div className={`db-task-status-dot ${n.priority === 'urgent' ? 'pending' : 'soon'}`} />
                      <div className="db-task-info">
                        <div className="db-task-title">{n.title}</div>
                        <div className="db-task-date">{n.priority_label}</div>
                      </div>
                      <span className={`db-task-badge ${n.priority === 'urgent' ? 'db-task-badge-warning' : 'db-task-badge-info'}`}>
                        {formatDayMonth(n.created_at)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>
        </div>

        {/* Right col */}
        <div className="db-right-col">

          {/* الموعد الأقرب */}
          <div className="db-card">
            <div className="db-card-header">
              <div className="db-card-title">الموعد الأقرب</div>
              <Link to="/student/reports" className="db-card-link">كل المواعيد</Link>
            </div>
            <div className="db-card-body" style={{ paddingTop: 12 }}>
              {!next_deadline ? (
                <EmptyState compact art="calendar" title="لا توجد مواعيد قادمة"
                  text="ستظهر هنا أقرب مرحلة تسليم عند إضافتها." />
              ) : (
                <div className="db-upcoming-deadline">
                  <div className="db-upcoming-label">
                    <span className="db-upcoming-dot"/>
                    {next_deadline.days_left === 0 ? 'اليوم'
                      : next_deadline.days_left <= 3 ? `متبقٍ ${next_deadline.days_left} أيام`
                      : `متبقٍ ${next_deadline.days_left} يوماً`}
                  </div>
                  <div className="db-upcoming-title">{next_deadline.title}</div>
                  <div className="db-upcoming-date">
                    {formatDate(next_deadline.due_at)}
                  </div>
                  {next_deadline.is_submitted && (
                    <div style={{ marginTop:8, fontSize: 'var(--fs-xs)', color:'var(--success-fg)', fontWeight:600, display:'flex', gap:5 }}>
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                      تم التسليم (v{next_deadline.latest_version})
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* أعضاء الفريق */}
          <div className="db-card">
            <div className="db-card-header">
              <div className="db-card-title">أعضاء الفريق</div>
              <Link to="/student/my-team" className="db-card-link">عرض الفريق</Link>
            </div>
            <div className="db-members-list">
              <div className="db-member-item">
                <div className="db-member-avatar">
                  {team.name.split(' ').slice(0,2).map(w=>w[0]).join('').toUpperCase()}
                </div>
                <div>
                  <div className="db-member-name">{team.name}</div>
                  <div className="db-member-role">{team.members} / {team.capacity} عضو</div>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </>
  )
}

/* ════════════════════════════════════════
   NO-TEAM view
════════════════════════════════════════ */
function NoTeamView({ data }: { data: DashboardNoTeam }) {
  const { available_ideas, alerts, invitations, my_ideas } = data

  return (
    <>
      {/* Hero */}
      <div className="db-project-card">
        <div className="db-project-card-inner">
          <div className="db-project-empty">
            <div className="db-project-empty-icon">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>
              </svg>
            </div>
            <div className="db-project-empty-title">لم تنضم إلى فريق بعد</div>
            <div className="db-project-empty-sub">
              يوجد {available_ideas} فكرة متاحة حالياً — أنشئ فريقاً أو انضم لفريق موجود.
            </div>
            <Link to="/student/ideas" className="db-project-empty-cta">استعراض بنك الأفكار ←</Link>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="db-stats-row">
        <div className="db-stat-card">
          <div className="db-stat-icon db-stat-icon-blue">{ICONS.team}</div>
          <div className="db-stat-body">
            <div className="db-stat-label">أفكار متاحة</div>
            <div className="db-stat-value">{available_ideas}</div>
            <div className="db-stat-sub">فكرة معتمدة</div>
          </div>
        </div>
        <div className="db-stat-card">
          <div className="db-stat-icon db-stat-icon-amber">{ICONS.notes}</div>
          <div className="db-stat-body">
            <div className="db-stat-label">دعوات واردة</div>
            <div className="db-stat-value">{alerts.pending_invitations}</div>
            <div className="db-stat-sub">تنتظر ردك</div>
          </div>
        </div>
        <div className="db-stat-card">
          <div className="db-stat-icon db-stat-icon-purple">{ICONS.tasks}</div>
          <div className="db-stat-body">
            <div className="db-stat-label">طلباتي</div>
            <div className="db-stat-value">{alerts.my_pending_requests}</div>
            <div className="db-stat-sub">طلب معلّق</div>
          </div>
        </div>
        <div className="db-stat-card">
          <div className="db-stat-icon db-stat-icon-green">{ICONS.reports}</div>
          <div className="db-stat-body">
            <div className="db-stat-label">أفكاري</div>
            <div className="db-stat-value">{my_ideas.pending + my_ideas.approved}</div>
            <div className="db-stat-sub">{my_ideas.pending} قيد المراجعة</div>
          </div>
        </div>
      </div>

      {/* Invitations */}
      {invitations.length > 0 && (
        <div className="db-card" style={{ marginBottom: 16 }}>
          <div className="db-card-header">
            <div className="db-card-title">دعوات الانضمام</div>
            <Link to="/student/join-requests" className="db-card-link">عرض الكل</Link>
          </div>
          <div className="db-task-list">
            {invitations.map(inv => (
              <div key={inv.id} className="db-task-item">
                <div className="db-task-status-dot soon" />
                <div className="db-task-info">
                  <div className="db-task-title">{inv.team}</div>
                  <div className="db-task-date">{inv.idea_title ?? '—'}</div>
                </div>
                <Link to="/student/join-requests" className="db-task-badge db-task-badge-info" style={{ textDecoration:'none' }}>
                  رد الآن
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Timeline — مرحلة 0 */}
      <div className="db-card">
        <div className="db-card-header">
          <div>
            <div className="db-card-title">مسار مشروع التخرج</div>
            <div className="db-card-sub">ابدأ رحلتك بتشكيل الفريق واختيار الفكرة</div>
          </div>
          <div className="db-card-badge">0 / {MILESTONES.length}</div>
        </div>
        <div className="db-timeline">
          {MILESTONES.map((m, idx) => (
            <div className="db-timeline-step" key={m.key}>
              <div className="db-timeline-node">
                <span className="db-timeline-num">{idx + 1}</span>
              </div>
              <div className="db-timeline-info">
                <div className="db-timeline-step-label muted">{m.label}</div>
                <div className="db-timeline-step-desc">{m.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

/* ════════════════════════════════════════
   Main Page
════════════════════════════════════════ */
export function DashboardPage() {
  const [data,    setData]    = useState<DashboardResponse | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    void (async () => {
      try {
        const res = await dashboardApi.show()
        setData(res)
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  if (loading) return <DashboardPageSkeleton />

  return (
    <div className="db-wrap">
      <header className="db-topbar">
        <div className="db-topbar-breadcrumb">
          <Link to="/student/dashboard">مساحة الطالب</Link>
          <span className="db-topbar-sep">/</span>
          <span className="db-topbar-current">نظرة عامة</span>
        </div>
        <div className="db-topbar-right">
          <HeaderBrand />
        </div>
      </header>

      <div className="db-body">
        <div className="db-body-inner">

          <div className="db-page-head">
            <div className="db-page-eyebrow">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                <polyline points="9 22 9 12 15 12 15 22"/>
              </svg>
              <Link to="/student/dashboard">مساحة الطالب</Link>
            </div>
            <h1 className="db-page-title">
              {data ? data.student.greeting : 'مرحباً 👋'}
            </h1>
            <p className="db-page-sub">هذه نظرة شاملة على حالة مشروعك وما يحتاج انتباهك اليوم.</p>
          </div>

          {data
            ? data.has_team
              ? <WithTeamView data={data as DashboardWithTeam} />
              : <NoTeamView  data={data as DashboardNoTeam}   />
            : (
              <EmptyState card art="error" title="تعذّر تحميل البيانات"
                text="تحقق من اتصالك ثم أعد المحاولة."
                action={{ label: 'إعادة المحاولة', onClick: () => window.location.reload() }} />
            )}

        </div>
      </div>
    </div>
  )
}
