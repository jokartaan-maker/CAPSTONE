import { Navigate, Route, Routes, useParams } from 'react-router-dom'
import {
  ProtectedRoute, PublicOnlyRoute, ProtectedSupervisorRoute, PublicOnlySupervisorRoute,
  ProtectedStaffRoute, PublicOnlyStaffRoute,
} from './components/ProtectedRoute'
import { DashboardLayout } from './components/layout/DashboardLayout'
import { SupervisorLayout } from './components/layout/SupervisorLayout'
import { StaffLayout } from './components/layout/StaffLayout'
import { usePortalRole } from './components/auth/roles'
import { PageProgress } from './components/ui/PageProgress'

/* ── Student pages ── */
import { LoginPage }              from './pages/student/LoginPage'
import { RegisterPage }           from './pages/student/RegisterPage'
import { ForgotPasswordPage }     from './pages/student/ForgotPasswordPage'
import { ResetPasswordPage }      from './pages/student/ResetPasswordPage'
import { DashboardPage }          from './pages/student/DashboardPage'
import { AccountPage }            from './pages/student/AccountPage'
import { IdeasPage }              from './pages/student/IdeasPage'
import { IdeaDetailPage }         from './pages/student/IdeaDetailPage'
import { MyIdeasPage }            from './pages/student/MyIdeasPage'
import { ExploreTeamsPage }       from './pages/student/ExploreTeamsPage'
import { MyTeamPage }             from './pages/student/MyTeamPage'
import { JoinRequestsPage }       from './pages/student/JoinRequestsPage'
import { TeamTasksPage }          from './pages/student/TeamTasksPage'
import { ReportsPage }            from './pages/student/ReportsPage'
import { SupervisorNotesPage }    from './pages/student/SupervisorNotesPage'
import { CalendarPage }           from './pages/student/CalendarPage'
import { FinalGradePage }         from './pages/student/FinalGradePage'

/* ── Supervisor pages ── */
import { SupervisorLoginPage }     from './pages/supervisor/LoginPage'
import { SupervisorRegisterPage }   from './pages/supervisor/RegisterPage'
import { SupervisorForgotPasswordPage } from './pages/supervisor/ForgotPasswordPage'
import { SupervisorResetPasswordPage }  from './pages/supervisor/ResetPasswordPage'
import { SupervisorDashboardPage } from './pages/supervisor/DashboardPage'
import { SupervisorTeamsPage }     from './pages/supervisor/TeamsPage'
import { SupervisorTeamDetailPage }from './pages/supervisor/TeamDetailPage'
import { SupervisorSubmissionsPage}from './pages/supervisor/SubmissionsPage'
import { SupervisorNotesPage as SupNotesPage } from './pages/supervisor/NotesPage'
import { SupervisorProfilePage }   from './pages/supervisor/ProfilePage'
import { SupervisorTeamTasksPage } from './pages/supervisor/TeamTasksPage'
import { SupervisorCalendarPage }  from './pages/supervisor/CalendarPage'

/* ── Committee pages ── */
import { CommitteeDashboardPage }      from './pages/committee/DashboardPage'
import { CommitteeIdeasPage }          from './pages/committee/IdeasPage'
import { CommitteeIdeaDetailPage }     from './pages/committee/IdeaDetailPage'
import { CommitteeEvaluationsPage }    from './pages/committee/EvaluationsPage'
import { CommitteeEvaluationTeamPage } from './pages/committee/EvaluationTeamPage'
import { CommitteeDeadlinesPage }      from './pages/committee/DeadlinesPage'

/* ── Admin pages ── */
import { AdminDashboardPage }   from './pages/admin/DashboardPage'
import { AdminSupervisorsPage } from './pages/admin/SupervisorsPage'
import { AdminStudentsPage }    from './pages/admin/StudentsPage'
import { AdminCommitteePage }   from './pages/admin/CommitteePage'
import { AdminTermsPage }       from './pages/admin/TermsPage'
import { AdminStatisticsPage }  from './pages/admin/StatisticsPage'

/* ── Shared ── */
import { NotFoundPage }     from './pages/NotFoundPage'
import { LegalPage }        from './pages/LegalPage'
import { RoleSelectionPage }from './pages/RoleSelectionPage'
import { RoleLoginPage, RoleForgotPasswordPage, RoleResetPasswordPage } from './pages/RoleAuthPages'
import { StaffProfilePage } from './pages/StaffProfilePage'

/** إشعارات الخادم تفتح /admin/supervisors/{id}، والتفاصيل عندنا نافذة فوق القائمة */
function SupervisorLink() {
  return <Navigate to={`/admin/supervisors?id=${useParams().id}`} replace />
}

