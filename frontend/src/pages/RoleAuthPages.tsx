/**
 * دخول واستعادة كلمة مرور اللجنة والإدارة.
 * لا يوجد تسجيل ذاتي لأي منهما: الإدارة تنشئ حسابات اللجنة، وحسابات الإدارة من الجامعة.
 */
import { staffAuthApi, type StaffRole } from '../api/staffAuth'
import { useStaffAuth } from '../context/StaffAuthContext'
import { ForgotPasswordView, LoginView, ResetPasswordView } from '../components/auth/AuthViews'

const copy: Record<StaffRole, { note: string; footer: string }> = {
  committee: {
    note:   'عضو جديد؟ حسابك أنشأته الإدارة. عيّن كلمة مرورك أول مرة من «نسيت كلمة المرور؟».',
    footer: 'ليس لديك حساب؟ تواصل مع إدارة الكلية.',
  },
  admin: {
    note:   'الحسابات الإدارية تمنحها الجامعة فقط، ولا يتاح التسجيل الذاتي.',
    footer: 'تواجه مشكلة في الدخول؟ تواصل مع مسؤول تقنية المعلومات.',
  },
}

export function RoleLoginPage({ role }: { role: StaffRole }) {
  const { login } = useStaffAuth(role)
  return (
    <LoginView role={role} idPrefix={`${role}-`} {...copy[role]}
      onLogin={async (email, password, remember) => { await login(email, password, remember) }} />
  )
}

export function RoleForgotPasswordPage({ role }: { role: StaffRole }) {
  return (
    <ForgotPasswordView role={role} emailId={`${role}-forgot-email`}
      title={role === 'committee' ? 'تعيين أو استعادة كلمة المرور' : undefined}
      sendCode={email => staffAuthApi.forgotPassword(role, email)}
      verifyCode={(email, otp) => staffAuthApi.verifyOtp(role, email, otp)} />
  )
}

export function RoleResetPasswordPage({ role }: { role: StaffRole }) {
  return (
    <ResetPasswordView role={role} passwordId={`${role}-reset-pass`} confirmId={`${role}-reset-conf`}
      onReset={payload => staffAuthApi.resetPassword(role, payload)} />
  )
}
