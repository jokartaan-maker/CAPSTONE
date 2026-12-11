import { Route, Routes } from 'react-router-dom'
import { ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute'
import { DashboardLayout } from './components/layout/DashboardLayout'
import { PageProgress } from './components/ui/PageProgress'

/* Auth pages */
import { LoginPage }         from './pages/student/LoginPage'
import { RegisterPage }      from './pages/student/RegisterPage'
import { ForgotPasswordPage }from './pages/student/ForgotPasswordPage'
import { ResetPasswordPage } from './pages/student/ResetPasswordPage'
import { RoleSelectionPage } from './pages/RoleSelectionPage'
import { RoleLoginPage, RoleRegisterPage } from './pages/RoleAuthPages'

/* Dashboard pages */
import { DashboardPage }    from './pages/student/DashboardPage'
import { AccountPage }      from './pages/student/AccountPage'
import { IdeasPage }        from './pages/student/IdeasPage'
import { IdeaDetailPage }   from './pages/student/IdeaDetailPage'
import { MyIdeasPage }      from './pages/student/MyIdeasPage'
import { ExploreTeamsPage } from './pages/student/ExploreTeamsPage'
import { MyTeamPage }       from './pages/student/MyTeamPage'
import { JoinRequestsPage } from './pages/student/JoinRequestsPage'
import { TeamTasksPage }    from './pages/student/TeamTasksPage'
import { ReportsPage }      from './pages/student/ReportsPage'

import { NotFoundPage } from './pages/NotFoundPage'

export function App() {
  return (
    <>
      <PageProgress />
      <Routes>

        <Route path="/" element={<RoleSelectionPage />} />

        {/* Public only (guests) */}
        <Route element={<PublicOnlyRoute />}>
          <Route path="/student/login"           element={<LoginPage />} />
          <Route path="/student/register"        element={<RegisterPage />} />
          <Route path="/student/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/student/reset-password"  element={<ResetPasswordPage />} />

          <Route path="/supervisor/login"    element={<RoleLoginPage    role="supervisor" />} />
          <Route path="/committee/login"     element={<RoleLoginPage    role="committee"  />} />
          <Route path="/admin/login"         element={<RoleLoginPage    role="admin"      />} />
          <Route path="/supervisor/register" element={<RoleRegisterPage role="supervisor" />} />
          <Route path="/committee/register"  element={<RoleRegisterPage role="committee"  />} />
        </Route>

        {/* Protected (authenticated student) */}
        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path="/student/dashboard"        element={<DashboardPage />} />
            <Route path="/student/ideas"            element={<IdeasPage />} />
            <Route path="/student/ideas/:id"        element={<IdeaDetailPage />} />
            <Route path="/student/my-ideas"         element={<MyIdeasPage />} />
            <Route path="/student/teams/explore"    element={<ExploreTeamsPage />} />
            <Route path="/student/my-team"          element={<MyTeamPage />} />
            <Route path="/student/join-requests"    element={<JoinRequestsPage />} />
            <Route path="/student/team/tasks"       element={<TeamTasksPage />} />
            <Route path="/student/reports"          element={<ReportsPage />} />
            <Route path="/student/reports/:id"      element={<ReportsPage />} />
            <Route path="/student/account"          element={<AccountPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />

      </Routes>
    </>
  )
}
