/**
 * صفحات الحساب المشتركة بين الأدوار الأربعة: الدخول، طلب الرمز، كلمة مرور جديدة.
 * كل صفحة دور تمرّر طلباتها فقط.
 */
import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AuthLayout } from '../layout/AuthLayout'
import { Input, PasswordInput } from '../ui/controls'
import { Button } from '../ui/Button'
import { Alert } from '../ui/Alert'
import { Icon } from '../ui/icons'
import { ROLES, type RoleKey } from './roles'
import { PasswordRules, passwordErrors } from './PasswordRules'
import { useAuthForm } from './useAuthForm'

const cleanEmail = (v: string) => v.trim().toLowerCase()

export function AuthHeading({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="auth-heading"><h1>{title}</h1>{children && <p>{children}</p>}</div>
}

/* ════════════════════ الدخول ════════════════════ */
export function LoginView({ role, idPrefix = '', note, footer, onLogin }: {
  role:         RoleKey
  idPrefix?:    string
  note?:        ReactNode
  footer:       ReactNode
  onLogin:      (email: string, password: string, remember: boolean) => Promise<void>
}) {
  const navigate = useNavigate()
  const from = (useLocation().state as { from?: { pathname: string; search?: string } } | null)?.from
  const { formRef, errors, setErrors, formError, submitting, reset, run } = useAuthForm()
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const ce: Record<string, string> = {}
    if (!email.trim()) ce.email    = 'البريد الإلكتروني مطلوب'
    if (!password)     ce.password = 'كلمة المرور مطلوبة'
    if (Object.keys(ce).length) { reset(); setErrors(ce); return }
    void run(async () => {
      await onLogin(cleanEmail(email), password, remember)
      navigate(from ? from.pathname + (from.search ?? '') : `/${role}/dashboard`, { replace: true })
    })
  }

  return (
    <AuthLayout role={role} back={{ to: '/', label: 'كل الأدوار' }} footer={footer}>
      <AuthHeading title="تسجيل الدخول">{ROLES[role].loginIntro}</AuthHeading>

      <form ref={formRef} onSubmit={submit} noValidate>
        {formError && <Alert variant="error">{formError}</Alert>}

        <Input id={`${idPrefix}email`} label="البريد الإلكتروني الجامعي" type="email" required autoComplete="email"
          placeholder="name@aspu.edu.sy"
          value={email} onChange={e => setEmail(e.target.value)} error={errors.email} />

        <PasswordInput id={`${idPrefix}password`} label="كلمة المرور" required autoComplete="current-password"
          placeholder="••••••••"
          value={password} onChange={e => setPassword(e.target.value)} error={errors.password} />

        <div className="auth-options">
          <label className="auth-check">
            <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} />
            تذكّرني
          </label>
          <Link to={`/${role}/forgot-password`}>نسيت كلمة المرور؟</Link>
        </div>

        <Button type="submit" loading={submitting} className="btn-block">
          تسجيل الدخول <Icon name="arrowL" size={16} />
        </Button>

        {note && <div className="auth-note"><Icon name="info" size={16} /><span>{note}</span></div>}
      </form>
    </AuthLayout>
  )
}

