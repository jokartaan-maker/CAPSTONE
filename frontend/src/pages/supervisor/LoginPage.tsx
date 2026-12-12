import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supAuthApi } from '../../api/supervisor/auth'
import { ApiError } from '../../api/client'
import { useSupervisorAuth } from '../../context/SupervisorAuthContext'
import { AuthLayout } from '../../components/layout/AuthLayout'
import { Input, PasswordInput } from '../../components/ui/controls'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Alert'
import '../../pages/student/LoginPage.css'

export function SupervisorLoginPage() {
  const { setSession } = useSupervisorAuth()
  const navigate = useNavigate()

  const [email,      setEmail]      = useState('')
  const [password,   setPassword]   = useState('')
  const [errors,     setErrors]     = useState<Record<string, string>>({})
  const [formError,  setFormError]  = useState('')
  const [submitting, setSubmitting] = useState(false)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrors({}); setFormError('')
    setSubmitting(true)
    try {
      const res = await supAuthApi.login({ email: email.trim().toLowerCase(), password })
      setSession(res.token, res.supervisor)
      navigate('/supervisor/dashboard', { replace: true })
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.errors) setErrors(Object.fromEntries(Object.entries(err.errors).map(([k,v]) => [k, v[0]])))
        else setFormError(err.message)
      } else { setFormError('تعذّر الاتصال بالخادم') }
    } finally { setSubmitting(false) }
  }

  return (
    <AuthLayout
      eyebrow="بوابة المشرف الأكاديمي"
      topLink={<Link to="/" className="auth-back-link">← العودة لاختيار الدور</Link>}
      footer={<>ليس لديك حساب؟ <Link to="/supervisor/register">إنشاء حساب مشرف</Link></>}
    >
      <div className="auth-heading">
        <h1>تسجيل الدخول</h1>
        <p>أدخل بيانات حسابك الأكاديمي للمتابعة.</p>
      </div>

      <form onSubmit={onSubmit} noValidate className="auth-form">
        {formError && <Alert variant="error">{formError}</Alert>}

        <Input id="sup-email" label="البريد الإلكتروني" type="email" required
          placeholder="your@aspu.edu.sy"
          value={email} onChange={e => setEmail(e.target.value)}
          error={errors.email} />

        <PasswordInput id="sup-password" label="كلمة المرور" required
          autoComplete="current-password" placeholder="••••••••"
          value={password} onChange={e => setPassword(e.target.value)}
          error={errors.password} />

        <div className="auth-options-row">
          <span />
          <Link to="/supervisor/forgot-password" className="auth-forgot">نسيت كلمة المرور؟</Link>
        </div>

        <Button type="submit" loading={submitting} className="btn-block">
          ← تسجيل الدخول
        </Button>
      </form>
    </AuthLayout>
  )
}