export function App() {
  usePortalRole()
  return (
    <>
      <PageProgress />
      <Routes>

        <Route path="/" element={<RoleSelectionPage />} />

        {/* ════ Student public ════ */}
        <Route element={<PublicOnlyRoute />}>
          <Route path="/student/login"           element={<LoginPage />} />
          <Route path="/student/register"        element={<RegisterPage />} />
          <Route path="/student/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/student/reset-password"  element={<ResetPasswordPage />} />
        </Route>

        {/* ════ Student protected ════ */}
        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path="/student/dashboard"         element={<DashboardPage />} />
            <Route path="/student/ideas"             element={<IdeasPage />} />
            <Route path="/student/ideas/:id"         element={<IdeaDetailPage />} />
            <Route path="/student/my-ideas"          element={<MyIdeasPage />} />
            <Route path="/student/teams/explore"     element={<ExploreTeamsPage />} />
            <Route path="/student/my-team"           element={<MyTeamPage />} />
            <Route path="/student/join-requests"     element={<JoinRequestsPage />} />
            <Route path="/student/team/tasks"        element={<TeamTasksPage />} />
            <Route path="/student/reports"           element={<ReportsPage />} />
            <Route path="/student/reports/:id"       element={<ReportsPage />} />
            <Route path="/student/supervisor-notes"      element={<SupervisorNotesPage />} />
            <Route path="/student/supervisor-notes/:id"  element={<SupervisorNotesPage />} />
            <Route path="/student/final-grade"       element={<FinalGradePage />} />
            <Route path="/student/account"           element={<AccountPage />} />
            <Route path="/student/calendar"          element={<CalendarPage />} />
          </Route>
        </Route>

        {/* ════ Supervisor public ════ */}
        <Route element={<PublicOnlySupervisorRoute />}>
          <Route path="/supervisor/login"            element={<SupervisorLoginPage />} />
          <Route path="/supervisor/register"         element={<SupervisorRegisterPage />} />
          <Route path="/supervisor/forgot-password"  element={<SupervisorForgotPasswordPage />} />
          <Route path="/supervisor/reset-password"   element={<SupervisorResetPasswordPage />} />
        </Route>
        {/* ════ Supervisor protected ════ */}
        <Route element={<ProtectedSupervisorRoute />}>
          <Route element={<SupervisorLayout />}>
            <Route path="/supervisor/dashboard"           element={<SupervisorDashboardPage />} />
            <Route path="/supervisor/teams"               element={<SupervisorTeamsPage />} />
            <Route path="/supervisor/teams/:id"           element={<SupervisorTeamDetailPage />} />
            <Route path="/supervisor/teams/:id/tasks"     element={<SupervisorTeamTasksPage />} />
            <Route path="/supervisor/submissions"         element={<SupervisorSubmissionsPage />} />
            <Route path="/supervisor/notes"               element={<SupNotesPage />} />
            <Route path="/supervisor/notes/:id"           element={<SupNotesPage />} />
            <Route path="/supervisor/profile"             element={<SupervisorProfilePage />} />
            <Route path="/supervisor/calendar"            element={<SupervisorCalendarPage />} />
          </Route>
        </Route>

        {/* ════ Committee + admin: دخول واستعادة كلمة المرور ════ */}
        {(['committee', 'admin'] as const).map(role => (
          <Route key={role} element={<PublicOnlyStaffRoute role={role} />}>
            <Route path={`/${role}/login`}           element={<RoleLoginPage role={role} />} />
            <Route path={`/${role}/forgot-password`} element={<RoleForgotPasswordPage role={role} />} />
            <Route path={`/${role}/reset-password`}  element={<RoleResetPasswordPage role={role} />} />
          </Route>
        ))}

        {/* ════ Committee protected ════ */}
        <Route element={<ProtectedStaffRoute role="committee" />}>
          <Route element={<StaffLayout role="committee" />}>
            <Route path="/committee/dashboard"           element={<CommitteeDashboardPage />} />
            <Route path="/committee/ideas"               element={<CommitteeIdeasPage />} />
            <Route path="/committee/ideas/:id"           element={<CommitteeIdeaDetailPage />} />
            <Route path="/committee/evaluations"         element={<CommitteeEvaluationsPage />} />
            <Route path="/committee/evaluations/:teamId" element={<CommitteeEvaluationTeamPage />} />
            <Route path="/committee/deadlines"           element={<CommitteeDeadlinesPage />} />
            <Route path="/committee/profile"             element={<StaffProfilePage role="committee" />} />
          </Route>
        </Route>

        {/* ════ Admin protected ════ */}
        <Route element={<ProtectedStaffRoute role="admin" />}>
          <Route element={<StaffLayout role="admin" />}>
            <Route path="/admin/dashboard"   element={<AdminDashboardPage />} />
            <Route path="/admin/statistics"  element={<AdminStatisticsPage />} />
            <Route path="/admin/supervisors" element={<AdminSupervisorsPage />} />
            <Route path="/admin/supervisors/:id" element={<SupervisorLink />} />
            <Route path="/admin/students"    element={<AdminStudentsPage />} />
            <Route path="/admin/committee"   element={<AdminCommitteePage />} />
            <Route path="/admin/terms"       element={<AdminTermsPage />} />
            <Route path="/admin/profile"     element={<StaffProfilePage role="admin" />} />
          </Route>
        </Route>

        <Route path="/404" element={<NotFoundPage />} />
        {/* ════ Legal (عامة لكل الأدوار) ════ */}
        <Route path="/privacy" element={<LegalPage kind="privacy" />} />
        <Route path="/terms"   element={<LegalPage kind="terms" />} />

        <Route path="*" element={<NotFoundPage />} />

      </Routes>
    </>
  )
}