/* ════════════════════ رمز التحقق: 6 خانات ════════════════════ */
function OtpInput({ value, onChange, disabled }: { value: string; onChange: (v: string) => void; disabled?: boolean }) {
  const inputs = useRef<(HTMLInputElement | null)[]>([])
  const digits = Array.from({ length: 6 }, (_, i) => value[i] ?? '')
  const focus  = (i: number) => inputs.current[i]?.focus()
  const put    = (i: number, d: string) => onChange(digits.map((v, idx) => (idx === i ? d : v)).join(''))

  useEffect(() => { focus(0) }, [])

  const onCell = (i: number, raw: string) => {
    const d = raw.replace(/\D/g, '').slice(-1)
    put(i, d)
    if (d && i < 5) setTimeout(() => focus(i + 1), 0)
  }
  // الخانات من اليسار لليمين
  const onKey = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      e.preventDefault()
      if (digits[i]) put(i, '')
      else if (i > 0) { put(i - 1, ''); focus(i - 1) }
    } else if (e.key === 'ArrowLeft' && i > 0) focus(i - 1)
    else if (e.key === 'ArrowRight' && i < 5) focus(i + 1)
  }
  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault()
    const code = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    onChange(code)
    setTimeout(() => focus(Math.min(code.length, 5)), 0)
  }

  return (
    <div className="otp-row" role="group" aria-label="رمز التحقق">
      {digits.map((d, i) => (
        <input key={i} ref={el => { inputs.current[i] = el }}
          type="text" inputMode="numeric" maxLength={1} autoComplete={i === 0 ? 'one-time-code' : 'off'}
          aria-label={`الرقم ${i + 1}`} value={d} disabled={disabled}
          onChange={e => onCell(i, e.target.value)} onKeyDown={e => onKey(i, e)} onPaste={onPaste}
          onFocus={e => e.target.select()} className={`otp-cell${d ? ' filled' : ''}`} />
      ))}
    </div>
  )
}

/* ════════════════════ نسيت كلمة المرور ════════════════════ */
const RESEND_AFTER = 60 // ثانية، كما يفرضها الخادم بين رمزين

