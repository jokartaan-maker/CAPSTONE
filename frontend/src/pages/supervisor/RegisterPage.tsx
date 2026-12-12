import { useState, useEffect, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { supAuthApi, type SupervisorRegisterOptions } from '../../api/supervisor/auth'
import { ApiError, toFieldErrors } from '../../api/client'
import { AuthLayout } from '../../components/layout/AuthLayout'
import { Input, PasswordInput, CustomSelect } from '../../components/ui/controls'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Alert'
import '../../pages/student/RegisterPage.css'

/* ── Fallback defaults لو الـ API ما رجع ── */
const DEFAULT_TITLES = [
  { value: 'professor',           label: 'أستاذ'       },
  { value: 'associate_professor', label: 'أستاذ مشارك' },
  { value: 'assistant_professor', label: 'أستاذ مساعد' },
  { value: 'lecturer',            label: 'مدرّس'        },
]
const DEFAULT_DEPARTMENTS = [
  'هندسة البرمجيات', 'هندسة الحاسوب',
  'نظم المعلومات',   'الذكاء الاصطناعي',
  'الشبكات وأمن المعلومات',
]
const DEFAULT_MAX_TEAMS    = 6
const DEFAULT_MIN_TEAMS    = 1
const DEFAULT_MAX_RESEARCH = 8

/* ── Chip input للتخصصات البحثية ── */
function ChipInput({
  label, placeholder, value, onChange, error, hint,
}: {
  label: string; placeholder: string; value: string[]
  onChange: (v: string[]) => void; error?: string; hint?: string
}) {
  const [input, setInput] = useState('')
  const add = () => {
    const v = input.trim()
    if (v && !value.includes(v) && value.length < DEFAULT_MAX_RESEARCH) {
      onChange([...value, v]); setInput('')
    }
  }
  return (
    <div className="field">
      <label className="field-label">{label}</label>
      <div className={`skills-box${error ? ' has-error' : ''}`}>
        {value.map(t => (
          <span key={t} className="chip">
            {t}
            <button type="button" className="chip-remove"
              onClick={() => onChange(value.filter(x => x !== t))}>×</button>
          </span>
        ))}
        <input className="skills-input-inner"
          placeholder={value.length === 0 ? placeholder : '+ إضافة'}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add() } }} />
      </div>
      {error && <span className="field-error">{error}</span>}
      {hint  && <span className="field-hint">{hint}</span>}
    </div>
  )
}

