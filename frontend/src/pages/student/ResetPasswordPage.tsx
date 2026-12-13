import { authApi } from '../../api/auth'
import { ResetPasswordView } from '../../components/auth/AuthViews'

export function ResetPasswordPage() {
  return <ResetPasswordView role="student" passwordId="password" confirmId="password_conf" onReset={authApi.resetPassword} />
}
