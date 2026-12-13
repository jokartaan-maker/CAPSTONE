import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Spinner } from './ui/Spinner'

/** مسارات تحتاج تسجيل دخول: توجّه إلى /student/login مع حفظ الصفحة المطلوبة. */
export function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Spinner variant="page" label="جارٍ التحقق من الجلسة..." />
  if (!isAuthenticated) {
    return <Navigate to="/student/login" state={{ from: location }} replace />
  }
  return <Outlet />
}

/** مسارات عامة فقط: إذا كان المستخدم مسجّلاً تُحوّله إلى لوحة التحكم. */
export function PublicOnlyRoute() {
  const { isAuthenticated, loading } = useAuth()

  if (loading) return <Spinner variant="page" label="جارٍ التحقق من الجلسة..." />
  if (isAuthenticated) return <Navigate to="/student/dashboard" replace />
  return <Outlet />
}

// ── Supervisor routes ──────────────────────────────────────────

import { useSupervisorAuth } from '../context/SupervisorAuthContext'

/** مسارات المشرف المحمية */
export function ProtectedSupervisorRoute() {
  const { isAuthenticated, loading } = useSupervisorAuth()
  const location = useLocation()

  if (loading) return <Spinner variant="page" label="جارٍ التحقق من الجلسة..." />
  if (!isAuthenticated) {
    return <Navigate to="/supervisor/login" state={{ from: location }} replace />
  }
  return <Outlet />
}

// ── Committee / admin routes ───────────────────────────────────

import { useStaffAuth } from '../context/StaffAuthContext'
import type { StaffRole } from '../api/staffAuth'

/** مسارات اللجنة أو الإدارة المحمية */
export function ProtectedStaffRoute({ role }: { role: StaffRole }) {
  const { isAuthenticated, loading } = useStaffAuth(role)
  const location = useLocation()

  if (loading) return <Spinner variant="page" label="جارٍ التحقق من الجلسة..." />
  if (!isAuthenticated) return <Navigate to={`/${role}/login`} state={{ from: location }} replace />
  return <Outlet />
}

/** دخول واستعادة كلمة مرور اللجنة أو الإدارة */
export function PublicOnlyStaffRoute({ role }: { role: StaffRole }) {
  const { isAuthenticated, loading } = useStaffAuth(role)

  if (loading) return <Spinner variant="page" label="جارٍ التحقق من الجلسة..." />
  if (isAuthenticated) return <Navigate to={`/${role}/dashboard`} replace />
  return <Outlet />
}

/** مسارات عامة للمشرف فقط */
export function PublicOnlySupervisorRoute() {
  const { isAuthenticated, loading } = useSupervisorAuth()

  if (loading) return <Spinner variant="page" label="جارٍ التحقق من الجلسة..." />
  if (isAuthenticated) return <Navigate to="/supervisor/dashboard" replace />
  return <Outlet />
}