/* ══════════════════════════════════════
   Main Page
══════════════════════════════════════ */
export function SupervisorRegisterPage() {

  /* ── Options من API ── */
  const [options, setOptions] = useState<SupervisorRegisterOptions | null>(null)

  useEffect(() => {
    void supAuthApi.registerOptions()
      .then(setOptions)
      .catch(() => null) // fallback للـ defaults لو فشل
  }, [])

  /* ── computed من options أو defaults ── */
  const academicTitles = options?.academic_titles ?? DEFAULT_TITLES
  const departments    = options?.departments     ?? DEFAULT_DEPARTMENTS
  const maxTeams       = options?.max_teams       ?? DEFAULT_MAX_TEAMS
  const minTeams       = options?.min_teams       ?? DEFAULT_MIN_TEAMS
  const maxResearch    = options?.max_research_interests ?? DEFAULT_MAX_RESEARCH

  const [name,           setName]           = useState('')
  const [email,          setEmail]          = useState('')
  const [employeeNumber, setEmployeeNumber] = useState('')
  const [phone,          setPhone]          = useState('')
  const [academicTitle,  setAcademicTitle]  = useState('')
  const [department,     setDepartment]     = useState('')
  const [specialization, setSpecialization] = useState('')
  const [interests,      setInterests]      = useState<string[]>([])
  const [selectedMaxTeams, setSelectedMaxTeams] = useState('3')
  const [password,       setPassword]       = useState('')
  const [passConf,       setPassConf]       = useState('')
  const [terms,          setTerms]          = useState(false)

  const [errors,     setErrors]     = useState<Record<string, string>>({})
  const [formError,  setFormError]  = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [success,    setSuccess]    = useState(false)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrors({}); setFormError('')

    const ce: Record<string, string> = {}
    if (!name.trim())           ce.name                  = 'الاسم الكامل مطلوب'
    if (!email.trim())          ce.email                 = 'البريد الإلكتروني مطلوب'
    if (!employeeNumber.trim()) ce.employee_number       = 'الرقم الوظيفي مطلوب'
    if (!academicTitle)         ce.academic_title        = 'اللقب العلمي مطلوب'
    if (!department)            ce.department            = 'القسم مطلوب'
    if (!specialization.trim()) ce.specialization        = 'التخصص الرئيسي مطلوب'
    if (!password)              ce.password              = 'كلمة المرور مطلوبة'
    if (password !== passConf)  ce.password_confirmation = 'تأكيد كلمة المرور غير مطابق'
    if (!terms)                 ce.terms                 = 'يجب الموافقة على الشروط'

    if (Object.keys(ce).length) { setErrors(ce); return }

    setSubmitting(true)
    try {
      await supAuthApi.register({
        name:                  name.trim(),
        email:                 email.trim().toLowerCase(),
        employee_number:       employeeNumber.trim().toUpperCase(),
        phone:                 phone.trim() || undefined,
        academic_title:        academicTitle,
        department,
        specialization:        specialization.trim(),
        research_interests:    interests,
        max_teams:             Number(selectedMaxTeams),
        password,
        password_confirmation: passConf,
        terms: true,
      })
      setSuccess(true)
    } catch (err) {
      if (err instanceof ApiError) {
        const fe = toFieldErrors(err.errors)
        setErrors(fe)
        if (!Object.keys(fe).length) setFormError(err.message)
      } else { setFormError('تعذّر الاتصال بالخادم') }
    } finally { setSubmitting(false) }
  }

  /* ── Success ── */
  if (success) {
    return (
      <AuthLayout
        topLink={<Link to="/supervisor/login" className="auth-back-link">← تسجيل الدخول</Link>}
        eyebrow="تسجيل مشرف جديد"
      >
        <div className="reset-success">
          <div className="success-circle">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </div>
          <h2>طلبك قيد المراجعة</h2>
          <p>
            تم إرسال طلب تسجيلك بنجاح. سيراجعه مسؤول النظام ويُفعّل حسابك خلال يوم عمل.
          </p>
          <div className="reset-success-safe-note">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
              style={{ flexShrink:0, marginTop:2 }}>
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="16" x2="12" y2="12"/>
              <line x1="12" y1="8" x2="12.01" y2="8"/>
            </svg>
            <div>
              <strong>ملاحظة</strong><br />
              لن تتمكن من تسجيل الدخول حتى يتم اعتماد حسابك من قِبل الإدارة.
            </div>
          </div>
          <Link to="/supervisor/login" className="btn btn-primary btn-block">
            العودة لتسجيل الدخول
          </Link>
        </div>
      </AuthLayout>
    )
  }

  /* ── Form ── */
  return (
    <AuthLayout
      topLink={
        <div>
          <Link to="/" className="auth-back-link">← العودة لاختيار الدور</Link>
          <div className="auth-breadcrumb" style={{ marginTop: 3 }}>
            <Link to="/supervisor/login">تسجيل الدخول</Link>
            <span className="auth-breadcrumb-sep">/</span>
            <span style={{ color: 'var(--text-light)' }}>إنشاء حساب مشرف</span>
          </div>
        </div>
      }
      eyebrow="بوابة المشرف الأكاديمي"
      footer={<>لديك حساب؟ <Link to="/supervisor/login">تسجيل الدخول</Link></>}
    >
      <div className="auth-heading">
        <h1>إنشاء حساب مشرف</h1>
        <p>سيتم مراجعة طلبك من قِبل إدارة القسم قبل تفعيل حسابك.</p>
      </div>

      <form onSubmit={onSubmit} noValidate>
        {formError && <Alert variant="error">{formError}</Alert>}

        {/* البيانات الشخصية */}
        <div className="form-section-title">البيانات الشخصية</div>

        <Input id="sup-reg-name" label="الاسم الكامل" required
          placeholder="د. محمد أحمد"
          value={name} onChange={e => setName(e.target.value)}
          error={errors.name} />

        <div className="form-grid-2">
          <Input id="sup-reg-email" label="البريد الإلكتروني" type="email" required
            placeholder="m.ahmad@aspu.edu.sy" autoComplete="off"
            value={email} onChange={e => setEmail(e.target.value)}
            error={errors.email} />
          <Input id="sup-reg-emp" label="الرقم الوظيفي" required
            placeholder="EMP-0248"
            value={employeeNumber} onChange={e => setEmployeeNumber(e.target.value)}
            error={errors.employee_number} />
        </div>

        <Input id="sup-reg-phone" label="رقم الهاتف" inputMode="tel"
          placeholder="09xxxxxxxx"
          value={phone} onChange={e => setPhone(e.target.value)}
          error={errors.phone} />

        {/* البيانات الأكاديمية */}
        <div className="form-section-title">البيانات الأكاديمية</div>

        <div className="form-grid-2">
          <CustomSelect id="sup-reg-title" label="اللقب العلمي" required
            value={academicTitle} onChange={setAcademicTitle}
            options={academicTitles} error={errors.academic_title} />
          <CustomSelect id="sup-reg-dept" label="القسم" required
            value={department} onChange={setDepartment}
            options={departments.map(d => ({ value: d, label: d }))}
            error={errors.department} />
        </div>

        <Input id="sup-reg-spec" label="التخصص الرئيسي" required
          placeholder="هندسة البرمجيات ونظم المعلومات"
          value={specialization} onChange={e => setSpecialization(e.target.value)}
          error={errors.specialization} />

        <ChipInput
          label="التخصصات البحثية"
          placeholder="مثال: تعلم الآلة، هندسة المتطلبات..."
          value={interests} onChange={setInterests}
          hint={`اضغط Enter بعد كل تخصص (حتى ${maxResearch})`}
          error={errors.research_interests}
        />

        <CustomSelect id="sup-reg-maxteams"
          label="الطاقة الاستيعابية (عدد الفرق)" required
          value={selectedMaxTeams} onChange={setSelectedMaxTeams}
          options={Array.from({ length: maxTeams - minTeams + 1 }, (_, i) => i + minTeams)
            .map(n => ({ value: String(n), label: `${n} ${n === 1 ? 'فريق' : 'فرق'}` }))}
          error={errors.max_teams}
        />

        {/* كلمة المرور */}
        <div className="form-section-title">كلمة المرور</div>

        <PasswordInput id="sup-reg-pass" label="كلمة المرور" required
          autoComplete="new-password" placeholder="••••••••"
          hint="8 أحرف: حرف كبير + صغير + رقم + رمز"
          value={password} onChange={e => setPassword(e.target.value)}
          error={errors.password} />

        <PasswordInput id="sup-reg-conf" label="تأكيد كلمة المرور" required
          autoComplete="new-password" placeholder="••••••••"
          value={passConf} onChange={e => setPassConf(e.target.value)}
          error={errors.password_confirmation} />

        {/* الموافقة */}
        <div className="checkbox-wrap">
          <label className="checkbox-label">
            <input type="checkbox" checked={terms}
              onChange={e => setTerms(e.target.checked)} />
            أوافق على <a href="/terms" target="_blank" rel="noreferrer" className="legal-link">شروط الاستخدام</a> و<a href="/privacy" target="_blank" rel="noreferrer" className="legal-link">سياسة الخصوصية</a> لمنصة Capstone
          </label>
          {errors.terms && <span className="checkbox-error">{errors.terms}</span>}
        </div>

        <Button type="submit" loading={submitting} className="btn-block">
          إرسال طلب التسجيل
        </Button>
      </form>
    </AuthLayout>
  )
}
