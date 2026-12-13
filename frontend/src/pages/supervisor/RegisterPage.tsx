import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supAuthApi, type SupervisorRegisterOptions } from '../../api/supervisor/auth'
import { AuthLayout } from '../../components/layout/AuthLayout'
import { AuthHeading, AuthSuccess } from '../../components/auth/AuthViews'
import { PasswordRules, passwordErrors } from '../../components/auth/PasswordRules'
import { Wizard } from '../../components/auth/Wizard'
import { Input, PasswordInput, Select, Checkbox } from '../../components/ui/controls'
import { SkillsInput } from '../../components/ui/SkillsInput'
import { Alert } from '../../components/ui/Alert'
import '../student/RegisterPage.css'

const isEmail = (v: string) => /^\S+@\S+\.\S+$/.test(v.trim())
const teamsLabel = (n: number) => (n === 1 ? 'فريق واحد' : n === 2 ? 'فريقان' : `${n} ${n <= 10 ? 'فرق' : 'فريقاً'}`)

export function SupervisorRegisterPage() {
  const [options, setOptions] = useState<SupervisorRegisterOptions | null>(null)
  const [optErr,  setOptErr]  = useState(false)
  const [done,    setDone]    = useState(false)
  const [f, setF] = useState({ name: '', email: '', emp: '', phone: '', title: '', dept: '', spec: '', maxTeams: '3', password: '', confirm: '' })
  const [interests, setInterests] = useState<string[]>([])
  const [terms,     setTerms]     = useState(false)
  const set = (k: keyof typeof f) => (v: string) => setF(p => ({ ...p, [k]: v }))

  useEffect(() => { supAuthApi.registerOptions().then(setOptions, () => setOptErr(true)) }, [])

  const min = options?.min_teams ?? 1
  const max = options?.max_teams ?? 6

  const submit = async () => {
    await supAuthApi.register({
      name: f.name.trim(), email: f.email.trim().toLowerCase(),
      employee_number: f.emp.trim().toUpperCase(), phone: f.phone.trim() || undefined,
      academic_title: f.title, department: f.dept, specialization: f.spec.trim(),
      research_interests: interests, max_teams: Number(f.maxTeams),
      password: f.password, password_confirmation: f.confirm,
      terms: true,
    })
    setDone(true)
  }

  return (
    <AuthLayout role="supervisor" wide back={{ to: '/', label: 'كل الأدوار' }}
      next={{ title: 'كيف يُفعَّل حسابك؟', steps: [
        'ترسل طلب التسجيل ببياناتك الأكاديمية.',
        'تراجعه الإدارة وتفعّل الحساب.',
        'تسجّل الدخول وتبدأ استقبال طلبات الفرق.',
      ] }}
      footer={!done && <>لديك حساب بالفعل؟ <Link to="/supervisor/login">تسجيل الدخول</Link></>}>
      {done ? (
        <AuthSuccess title="وصل طلبك إلى الإدارة" action={{ to: '/supervisor/login', label: 'العودة إلى تسجيل الدخول' }}>
          سيبقى الحساب مغلقاً حتى تراجعه الإدارة وتفعّله. بعدها يمكنك الدخول بالبريد <bdi>{f.email.trim().toLowerCase()}</bdi>.
        </AuthSuccess>
      ) : <>
        <AuthHeading title="إنشاء حساب مشرف" />
        {optErr && <Alert variant="error">تعذّر تحميل قوائم الأقسام والألقاب. حدّث الصفحة وحاول مرة أخرى.</Alert>}

        <Wizard submitLabel="إرسال طلب التسجيل" onSubmit={submit} steps={[
          {
            label: 'بياناتك',
            fields: ['name', 'email', 'employee_number', 'phone'],
            validate: () => {
              const e: Record<string, string> = {}
              if (f.name.trim().length < 3) e.name = f.name.trim() ? 'الاسم 3 أحرف على الأقل' : 'الاسم الكامل مطلوب'
              if (!f.email.trim())          e.email = 'البريد الإلكتروني مطلوب'
              else if (!isEmail(f.email))   e.email = 'صيغة البريد الإلكتروني غير صحيحة'
              if (!f.emp.trim())            e.employee_number = 'الرقم الوظيفي مطلوب'
              else if (!/^[A-Z0-9-]{3,30}$/i.test(f.emp.trim())) e.employee_number = 'أحرف إنجليزية وأرقام وشرطة فقط، مثل EMP-0248'
              if (f.phone.trim() && !/^\+?[0-9 ]{7,20}$/.test(f.phone.trim())) e.phone = 'رقم الهاتف غير صحيح'
              return e
            },
            content: errors => <>
              <Input id="sup-reg-name" label="الاسم الكامل" required autoComplete="name" placeholder="محمد أحمد"
                value={f.name} onChange={e => set('name')(e.target.value)} error={errors.name} />
              <Input id="sup-reg-email" label="البريد الإلكتروني الجامعي" type="email" required autoComplete="email" placeholder="m.ahmad@aspu.edu.sy"
                value={f.email} onChange={e => set('email')(e.target.value)} error={errors.email} />
              <div className="form-grid-2">
                <Input id="sup-reg-emp" label="الرقم الوظيفي" required placeholder="EMP-0248"
                  value={f.emp} onChange={e => set('emp')(e.target.value)} error={errors.employee_number} />
                <Input id="sup-reg-phone" label="رقم الهاتف (اختياري)" inputMode="tel" autoComplete="tel" placeholder="09xxxxxxxx"
                  value={f.phone} onChange={e => set('phone')(e.target.value)} error={errors.phone} />
              </div>
            </>,
          },
          {
            label: 'الملف الأكاديمي',
            fields: ['academic_title', 'department', 'specialization', 'research_interests', 'max_teams'],
            validate: () => {
              const e: Record<string, string> = {}
              if (!f.title) e.academic_title = 'اللقب العلمي مطلوب'
              if (!f.dept)  e.department     = 'القسم مطلوب'
              if (f.spec.trim().length < 3) e.specialization = f.spec.trim() ? 'التخصص قصير جداً' : 'التخصص الرئيسي مطلوب'
              return e
            },
            content: errors => <>
              <div className="form-grid-2">
                <Select id="sup-reg-title" label="اللقب العلمي" required placeholder="اختر اللقب" value={f.title} onChange={set('title')}
                  options={options?.academic_titles ?? []} error={errors.academic_title} />
                <Select id="sup-reg-dept" label="القسم" required placeholder="اختر القسم" value={f.dept} onChange={set('dept')}
                  options={(options?.departments ?? []).map(d => ({ value: d, label: d }))} error={errors.department} />
              </div>
              <div className="form-grid-2">
                <Input id="sup-reg-spec" label="التخصص الرئيسي" required placeholder="هندسة المتطلبات"
                  value={f.spec} onChange={e => set('spec')(e.target.value)} error={errors.specialization} />
                <Select id="sup-reg-maxteams" label="عدد الفرق التي تشرف عليها" required value={f.maxTeams} onChange={set('maxTeams')}
                  options={Array.from({ length: max - min + 1 }, (_, i) => ({ value: i + min, label: teamsLabel(i + min) }))} error={errors.max_teams} />
              </div>
              <SkillsInput id="sup-reg-interests" label="الاهتمامات البحثية (اختياري)" value={interests} onChange={setInterests}
                maxSkills={options?.max_research_interests ?? 8} placeholder="اكتب اهتماماً ثم اضغط Enter" hint="اضغط Enter أو فاصلة بعد كل اهتمام"
                error={errors.research_interests ?? Object.entries(errors).find(([k]) => k.startsWith('research_interests.'))?.[1]} />
            </>,
          },
          {
            label: 'كلمة المرور',
            fields: ['password', 'password_confirmation', 'terms'],
            validate: () => ({ ...passwordErrors(f.password, f.confirm), ...(terms ? {} : { terms: 'الموافقة على الشروط مطلوبة' }) }),
            content: errors => <>
              <PasswordInput id="sup-reg-pass" label="كلمة المرور" required autoComplete="new-password" placeholder="••••••••"
                value={f.password} onChange={e => set('password')(e.target.value)} error={errors.password} />
              <PasswordRules password={f.password} />
              <PasswordInput id="sup-reg-conf" label="تأكيد كلمة المرور" required autoComplete="new-password" placeholder="••••••••"
                value={f.confirm} onChange={e => set('confirm')(e.target.value)} error={errors.password_confirmation} />
              <Checkbox id="sup-reg-terms" checked={terms} onChange={e => setTerms(e.target.checked)} error={errors.terms} aria-invalid={!!errors.terms}
                label={<>أوافق على <a href="/terms" target="_blank" rel="noreferrer">شروط الاستخدام</a> و<a href="/privacy" target="_blank" rel="noreferrer">سياسة الخصوصية</a></>} />
            </>,
          },
        ]} />
      </>}
    </AuthLayout>
  )
}
