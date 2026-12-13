/**
 * دخول واستعادة كلمة مرور اللجنة والإدارة.
 * لا يوجد تسجيل ذاتي لأي منهما: الإدارة تنشئ حسابات اللجنة، وحسابات الإدارة من الجامعة.
 */
import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import './RoleAuthPages.css'
import './student/LoginPage.css'
import './student/ForgotPasswordPage.css'
import './student/ResetPasswordPage.css'
import { AuthLayout } from '../components/layout/AuthLayout'
import { Input, PasswordInput } from '../components/ui/controls'
import { Button } from '../components/ui/Button'
import { Alert } from '../components/ui/Alert'
import { Icon } from '../components/ui/icons'
import './RoleAuthPages.css'
import { staffAuthApi, type StaffRole } from '../api/staffAuth'
import { useStaffAuth } from '../context/StaffAuthContext'
import { ApiError, toFieldErrors } from '../api/client'
import { OtpInput } from './supervisor/ForgotPasswordPage'
import { getStrength, StrengthBar } from './supervisor/ResetPasswordPage'

const roleConfig: Record<StaffRole, { eyebrow: string; intro: string; noticeTitle: string; notice: string; footer: string }> = {
  committee: {
    eyebrow:     'بوابة عضو اللجنة',
    intro:       'راجع مقترحات المشاريع وتابع قرارات الاعتماد والتقييم العلمي.',
    noticeTitle: 'حسابات اللجنة تنشئها الإدارة',
    notice:      'عضو جديد؟ عيّن كلمة مرورك أول مرة من «نسيت كلمة المرور؟» باستخدام بريدك الجامعي.',
    footer:      'ليس لديك حساب؟ تواصل مع إدارة الكلية.',
  },
  admin: {
    eyebrow:     'بوابة مدير النظام',
    intro:       'سجّل الدخول بحسابك المعتمد لإدارة المنصة والصلاحيات الأكاديمية.',
    noticeTitle: 'وصول مخصص لإدارة النظام',
    notice:      'تُمنح الحسابات الإدارية من قِبل الجامعة فقط. ولا يتاح التسجيل الذاتي.',
    footer:      'تواجه مشكلة في الدخول؟ تواصل مع مسؤول تقنية المعلومات.',
  },
}

/** أخطاء الحقول تحت حقولها، وغير ذلك رسالة أعلى النموذج */
function useFormErrors() {
  const [errors,    setErrors]    = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const reset = () => { setErrors({}); setFormError('') }
  const capture = (err: unknown) => {
    if (!(err instanceof ApiError)) { setFormError('تعذّر الاتصال بالخادم'); return }
    const fe = toFieldErrors(err.errors)
    setErrors(fe)
    if (!Object.keys(fe).length) setFormError(err.message)
  }
  return { errors, setErrors, formError, reset, capture }
}

/* ════════════════════ Login ════════════════════ */
export function RoleLoginPage({ role }: { role: StaffRole }) {
  const cfg = roleConfig[role]
  const { login } = useStaffAuth(role)
  const navigate = useNavigate()
  const location = useLocation()
  const { errors, setErrors, formError, reset, capture } = useFormErrors()
  const [email,      setEmail]      = useState('')
  const [password,   setPassword]   = useState('')
  const [remember,   setRemember]   = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    reset()
    const ce: Record<string, string> = {}
    if (!email.trim()) ce.email    = 'البريد الإلكتروني مطلوب'
    if (!password)     ce.password = 'كلمة المرور مطلوبة'
    if (Object.keys(ce).length) { setErrors(ce); return }

    const from = (location.state as { from?: { pathname: string; search: string } } | null)?.from
    setSubmitting(true)
    try {
      await login(email.trim().toLowerCase(), password, remember)
      navigate(from ? from.pathname + from.search : `/${role}/dashboard`, { replace: true })
    } catch (err) {
      capture(err)
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      eyebrow={cfg.eyebrow}
      topLink={<Link to="/" className="auth-back-link">← العودة لاختيار الدور</Link>}
      footer={cfg.footer}
    >
      <div className="auth-heading">
        <h1>مرحباً بعودتك</h1>
        <p>{cfg.intro}</p>
      </div>

      <form className="auth-form" onSubmit={submit} noValidate>
        {formError && <Alert variant="error">{formError}</Alert>}

        <div className="st-note">
          <strong>{cfg.noticeTitle}</strong><br />{cfg.notice}
        </div>

        <Input id={`${role}-email`} label="البريد الإلكتروني الجامعي" type="email" required autoComplete="email"
          placeholder="name@aspu.edu.sy"
          value={email} onChange={e => setEmail(e.target.value)} error={errors.email} />

        <PasswordInput id={`${role}-password`} label="كلمة المرور" required autoComplete="current-password"
          placeholder="••••••••••••"
          value={password} onChange={e => setPassword(e.target.value)} error={errors.password} />

        <div className="auth-options-row">
          <label className="auth-remember">
            <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} />
            تذكّرني
          </label>
          <Link to={`/${role}/forgot-password`} className="auth-forgot">نسيت كلمة المرور؟</Link>
        </div>

        <Button type="submit" loading={submitting} className="btn-block">← تسجيل الدخول</Button>
      </form>
    </AuthLayout>
  )
}

