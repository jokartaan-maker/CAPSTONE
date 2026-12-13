import { supAuthApi } from '../../api/supervisor/auth'
import { ForgotPasswordView } from '../../components/auth/AuthViews'

export function SupervisorForgotPasswordPage() {
  return (
    <ForgotPasswordView role="supervisor" emailId="sup-forgot-email"
      sendCode={email => supAuthApi.forgotPassword({ email })}
      verifyCode={(email, otp) => supAuthApi.verifyOtp({ email, otp })} />
  )
}
