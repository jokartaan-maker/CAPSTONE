import './DashboardPage.css'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { CapstoneLogotype } from '../../components/ui/CapstoneLogotype'
import { DashboardPageSkeleton } from '../../components/ui/Skeleton'
import { teamsApi } from '../../api/teams'
import { tasksApi } from '../../api/tasks'
import { deadlinesApi } from '../../api/deadlines'
import type { MyTeam, Task, Deadline, TaskSummary } from '../../types/api'

/* ════════════════════════════════════════
   Milestone — مشتق من team.status
════════════════════════════════════════ */
const MILESTONES = [
  { key: 'form',   label: 'تشكيل الفريق',    desc: 'اختر أعضاء الفريق وأكمل التسجيل' },
  { key: 'idea',   label: 'اعتماد الفكرة',    desc: 'قدّم فكرة المشروع للمشرف'         },
  { key: 'design', label: 'التحليل والتصميم', desc: 'ضع خطة المشروع والتصميم التقني'  },
  { key: 'dev',    label: 'التطوير',           desc: 'ابدأ تطوير المشروع حسب الخطة'     },
  { key: 'final',  label: 'التسليم النهائي',  desc: 'الاختبار والتسليم النهائي'         },
]

function getMilestoneIndex(team: MyTeam | null): number {
  if (!team) return -1
  if (team.status === 'completed') return 5
  if (team.idea) return 2          // عنده فكرة → في مرحلة التطوير
  return 1                         // فريق بدون فكرة → اعتماد الفكرة
}

/* ════════════════════════════════════════
   SVG Icons
════════════════════════════════════════ */
const STAT_ICONS = {
  team: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
  tasks: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
    </svg>
  ),
  reports: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
      <line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
    </svg>
  ),
  deadline: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>
    </svg>
  ),
}

/* ════════════════════════════════════════
   Hero Card — فريق + فكرة
════════════════════════════════════════ */
function TeamHeroCard({ team, taskSummary }: { team: MyTeam; taskSummary: TaskSummary | null }) {
  const pct = taskSummary ? taskSummary.progress : 0

  return (
    <div className="db-project-card">
      <div className="db-project-card-inner">

        <div className="db-project-badges">
          <span className="db-badge db-badge-muted">مشروع التخرج · {team.name}</span>
          <span className={`db-badge db-badge-${team.status === 'completed' ? 'success' : 'warning'}`}>
            <span className="db-badge-dot" />
            {team.status === 'forming' ? 'قيد التشكيل' : team.status === 'active' ? 'نشط' : 'مكتمل'}
          </span>
        </div>

        {team.idea ? (
          <>
            <div className="db-project-name">{team.idea.title}</div>
            <div className="db-project-meta">
              {[
                team.supervisor ? `إشراف: ${team.supervisor.name}` : null,
                team.idea.field,
                team.academic_term,
              ].filter(Boolean).join(' · ')}
            </div>
          </>
        ) : (
          <div className="db-project-name" style={{ opacity: .65 }}>
            لم تُختر فكرة المشروع بعد
          </div>
        )}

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
  )
}

/* ── No Team Card ── */
function NoTeamCard() {
  return (
    <div className="db-project-card">
      <div className="db-project-card-inner">
        <div className="db-project-empty">
          <div className="db-project-empty-icon">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none"
              stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
              <circle cx="9" cy="7" r="4"/>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>
            </svg>
          </div>
          <div className="db-project-empty-title">لم تنضم إلى فريق بعد</div>
          <div className="db-project-empty-sub">استكشف بنك الأفكار واختر مشروعاً يناسبك.</div>
          <Link to="/student/ideas" className="db-project-empty-cta">استعراض بنك الأفكار ←</Link>
        </div>
      </div>
    </div>
  )
}

