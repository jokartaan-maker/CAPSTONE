import { Route, Routes } from 'react-router-dom'
import { ProtectedRoute, PublicOnlyRoute, ProtectedSupervisorRoute, PublicOnlySupervisorRoute } from './components/ProtectedRoute'
import { DashboardLayout } from './components/layout/DashboardLayout'
import { SupervisorLayout } from './components/layout/SupervisorLayout'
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

/* ── Shared ── */
import { NotFoundPage }     from './pages/NotFoundPage'
import { LegalPage }        from './pages/LegalPage'
import { RoleSelectionPage }from './pages/RoleSelectionPage'
import { RoleLoginPage, RoleRegisterPage } from './pages/RoleAuthPages'

export function App() {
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

          <Route path="/committee/login"     element={<RoleLoginPage    role="committee"  />} />
          <Route path="/admin/login"         element={<RoleLoginPage    role="admin"      />} />
          <Route path="/committee/register"  element={<RoleRegisterPage role="committee"  />} />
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

        <Route path="/404" element={<NotFoundPage />} />
        {/* ════ Legal (عامة لكل الأدوار) ════ */}
        <Route path="/privacy" element={<LegalPage kind="privacy" />} />
        <Route path="/terms"   element={<LegalPage kind="terms" />} />

        <Route path="*" element={<NotFoundPage />} />

      </Routes>
    </>
  )
}
