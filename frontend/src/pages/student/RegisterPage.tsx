import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import './RegisterPage.css'
import { authApi } from '../../api/auth'
import { useAuth } from '../../context/AuthContext'
import { AuthLayout } from '../../components/layout/AuthLayout'
import { AuthHeading } from '../../components/auth/AuthViews'
import { PasswordRules, passwordErrors } from '../../components/auth/PasswordRules'
import { Wizard } from '../../components/auth/Wizard'
import { Input, PasswordInput, Select, Checkbox } from '../../components/ui/controls'
import { SkillsInput } from '../../components/ui/SkillsInput'
import { Alert } from '../../components/ui/Alert'
import type { RegisterOptions } from '../../types/api'

const YEARS = ['', 'الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة']
const isEmail = (v: string) => /^\S+@\S+\.\S+$/.test(v.trim())

export function RegisterPage() {
  const { setSession } = useAuth()
  const navigate = useNavigate()

  const [options, setOptions] = useState<RegisterOptions | null>(null)
  const [optErr,  setOptErr]  = useState(false)
  const [f, setF] = useState({ name: '', email: '', password: '', confirm: '', uniNo: '', major: '', year: '' })
  const [skills, setSkills] = useState<string[]>([])
  const [terms,  setTerms]  = useState(false)
  const set = (k: keyof typeof f) => (v: string) => setF(p => ({ ...p, [k]: v }))

  useEffect(() => { authApi.registerOptions().then(setOptions, () => setOptErr(true)) }, [])

  const submit = async () => {
    const res = await authApi.register({
      name: f.name.trim(), email: f.email.trim().toLowerCase(),
      password: f.password, password_confirmation: f.confirm,
      university_number: f.uniNo.trim(), major: f.major, study_year: Number(f.year),
      skills: skills.length ? skills : undefined,
      terms: true,
    })
    setSession(res.token, res.student)
    navigate('/student/account', { replace: true })
  }

  return (
    <AuthLayout role="student" wide back={{ to: '/', label: 'كل الأدوار' }}
      next={{ title: 'ماذا بعد إنشاء الحساب؟', steps: [
        'تدخل مباشرة إلى حسابك وتكمل ملفك.',
        'تكوّن فريقك أو تطلب الانضمام إلى فريق قائم.',
        'تختار فكرة المشروع وتبدأ العمل مع مشرفك.',
      ] }}
      footer={<>لديك حساب بالفعل؟ <Link to="/student/login">تسجيل الدخول</Link></>}>
      <AuthHeading title="إنشاء حساب طالب" />
      {optErr && <Alert variant="error">تعذّر تحميل قائمة الأقسام. حدّث الصفحة وحاول مرة أخرى.</Alert>}

      <Wizard submitLabel="إنشاء الحساب" onSubmit={submit} steps={[
        {
          label: 'بيانات الدخول',
          fields: ['name', 'email', 'password', 'password_confirmation'],
          validate: () => {
            const e: Record<string, string> = {}
            if (f.name.trim().length < 3) e.name = f.name.trim() ? 'الاسم 3 أحرف على الأقل' : 'الاسم الكامل مطلوب'
            if (!f.email.trim())          e.email = 'البريد الإلكتروني مطلوب'
            else if (!isEmail(f.email))   e.email = 'صيغة البريد الإلكتروني غير صحيحة'
            return { ...e, ...passwordErrors(f.password, f.confirm) }
          },
          content: errors => <>
            <Input id="name" label="الاسم الكامل" required autoComplete="name" placeholder="سارة أحمد"
              value={f.name} onChange={e => set('name')(e.target.value)} error={errors.name} />
            <Input id="email" label="البريد الإلكتروني الجامعي" type="email" required autoComplete="email" placeholder="sara.ahmad@aspu.edu.sy"
              value={f.email} onChange={e => set('email')(e.target.value)} error={errors.email} />
            <div className="form-grid-2">
              <PasswordInput id="password" label="كلمة المرور" required autoComplete="new-password" placeholder="••••••••"
                value={f.password} onChange={e => set('password')(e.target.value)} error={errors.password} />
              <PasswordInput id="password_conf" label="تأكيد كلمة المرور" required autoComplete="new-password" placeholder="••••••••"
                value={f.confirm} onChange={e => set('confirm')(e.target.value)} error={errors.password_confirmation} />
            </div>
            <PasswordRules password={f.password} />
          </>,
        },
        {
          label: 'الملف الأكاديمي',
          fields: ['university_number', 'major', 'study_year', 'skills', 'terms'],
          validate: () => {
            const e: Record<string, string> = {}
            if (!/^\d{6,20}$/.test(f.uniNo.trim())) e.university_number = f.uniNo.trim() ? 'أرقام فقط، من 6 إلى 20 رقماً' : 'الرقم الجامعي مطلوب'
            if (!f.major) e.major      = 'القسم مطلوب'
            if (!f.year)  e.study_year = 'السنة الدراسية مطلوبة'
            if (!terms)   e.terms      = 'الموافقة على الشروط مطلوبة'
            return e
          },
          content: errors => <>
            <Input id="uni_no" label="الرقم الجامعي" required inputMode="numeric" placeholder="20221048"
              value={f.uniNo} onChange={e => set('uniNo')(e.target.value)} error={errors.university_number} />
            <div className="form-grid-2">
              <Select id="major" label="القسم" required placeholder="اختر القسم" value={f.major} onChange={set('major')} error={errors.major}
                options={(options?.majors ?? []).map(m => ({ value: m, label: m }))} />
              <Select id="study_year" label="السنة الدراسية" required placeholder="اختر السنة" value={f.year} onChange={set('year')} error={errors.study_year}
                options={(options?.study_years ?? []).map(y => ({ value: y, label: `السنة ${YEARS[y] ?? y}` }))} />
            </div>
            <SkillsInput label="المهارات" value={skills} onChange={setSkills} maxSkills={options?.max_skills ?? 10}
              error={errors.skills ?? Object.entries(errors).find(([k]) => k.startsWith('skills.'))?.[1]} />
            <Checkbox id="terms" checked={terms} onChange={e => setTerms(e.target.checked)} error={errors.terms} aria-invalid={!!errors.terms}
              label={<>أوافق على <a href="/terms" target="_blank" rel="noreferrer">شروط الاستخدام</a> و<a href="/privacy" target="_blank" rel="noreferrer">سياسة الخصوصية</a></>} />
          </>,
        },
      ]} />
    </AuthLayout>
  )
}