/* ════════════════════ Forgot password (email → OTP) ════════════════════ */
export function RoleForgotPasswordPage({ role }: { role: StaffRole }) {
  const navigate = useNavigate()
  const { errors, setErrors, formError, reset, capture } = useFormErrors()
  const [step,       setStep]       = useState<'email' | 'otp'>('email')
  const [email,      setEmail]      = useState('')
  const [otp,        setOtp]        = useState('')
  const [notice,     setNotice]     = useState('')
  const [submitting, setSubmitting] = useState(false)

  const cleanEmail = email.trim().toLowerCase()
  const otpReady   = otp.replace(/\D/g, '').length === 6

  const run = async (fn: () => Promise<void>) => {
    reset(); setNotice(''); setSubmitting(true)
    try { await fn() } catch (err) { capture(err) } finally { setSubmitting(false) }
  }

  const sendEmail = (e: FormEvent) => {
    e.preventDefault()
    if (!cleanEmail) { setErrors({ email: 'البريد الإلكتروني مطلوب' }); return }
    void run(async () => { await staffAuthApi.forgotPassword(role, cleanEmail); setStep('otp') })
  }
  const resend = () => void run(async () => {
    const res = await staffAuthApi.forgotPassword(role, cleanEmail)
    setOtp(''); setNotice(res.message)
  })
  const verify = (e: FormEvent) => {
    e.preventDefault()
    if (!otpReady) { setErrors({ otp: 'أدخل الرمز المكوّن من 6 أرقام كاملاً' }); return }
    void run(async () => {
      const res = await staffAuthApi.verifyOtp(role, cleanEmail, otp)
      navigate(`/${role}/reset-password`, { state: { resetToken: res.reset_token, email: res.email }, replace: true })
    })
  }

  return (
    <AuthLayout
      topLink={<Link to={`/${role}/login`} className="auth-back-link">← العودة لتسجيل الدخول</Link>}
      eyebrow={step === 'otp' ? 'استعادة الحساب — رمز التحقق' : 'استعادة الحساب'}
    >
      {step === 'email' ? (
        <>
          <div className="auth-heading">
            <h1>{role === 'committee' ? 'تعيين أو استعادة كلمة المرور' : 'نسيت كلمة المرور؟'}</h1>
            <p>أدخل بريدك الجامعي وسنرسل إليك رمز تحقق لتعيين كلمة مرور جديدة.</p>
          </div>
          <form onSubmit={sendEmail} className="auth-form" noValidate>
            {formError && <Alert variant="error">{formError}</Alert>}
            <Input id={`${role}-forgot-email`} label="البريد الإلكتروني الجامعي" type="email" required autoComplete="email"
              placeholder="name@aspu.edu.sy" value={email} onChange={e => setEmail(e.target.value)} error={errors.email} />
            <Button type="submit" loading={submitting} className="btn-block">إرسال رمز التحقق</Button>
            <div className="fp-info-note">
              <Icon name="shield" size={13} style={{ flexShrink: 0, marginTop: 2, opacity: .6 }} />
              <span>لأمان حسابك، ينتهي رمز التحقق بعد 10 دقائق ويمكن استخدامه مرة واحدة فقط.</span>
            </div>
          </form>
        </>
      ) : (
        <>
          <div className="auth-heading">
            <h1>أدخل رمز التحقق</h1>
            <p>
              إذا كان البريد مسجّلاً، أرسلنا رمزاً من 6 أرقام إلى
              <strong style={{ color: 'var(--navy)', margin: '0 4px', direction: 'ltr', display: 'inline-block' }}>{cleanEmail}</strong>
            </p>
          </div>
          <form onSubmit={verify} noValidate>
            {(formError || errors.otp) && <Alert variant="error">{formError || errors.otp}</Alert>}
            {notice && <Alert variant="info">{notice}</Alert>}
            <OtpInput value={otp} onChange={setOtp} disabled={submitting} />
            <div className="otp-hint">الرمز صالح لمدة 10 دقائق.</div>
            <Button type="submit" loading={submitting} className="btn-block" disabled={!otpReady}>تحقق وتابع</Button>
            <div className="otp-actions-row">
              <button type="button" className="btn btn-ghost" style={{ fontSize: 'var(--fs-sm)' }}
                onClick={() => { setStep('email'); setOtp(''); reset(); setNotice('') }}>
                ← تعديل البريد
              </button>
              <button type="button" className="btn btn-ghost" style={{ fontSize: 'var(--fs-sm)', gap: 5 }} onClick={resend} disabled={submitting}>
                <Icon name="refresh" size={14} /> إعادة إرسال الرمز
              </button>
            </div>
          </form>
        </>
      )}
    </AuthLayout>
  )
}

