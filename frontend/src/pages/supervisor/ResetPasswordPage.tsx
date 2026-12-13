import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { supAuthApi } from '../../api/supervisor/auth'
import { ApiError, toFieldErrors } from '../../api/client'
import { AuthLayout } from '../../components/layout/AuthLayout'
import { PasswordInput } from '../../components/ui/controls'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Alert'
import '../../pages/student/ResetPasswordPage.css'

export function getStrength(p: string) {
  let s = 0
  if (p.length >= 8)           s++
  if (/[A-Z]/.test(p))         s++
  if (/[0-9]/.test(p))         s++
  if (/[^A-Za-z0-9]/.test(p)) s++
  return s
}

export function StrengthBar({ password }: { password: string }) {
  const score  = getStrength(password)
  const labels = ['', 'ضعيفة', 'مقبولة', 'قوية', 'قوية جداً']
  const colors = ['', 'filled-weak', 'filled-fair', 'filled-good', 'filled-strong']
  const checks = [
    { label:'8 أحرف على الأقل',   ok: password.length >= 8 },
    { label:'حرف كبير (A→Z)',      ok: /[A-Z]/.test(password) },
    { label:'رقم واحد على الأقل', ok: /[0-9]/.test(password) },
    { label:'رمز خاص (@ # ! …)',  ok: /[^A-Za-z0-9]/.test(password) },
  ]
  return (
    <div className="pass-strength">
      <div className="pass-strength-bar-wrap">
        {[0,1,2,3].map(i => (
          <div key={i} className={`pass-strength-seg${i < score ? ` ${colors[score]}` : ''}`} />
        ))}
      </div>
      {password && <div className="pass-strength-label">كلمة مرور {labels[score]}</div>}
      <div className="pass-strength-checks">
        {checks.map((c, i) => (
          <div key={i} className={`psc-item${c.ok?' ok':''}`}>
            <div className="psc-dot" /><span>{c.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function SupervisorResetPasswordPage() {
  const location   = useLocation()
  const navigate   = useNavigate()
  const resetToken = (location.state as { resetToken?: string })?.resetToken ?? ''
  const email      = (location.state as { email?: string })?.email ?? ''

  const [password,   setPassword]   = useState('')
  const [passConf,   setPassConf]   = useState('')
  const [errors,     setErrors]     = useState<Record<string, string>>({})
  const [formError,  setFormError]  = useState('')
  const [success,    setSuccess]    = useState(false)
  const [submitting, setSubmitting] = useState(false)

  if (!resetToken) {
    return (
      <AuthLayout topLink={<Link to="/supervisor/forgot-password" className="auth-back-link">← طلب رمز جديد</Link>}>
        <div className="auth-heading"><h1>الجلسة غير صالحة</h1></div>
        <Alert variant="error">
          لا يمكن الوصول لهذه الصفحة مباشرة.{' '}
          <Link to="/supervisor/forgot-password">ابدأ من صفحة الاستعادة</Link>
        </Alert>
      </AuthLayout>
    )
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrors({}); setFormError('')
    const ce: Record<string,string> = {}
    if (password !== passConf)     ce.password_confirmation = 'كلمة المرور غير مطابقة'
    if (getStrength(password) < 2) ce.password = 'كلمة المرور ضعيفة جداً'
    if (Object.keys(ce).length) { setErrors(ce); return }
    setSubmitting(true)
    try {
      await supAuthApi.resetPassword({ token: resetToken, email, password, password_confirmation: passConf })
      setSuccess(true)
    } catch (err) {
      if (err instanceof ApiError) {
        const fe = toFieldErrors(err.errors)
        setErrors(fe)
        if (!Object.keys(fe).length) setFormError(err.message)
      } else { setFormError('تعذّر الاتصال بالخادم') }
    } finally { setSubmitting(false) }
  }

  return (
    <AuthLayout
      topLink={<Link to="/supervisor/login" className="auth-back-link">← العودة لتسجيل الدخول</Link>}
      eyebrow={success ? 'استعادة حساب المشرف — اكتملت' : 'استعادة حساب المشرف — كلمة مرور جديدة'}
    >
      {success ? (
        <div className="reset-success">
          <div className="success-circle">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            </svg>
          </div>
          <h2>تم تغيير كلمة المرور</h2>
          <p>أصبح حسابك جاهزاً. سجّل الدخول باستخدام كلمة المرور الجديدة.</p>
          <div className="reset-success-safe-note">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0,marginTop:2}}>
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            </svg>
            <div>
              <strong>حسابك آمن</strong><br />
              تم تحديث كلمة المرور وإرسال إشعار أمني إلى بريدك الجامعي.
            </div>
          </div>
          <button className="btn btn-primary btn-block" style={{ marginTop:4 }}
            onClick={() => navigate('/supervisor/login', { replace: true })}>
            العودة إلى تسجيل الدخول
          </button>
        </div>
      ) : (
        <>
          <div className="auth-heading">
            <h1>كلمة مرور جديدة</h1>
            <p>اختر كلمة مرور قوية لحماية حسابك الأكاديمي.</p>
          </div>
          <form onSubmit={onSubmit} className="auth-form" noValidate>
            {formError && <Alert variant="error">{formError}</Alert>}
            <PasswordInput id="sup-reset-pass" label="كلمة المرور الجديدة"
              required autoComplete="new-password" placeholder="••••••••••••"
              value={password} onChange={e => setPassword(e.target.value)}
              error={errors.password} />
            {password.length > 0 && <StrengthBar password={password} />}
            <PasswordInput id="sup-reset-conf" label="تأكيد كلمة المرور"
              required autoComplete="new-password" placeholder="••••••••••••"
              value={passConf} onChange={e => setPassConf(e.target.value)}
              error={errors.password_confirmation} />
            {passConf.length > 0 && password === passConf && (
              <div className="pass-match-note">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
                كلمتا المرور متطابقتان
              </div>
            )}
            <Button type="submit" loading={submitting} className="btn-block" style={{ marginTop:10 }}>
              ✓ حفظ كلمة المرور الجديدة
            </Button>
          </form>
        </>
      )}
    </AuthLayout>
  )
}
