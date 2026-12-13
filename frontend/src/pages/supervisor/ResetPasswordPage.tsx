import { supAuthApi } from '../../api/supervisor/auth'
import { ResetPasswordView } from '../../components/auth/AuthViews'

export function SupervisorResetPasswordPage() {
  return <ResetPasswordView role="supervisor" passwordId="sup-reset-pass" confirmId="sup-reset-conf" onReset={supAuthApi.resetPassword} />
}