/* ════════════════════ Reset password ════════════════════ */
export function RoleResetPasswordPage({ role }: { role: StaffRole }) {
  const navigate = useNavigate()
  const state    = useLocation().state as { resetToken?: string; email?: string } | null
  const { errors, setErrors, formError, reset, capture } = useFormErrors()
  const [password,   setPassword]   = useState('')
  const [confirm,    setConfirm]    = useState('')
  const [done,       setDone]       = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const shell = (eyebrow: string, children: ReactNode) => (
    <AuthLayout topLink={<Link to={`/${role}/login`} className="auth-back-link">← العودة لتسجيل الدخول</Link>} eyebrow={eyebrow}>
      {children}
    </AuthLayout>
  )

  if (!state?.resetToken || !state.email) {
    return shell('استعادة الحساب', <>
      <div className="auth-heading"><h1>الجلسة غير صالحة</h1></div>
      <Alert variant="error">
        لا يمكن الوصول لهذه الصفحة مباشرة. <Link to={`/${role}/forgot-password`}>ابدأ من صفحة الاستعادة</Link>
      </Alert>
    </>)
  }
  const { resetToken, email } = state

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    reset()
    const ce: Record<string, string> = {}
    if (getStrength(password) < 4 || !/[a-z]/.test(password)) ce.password = 'استخدم 8 أحرف على الأقل مع حرف كبير وحرف صغير ورقم ورمز'
    if (password !== confirm) ce.password_confirmation = 'كلمتا المرور غير متطابقتين'
    if (Object.keys(ce).length) { setErrors(ce); return }
    setSubmitting(true)
    try {
      await staffAuthApi.resetPassword(role, { token: resetToken, email, password, password_confirmation: confirm })
      setDone(true)
    } catch (err) { capture(err) } finally { setSubmitting(false) }
  }

  if (done) {
    return shell('استعادة الحساب — اكتملت',
      <div className="reset-success">
        <div className="success-circle"><Icon name="check" size={22} strokeWidth={2.5} /></div>
        <h2>تم تغيير كلمة المرور</h2>
        <p>أصبح حسابك جاهزاً. سجّل الدخول باستخدام كلمة المرور الجديدة.</p>
        <button className="btn btn-primary btn-block" onClick={() => navigate(`/${role}/login`, { replace: true })}>
          العودة إلى تسجيل الدخول
        </button>
      </div>)
  }

  return shell('استعادة الحساب — كلمة مرور جديدة', <>
    <div className="auth-heading">
      <h1>كلمة مرور جديدة</h1>
      <p>اختر كلمة مرور قوية لحماية حسابك الأكاديمي.</p>
    </div>
    <form onSubmit={submit} className="auth-form" noValidate>
      {formError && <Alert variant="error">{formError}</Alert>}
      <PasswordInput id={`${role}-reset-pass`} label="كلمة المرور الجديدة" required autoComplete="new-password"
        placeholder="••••••••••••" value={password} onChange={e => setPassword(e.target.value)} error={errors.password} />
      {password && <StrengthBar password={password} />}
      <PasswordInput id={`${role}-reset-conf`} label="تأكيد كلمة المرور" required autoComplete="new-password"
        placeholder="••••••••••••" value={confirm} onChange={e => setConfirm(e.target.value)} error={errors.password_confirmation} />
      <Button type="submit" loading={submitting} className="btn-block" style={{ marginTop: 10 }}>حفظ كلمة المرور الجديدة</Button>
    </form>
  </>)
}
