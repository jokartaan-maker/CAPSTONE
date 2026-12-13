import { authApi } from '../../api/auth'
import { ForgotPasswordView } from '../../components/auth/AuthViews'

export function ForgotPasswordPage() {
  return (
    <ForgotPasswordView role="student" emailId="email"
      sendCode={email => authApi.forgotPassword({ email })}
      verifyCode={(email, otp) => authApi.verifyOtp({ email, otp })} />
  )
}
