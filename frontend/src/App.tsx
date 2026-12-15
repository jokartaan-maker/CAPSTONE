import { lazy, Suspense, type ComponentType } from 'react'
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import {
  ProtectedRoute, PublicOnlyRoute, ProtectedSupervisorRoute, PublicOnlySupervisorRoute,
  ProtectedStaffRoute, PublicOnlyStaffRoute,
} from './components/ProtectedRoute'
import { ErrorBoundary } from './components/ErrorBoundary'
import { usePortalRole } from './components/auth/roles'
import { UnsavedGuard } from './components/UnsavedGuard'
import { PageProgress } from './components/ui/PageProgress'
import { Spinner } from './components/ui/Spinner'
import { usePageMeta } from './lib/pageMeta'

/* ── صفحات الدخول: تُحمَّل مباشرة حتى تعمل حركة فتح البوابة من الصفحة الأولى ── */
import { RoleSelectionPage }  from './pages/RoleSelectionPage'
import { RoleLoginPage, RoleForgotPasswordPage, RoleResetPasswordPage } from './pages/RoleAuthPages'
import { LoginPage }          from './pages/student/LoginPage'
import { RegisterPage }       from './pages/student/RegisterPage'
import { ForgotPasswordPage } from './pages/student/ForgotPasswordPage'
import { ResetPasswordPage }  from './pages/student/ResetPasswordPage'
import { SupervisorLoginPage }          from './pages/supervisor/LoginPage'
import { SupervisorRegisterPage }       from './pages/supervisor/RegisterPage'
import { SupervisorForgotPasswordPage } from './pages/supervisor/ForgotPasswordPage'
import { SupervisorResetPasswordPage }  from './pages/supervisor/ResetPasswordPage'
import { NotFoundPage }       from './pages/NotFoundPage'

/* ── كل بوابة ملف واحد يُحمَّل عند دخولها فقط، والتنقل داخلها فوري ── */
function portal<M extends object>(load: () => Promise<M>) {
  return <K extends keyof M>(name: K) =>
    lazy(() => load().then(m => ({ default: m[name] as ComponentType }))) as unknown as M[K]
}
const student    = portal(() => import('./portals/student'))
const supervisor = portal(() => import('./portals/supervisor'))
const committee  = portal(() => import('./portals/committee'))
const admin      = portal(() => import('./portals/admin'))
const LegalPage  = portal(() => import('./pages/LegalPage'))('LegalPage')

const StudentLayout       = student('DashboardLayout')
const DashboardPage       = student('DashboardPage')
const AccountPage         = student('AccountPage')
const IdeasPage           = student('IdeasPage')
const IdeaDetailPage      = student('IdeaDetailPage')
const MyIdeasPage         = student('MyIdeasPage')
const ExploreTeamsPage    = student('ExploreTeamsPage')
const MyTeamPage          = student('MyTeamPage')
const JoinRequestsPage    = student('JoinRequestsPage')
const TeamTasksPage       = student('TeamTasksPage')
const ReportsPage         = student('ReportsPage')
const SupervisorNotesPage = student('SupervisorNotesPage')
const CalendarPage        = student('CalendarPage')
const FinalGradePage      = student('FinalGradePage')

const SupervisorLayout          = supervisor('SupervisorLayout')
const SupervisorDashboardPage   = supervisor('SupervisorDashboardPage')
const SupervisorTeamsPage       = supervisor('SupervisorTeamsPage')
const SupervisorTeamDetailPage  = supervisor('SupervisorTeamDetailPage')
const SupervisorSubmissionsPage = supervisor('SupervisorSubmissionsPage')
const SupNotesPage              = supervisor('SupervisorNotesPage')
const SupervisorProfilePage     = supervisor('SupervisorProfilePage')
const SupervisorTeamTasksPage   = supervisor('SupervisorTeamTasksPage')
const SupervisorCalendarPage    = supervisor('SupervisorCalendarPage')

const CommitteeLayout             = committee('StaffLayout')
const CommitteeProfilePage        = committee('StaffProfilePage')
const CommitteeDashboardPage      = committee('CommitteeDashboardPage')
const CommitteeIdeasPage          = committee('CommitteeIdeasPage')
const CommitteeIdeaDetailPage     = committee('CommitteeIdeaDetailPage')
const CommitteeEvaluationsPage    = committee('CommitteeEvaluationsPage')
const CommitteeEvaluationTeamPage = committee('CommitteeEvaluationTeamPage')
const CommitteeDeadlinesPage      = committee('CommitteeDeadlinesPage')

const AdminLayout          = admin('StaffLayout')
const AdminProfilePage     = admin('StaffProfilePage')
const AdminDashboardPage   = admin('AdminDashboardPage')
const AdminSupervisorsPage = admin('AdminSupervisorsPage')
const AdminStudentsPage    = admin('AdminStudentsPage')
const AdminCommitteePage   = admin('AdminCommitteePage')
const AdminTermsPage       = admin('AdminTermsPage')
const AdminStatisticsPage  = admin('AdminStatisticsPage')

/** إشعارات الخادم تفتح /admin/supervisors/{id}، والتفاصيل عندنا نافذة فوق القائمة */
function SupervisorLink() {
  return <Navigate to={`/admin/supervisors?id=${useParams().id}`} replace />
}

export function App() {
  usePortalRole()
  usePageMeta()
  const { pathname } = useLocation()
  return (
    <>
      <PageProgress />
      <UnsavedGuard />
      <ErrorBoundary full resetKey={pathname}>
      <Suspense fallback={<Spinner variant="page" />}>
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
          <Route element={<StudentLayout />}>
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
          <Route element={<CommitteeLayout role="committee" />}>
            <Route path="/committee/dashboard"           element={<CommitteeDashboardPage />} />
            <Route path="/committee/ideas"               element={<CommitteeIdeasPage />} />
            <Route path="/committee/ideas/:id"           element={<CommitteeIdeaDetailPage />} />
            <Route path="/committee/evaluations"         element={<CommitteeEvaluationsPage />} />
            <Route path="/committee/evaluations/:teamId" element={<CommitteeEvaluationTeamPage />} />
            <Route path="/committee/deadlines"           element={<CommitteeDeadlinesPage />} />
            <Route path="/committee/profile"             element={<CommitteeProfilePage role="committee" />} />
          </Route>
        </Route>

        {/* ════ Admin protected ════ */}
        <Route element={<ProtectedStaffRoute role="admin" />}>
          <Route element={<AdminLayout role="admin" />}>
            <Route path="/admin/dashboard"   element={<AdminDashboardPage />} />
            <Route path="/admin/statistics"  element={<AdminStatisticsPage />} />
            <Route path="/admin/supervisors" element={<AdminSupervisorsPage />} />
            <Route path="/admin/supervisors/:id" element={<SupervisorLink />} />
            <Route path="/admin/students"    element={<AdminStudentsPage />} />
            <Route path="/admin/committee"   element={<AdminCommitteePage />} />
            <Route path="/admin/terms"       element={<AdminTermsPage />} />
            <Route path="/admin/profile"     element={<AdminProfilePage role="admin" />} />
          </Route>
        </Route>

        <Route path="/404" element={<NotFoundPage />} />
        {/* ════ Legal (عامة لكل الأدوار) ════ */}
        <Route path="/privacy" element={<LegalPage kind="privacy" />} />
        <Route path="/terms"   element={<LegalPage kind="terms" />} />

        <Route path="*" element={<NotFoundPage />} />

      </Routes>
      </Suspense>
      </ErrorBoundary>
    </>
  )
}