/* ════════════════════════════════════════
   Main Page
════════════════════════════════════════ */
export function DashboardPage() {
  const { student } = useAuth()
  const firstName = student?.name?.split(' ')[0] ?? 'الطالب'

  const [team,       setTeam]       = useState<MyTeam | null>(null)
  const [tasks,      setTasks]      = useState<Task[]>([])
  const [taskSum,    setTaskSum]     = useState<TaskSummary | null>(null)
  const [deadlines,  setDeadlines]  = useState<Deadline[]>([])
  const [loading,    setLoading]    = useState(true)

  useEffect(() => {
    void (async () => {
      try {
        const [teamRes, taskRes, dlRes] = await Promise.allSettled([
          teamsApi.myTeam(),
          tasksApi.index(),
          deadlinesApi.index(),
        ])

        if (teamRes.status === 'fulfilled')  setTeam(teamRes.value.team ?? null)
        if (taskRes.status === 'fulfilled')  { setTasks(taskRes.value.tasks); setTaskSum(taskRes.value.summary) }
        if (dlRes.status === 'fulfilled')    setDeadlines(dlRes.value.deadlines)
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  if (loading) return <DashboardPageSkeleton />

  /* ── Computed stats ── */
  const membersCount     = team?.members_count ?? 0
  const tasksCompleted   = taskSum?.done ?? 0
  const tasksTotal       = taskSum?.total ?? 0
  const submittedCount   = deadlines.filter(d => d.status === 'submitted' || d.status === 'graded').length
  const nextDeadline     = deadlines.find(d => !d.is_past && d.status !== 'submitted' && d.status !== 'graded')
  const todoTasks        = tasks.filter(t => t.status === 'todo' || t.status === 'in_progress').slice(0, 4)
  const milestoneIdx     = getMilestoneIndex(team)

  return (
    <div className="db-wrap">

      {/* Topbar */}
      <header className="db-topbar">
        <div className="db-topbar-breadcrumb">
          <Link to="/student/dashboard">مساحة الطالب</Link>
          <span className="db-topbar-sep">/</span>
          <span className="db-topbar-current">نظرة عامة</span>
        </div>
        <div className="db-topbar-right">
          <CapstoneLogotype height={36} />
        </div>
      </header>

      <div className="db-body">
        <div className="db-body-inner">

          {/* Heading */}
          <div className="db-page-head">
            <div className="db-page-eyebrow">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                <polyline points="9 22 9 12 15 12 15 22"/>
              </svg>
              <Link to="/student/dashboard">مساحة الطالب</Link>
            </div>
            <h1 className="db-page-title">مرحباً {firstName} 👋</h1>
            <p className="db-page-sub">هذه نظرة شاملة على حالة مشروعك وما يحتاج انتباهك اليوم.</p>
          </div>

          {/* Hero */}
          {team ? <TeamHeroCard team={team} taskSummary={taskSum} /> : <NoTeamCard />}

          {/* Stats */}
          <div className="db-stats-row">

            <div className="db-stat-card">
              <div className="db-stat-icon db-stat-icon-blue">{STAT_ICONS.team}</div>
              <div className="db-stat-body">
                <div className="db-stat-label">أعضاء الفريق</div>
                <div className="db-stat-value">{membersCount}</div>
                <div className="db-stat-sub">{membersCount === 0 ? 'لا يوجد فريق بعد' : `${membersCount} أعضاء نشطون`}</div>
              </div>
            </div>

            <div className="db-stat-card">
              <div className="db-stat-icon db-stat-icon-purple">{STAT_ICONS.tasks}</div>
              <div className="db-stat-body">
                <div className="db-stat-label">المهام المكتملة</div>
                <div className="db-stat-value">{tasksCompleted}<span className="db-stat-total">/{tasksTotal}</span></div>
                <div className="db-stat-sub">{tasksTotal === 0 ? 'لا توجد مهام بعد' : `${tasksTotal - tasksCompleted} متبقية`}</div>
              </div>
            </div>

            <div className="db-stat-card">
              <div className="db-stat-icon db-stat-icon-green">{STAT_ICONS.reports}</div>
              <div className="db-stat-body">
                <div className="db-stat-label">التقارير المسلّمة</div>
                <div className="db-stat-value">{submittedCount}<span className="db-stat-total">/{deadlines.length}</span></div>
                <div className="db-stat-sub">{deadlines.length === 0 ? 'لا توجد مواعيد بعد' : `${deadlines.length - submittedCount} متبقية`}</div>
              </div>
            </div>

            <div className="db-stat-card">
              <div className="db-stat-icon db-stat-icon-amber">{STAT_ICONS.deadline}</div>
              <div className="db-stat-body">
                <div className="db-stat-label">الموعد التالي</div>
                <div className="db-stat-value" style={{ fontSize: nextDeadline ? 16 : 28 }}>
                  {nextDeadline ? nextDeadline.days_left !== null ? `${nextDeadline.days_left}` : '—' : '—'}
                </div>
                <div className="db-stat-sub">
                  {nextDeadline ? `يوم · ${nextDeadline.title}` : 'لا توجد مواعيد قادمة'}
                </div>
              </div>
            </div>

          </div>

          {/* Two-column grid */}
          <div className="db-grid">

            {/* Left col */}
            <div className="db-left-col">

              {/* Timeline */}
              <div className="db-card" style={{ marginBottom: 16 }}>
                <div className="db-card-header">
                  <div>
                    <div className="db-card-title">مسار مشروع التخرج</div>
                    <div className="db-card-sub">
                      {team
                        ? `أنت في مرحلة: ${MILESTONES[milestoneIdx]?.label ?? '—'}`
                        : 'ابدأ رحلتك بتشكيل الفريق واختيار الفكرة'}
                    </div>
                  </div>
                  <div className="db-card-badge">
                    {milestoneIdx < 0 ? 'لم يبدأ' : `${milestoneIdx + 1} / ${MILESTONES.length}`}
                  </div>
                </div>
                <div className="db-timeline">
                  {MILESTONES.map((m, idx) => {
                    const done   = milestoneIdx > idx
                    const active = milestoneIdx === idx
                    return (
                      <div className="db-timeline-step" key={m.key}>
                        <div className={`db-timeline-node${done ? ' done' : active ? ' active' : ''}`}>
                          {done ? (
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none"
                              stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                          ) : active ? (
                            <div className="db-timeline-pulse" />
                          ) : (
                            <span className="db-timeline-num">{idx + 1}</span>
                          )}
                        </div>
                        <div className="db-timeline-info">
                          <div className={`db-timeline-step-label${!done && !active ? ' muted' : ''}`}>
                            {m.label}
                          </div>
                          <div className="db-timeline-step-desc">{m.desc}</div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Two-col row */}
              <div className="db-row">

                {/* خطواتك التالية — من الـ tasks */}
                <div className="db-card">
                  <div className="db-card-header">
                    <div className="db-card-title">خطواتك التالية</div>
                    {todoTasks.length > 0 && (
                      <Link to="/student/team/tasks" className="db-card-link">عرض الكل</Link>
                    )}
                  </div>
                  <div className="db-task-list">
                    {todoTasks.length === 0 ? (
                      <div className="db-empty">
                        <div className="db-empty-emoji">📋</div>
                        <div className="db-empty-text">لا توجد مهام مجدولة حالياً</div>
                      </div>
                    ) : (
                      todoTasks.map(t => (
                        <div key={t.id} className="db-task-item">
                          <div className={`db-task-status-dot ${t.status === 'in_progress' ? 'soon' : 'pending'}`} />
                          <div className="db-task-info">
                            <div className="db-task-title">{t.title}</div>
                            <div className="db-task-date">
                              {t.due_date
                                ? new Date(t.due_date).toLocaleDateString('ar-SY', { month: 'short', day: 'numeric' })
                                : t.status_label}
                            </div>
                          </div>
                          <span className={`db-task-badge ${t.status === 'in_progress' ? 'db-task-badge-info' : 'db-task-badge-warning'}`}>
                            {t.priority_label}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* آخر الأنشطة — empty state (لا endpoint بعد) */}
                <div className="db-card">
                  <div className="db-card-header">
                    <div className="db-card-title">آخر الأنشطة</div>
                  </div>
                  <div className="db-activity-list">
                    <div className="db-empty">
                      <div className="db-empty-emoji">🕐</div>
                      <div className="db-empty-text">لا توجد أنشطة مسجّلة بعد</div>
                    </div>
                  </div>
                </div>

              </div>
            </div>

            {/* Right col */}
            <div className="db-right-col">

              {/* الموعد الأقرب — من deadlines */}
              <div className="db-card">
                <div className="db-card-header">
                  <div className="db-card-title">الموعد الأقرب</div>
                  {deadlines.length > 0 && (
                    <Link to="/student/reports" className="db-card-link">كل المواعيد</Link>
                  )}
                </div>
                <div className="db-card-body" style={{ paddingTop: 12 }}>
                  {!nextDeadline ? (
                    <div className="db-empty">
                      <div className="db-empty-emoji">📅</div>
                      <div className="db-empty-text">لا توجد مواعيد قادمة</div>
                    </div>
                  ) : (
                    <div className="db-upcoming-deadline">
                      <div className="db-upcoming-label">
                        <span className="db-upcoming-dot" />
                        {nextDeadline.days_left === 0
                          ? 'اليوم'
                          : nextDeadline.days_left !== null && nextDeadline.days_left <= 3
                            ? `متبقٍ ${nextDeadline.days_left} أيام`
                            : nextDeadline.days_left !== null
                              ? `متبقٍ ${nextDeadline.days_left} يوماً`
                              : 'قادم'}
                      </div>
                      <div className="db-upcoming-title">{nextDeadline.title}</div>
                      <div className="db-upcoming-date">
                        {new Date(nextDeadline.due_at).toLocaleDateString('ar-SY', {
                          year: 'numeric', month: 'long', day: 'numeric',
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* أعضاء الفريق — من my-team */}
              <div className="db-card">
                <div className="db-card-header">
                  <div className="db-card-title">أعضاء الفريق</div>
                  {team && (
                    <Link to="/student/my-team" className="db-card-link">عرض الفريق</Link>
                  )}
                </div>
                {team?.team_members.length ? (
                  <div className="db-members-list">
                    {team.team_members.map(m => (
                      <div className="db-member-item" key={m.id}>
                        <div className="db-member-avatar">
                          {m.name.split(' ').slice(0,2).map(w=>w[0]).join('').toUpperCase()}
                        </div>
                        <div>
                          <div className="db-member-name">{m.name}</div>
                          <div className="db-member-role">{m.role}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="db-members-list">
                    <div className="db-empty">
                      <div className="db-empty-emoji">👥</div>
                      <div className="db-empty-text">لم تنضم إلى فريق بعد</div>
                    </div>
                  </div>
                )}
              </div>

              {/* ملاحظات المشرف — empty state */}
              <div className="db-card">
                <div className="db-card-header">
                  <div className="db-card-title">ملاحظات المشرف</div>
                </div>
                <div className="db-card-body">
                  <div className="db-empty">
                    <div className="db-empty-emoji">💬</div>
                    <div className="db-empty-text">لا توجد ملاحظات من المشرف</div>
                  </div>
                </div>
              </div>

            </div>
          </div>

        </div>
      </div>
    </div>
  )
}