export function ForgotPasswordView({ role, emailId, title = 'نسيت كلمة المرور؟', sendCode, verifyCode }: {
  role:       RoleKey
  emailId:    string
  title?:     string
  sendCode:   (email: string) => Promise<{ message: string }>
  verifyCode: (email: string, otp: string) => Promise<{ reset_token: string; email: string }>
}) {
  const navigate = useNavigate()
  const { formRef, errors, setErrors, formError, submitting, reset, run } = useAuthForm()
  const [step,   setStep]   = useState<'email' | 'otp'>('email')
  const [email,  setEmail]  = useState('')
  const [otp,    setOtp]    = useState('')
  const [notice, setNotice] = useState('')
  const [wait,   setWait]   = useState(0)

  useEffect(() => {
    if (wait <= 0) return
    const t = setTimeout(() => setWait(w => w - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])

  const address = cleanEmail(email)
  const ready   = otp.replace(/\D/g, '').length === 6

  const send = (e: FormEvent) => {
    e.preventDefault()
    if (!address) { reset(); setErrors({ email: 'البريد الإلكتروني مطلوب' }); return }
    void run(async () => { await sendCode(address); setStep('otp'); setWait(RESEND_AFTER) })
  }
  const resend = () => {
    setNotice('')
    void run(async () => { const r = await sendCode(address); setOtp(''); setNotice(r.message); setWait(RESEND_AFTER) })
  }
  const verify = (e: FormEvent) => {
    e.preventDefault()
    if (!ready) return
    setNotice('')
    void run(async () => {
      const r = await verifyCode(address, otp)
      navigate(`/${role}/reset-password`, { state: { resetToken: r.reset_token, email: r.email }, replace: true })
    })
  }
  const otpError = formError || errors.otp || errors.email

  return (
    <AuthLayout role={role} back={{ to: `/${role}/login`, label: 'تسجيل الدخول' }}>
      {step === 'email' ? (
        <>
          <AuthHeading title={title}>أدخل بريدك الجامعي وسنرسل إليك رمزاً لتعيين كلمة مرور جديدة.</AuthHeading>
          <form ref={formRef} onSubmit={send} noValidate>
            {formError && <Alert variant="error">{formError}</Alert>}
            <Input id={emailId} label="البريد الإلكتروني الجامعي" type="email" required autoComplete="email"
              placeholder="name@aspu.edu.sy" value={email} onChange={e => setEmail(e.target.value)} error={errors.email} />
            <Button type="submit" loading={submitting} className="btn-block">إرسال الرمز</Button>
          </form>
        </>
      ) : (
        <>
          <AuthHeading title="أدخل رمز التحقق">
            إذا كان البريد <bdi>{address}</bdi> مسجّلاً فستصلك رسالة فيها رمز من 6 أرقام، صالح لمدة 10 دقائق.
          </AuthHeading>
          <form ref={formRef} onSubmit={verify} noValidate>
            {otpError && <Alert variant="error">{otpError}</Alert>}
            {notice && <Alert variant="info">{notice}</Alert>}
            <OtpInput value={otp} onChange={setOtp} disabled={submitting} />
            <Button type="submit" loading={submitting} className="btn-block" disabled={!ready}>تحقق وتابع</Button>
            <div className="otp-actions">
              <button type="button" onClick={() => { setStep('email'); setOtp(''); setNotice(''); reset() }}>تعديل البريد</button>
              <button type="button" onClick={resend} disabled={submitting || wait > 0}>
                {wait > 0 ? `إعادة الإرسال بعد ${wait} ث` : 'إعادة إرسال الرمز'}
              </button>
            </div>
          </form>
        </>
      )}
    </AuthLayout>
  )
}

/* ════════════════════ كلمة مرور جديدة ════════════════════ */
export function AuthSuccess({ title, children, action }: { title: string; children: ReactNode; action: { to: string; label: string } }) {
  return (
    <div className="auth-success" role="status">
      <span className="auth-success-mark"><Icon name="check" size={26} strokeWidth={2.6} /></span>
      <h1>{title}</h1>
      <p>{children}</p>
      <Link to={action.to} replace className="btn btn-primary btn-block">{action.label}</Link>
    </div>
  )
}

export function ResetPasswordView({ role, passwordId, confirmId, onReset }: {
  role:       RoleKey
  passwordId: string
  confirmId:  string
  onReset:    (p: { token: string; email: string; password: string; password_confirmation: string }) => Promise<unknown>
}) {
  const state = useLocation().state as { resetToken?: string; email?: string } | null
  const token = state?.resetToken
  const email = state?.email
  const { formRef, errors, setErrors, formError, submitting, reset, run } = useAuthForm()
  const [password, setPassword] = useState('')
  const [confirm,  setConfirm]  = useState('')
  const [done,     setDone]     = useState(false)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!token || !email) return
    const ce = passwordErrors(password, confirm)
    if (Object.keys(ce).length) { reset(); setErrors(ce); return }
    void run(async () => {
      await onReset({ token, email, password, password_confirmation: confirm })
      setDone(true)
    })
  }

  let body: ReactNode
  if (!token || !email) {
    body = <>
      <AuthHeading title="اطلب رمزاً جديداً">لا توجد جلسة استعادة مفتوحة. ابدأ بطلب رمز على بريدك الجامعي.</AuthHeading>
      <Link to={`/${role}/forgot-password`} className="btn btn-primary btn-block">طلب رمز جديد</Link>
    </>
  } else if (done) {
    body = (
      <AuthSuccess title="تم تغيير كلمة المرور" action={{ to: `/${role}/login`, label: 'تسجيل الدخول' }}>
        استخدم كلمة المرور الجديدة في دخولك القادم.
      </AuthSuccess>
    )
  } else {
    body = <>
      <AuthHeading title="كلمة مرور جديدة">اختر كلمة مرور لا تستخدمها في مواقع أخرى.</AuthHeading>
      <form ref={formRef} onSubmit={submit} noValidate>
        {formError && <Alert variant="error">{formError}</Alert>}
        <PasswordInput id={passwordId} label="كلمة المرور الجديدة" required autoComplete="new-password" placeholder="••••••••"
          value={password} onChange={e => setPassword(e.target.value)} error={errors.password} />
        <PasswordRules password={password} />
        <PasswordInput id={confirmId} label="تأكيد كلمة المرور" required autoComplete="new-password" placeholder="••••••••"
          value={confirm} onChange={e => setConfirm(e.target.value)} error={errors.password_confirmation} />
        <Button type="submit" loading={submitting} className="btn-block">حفظ كلمة المرور</Button>
      </form>
    </>
  }

  return <AuthLayout role={role} back={{ to: `/${role}/login`, label: 'تسجيل الدخول' }}>{body}</AuthLayout>
}
