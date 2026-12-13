import { useState } from 'react'
import { committeeApi } from '../api/committee'
import { adminApi } from '../api/admin'
import { staffAuthApi, type StaffRole } from '../api/staffAuth'
import { ApiError, toFieldErrors } from '../api/client'
import { useLoad } from '../hooks/useLoad'
import { formatDate } from '../lib/format'
import { StaffPage, LoadState, InfoList, Badge } from '../components/layout/StaffPage'
import { PasswordInput } from '../components/ui/controls'
import { Button } from '../components/ui/Button'
import { Alert } from '../components/ui/Alert'
import { toast } from '../components/ui/Toast'

/** بيانات العرض فقط: لا الإدارة ولا اللجنة تعدّل ملفها من هنا، فقط كلمة المرور */
async function loadProfile(role: StaffRole) {
  if (role === 'committee') {
    const { member: m, member_since, note } = await committeeApi.profile()
    return {
      name: m.name, badge: m.role_label, note,
      rows: [
        { label: 'البريد الإلكتروني', value: <span className="st-ltr">{m.email}</span> },
        { label: 'الرقم الوظيفي',     value: m.employee_number },
        { label: 'الهاتف',            value: m.phone && <span className="st-ltr">{m.phone}</span> },
        { label: 'اللقب العلمي',      value: m.academic_title_label },
        { label: 'القسم',             value: m.department },
        { label: 'عضو منذ',           value: member_since && formatDate(member_since) },
      ],
    }
  }
  const { admin: a, member_since } = await adminApi.profile()
  return {
    name: a.name, badge: 'مدير النظام', note: '',
    rows: [
      { label: 'البريد الإلكتروني', value: <span className="st-ltr">{a.email}</span> },
      { label: 'الهاتف',            value: a.phone && <span className="st-ltr">{a.phone}</span> },
      { label: 'الحساب منذ',        value: member_since && formatDate(member_since) },
    ],
  }
}

function PasswordCard({ role }: { role: StaffRole }) {
  const empty = { current_password: '', password: '', password_confirmation: '' }
  const [form,   setForm]   = useState(empty)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error,  setError]  = useState('')
  const [saving, setSaving] = useState(false)
  const set = (k: keyof typeof empty) => (e: { target: { value: string } }) => setForm(f => ({ ...f, [k]: e.target.value }))

  const submit = async () => {
    setError('')
    const ce: Record<string, string> = {}
    if (!form.current_password) ce.current_password = 'أدخل كلمة المرور الحالية'
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,72}$/.test(form.password)) ce.password = 'استخدم 8 أحرف على الأقل مع حرف كبير وحرف صغير ورقم ورمز'
    if (form.password !== form.password_confirmation) ce.password_confirmation = 'كلمتا المرور غير متطابقتين'
    setErrors(ce)
    if (Object.keys(ce).length) return
    setSaving(true)
    try {
      const res = await staffAuthApi.changePassword(role, form)
      toast.success(res.message); setForm(empty)
    } catch (err) {
      const fe = err instanceof ApiError ? toFieldErrors(err.errors) : {}
      setErrors(fe)
      if (!Object.keys(fe).length) setError(err instanceof ApiError ? err.message : 'تعذّر الاتصال بالخادم')
    } finally { setSaving(false) }
  }

  return (
    <section className="sl-card">
      <div className="sl-card-header"><div className="sl-card-title">تغيير كلمة المرور</div></div>
      <form className="sl-card-body" noValidate onSubmit={e => { e.preventDefault(); void submit() }}>
        {error && <Alert variant="error">{error}</Alert>}
        <PasswordInput id="st-cur" label="كلمة المرور الحالية" required autoComplete="current-password"
          value={form.current_password} onChange={set('current_password')} error={errors.current_password} />
        <PasswordInput id="st-new" label="كلمة المرور الجديدة" required autoComplete="new-password"
          value={form.password} onChange={set('password')} error={errors.password} />
        <PasswordInput id="st-conf" label="تأكيد كلمة المرور" required autoComplete="new-password"
          value={form.password_confirmation} onChange={set('password_confirmation')} error={errors.password_confirmation} />
        <Button type="submit" loading={saving}>تحديث كلمة المرور</Button>
      </form>
    </section>
  )
}

export function StaffProfilePage({ role }: { role: StaffRole }) {
  const profile = useLoad(() => loadProfile(role), [role])
  return (
    <StaffPage crumbs={[{ label: 'نظرة عامة', to: `/${role}/dashboard` }, { label: 'ملفي الشخصي' }]} title="ملفي الشخصي">
      <LoadState {...profile} onRetry={profile.reload}>
        {p => (
          <div className="st-stack" style={{ maxWidth: 720 }}>
            <section className="sl-card">
              <div className="sl-card-header">
                <div className="sl-card-title">{p.name}</div>
                <Badge tone="info">{p.badge}</Badge>
              </div>
              <div className="sl-card-body">
                <InfoList rows={p.rows} />
                {p.note && <div className="st-note" style={{ marginTop: 14 }}>{p.note}</div>}
              </div>
            </section>
            <PasswordCard role={role} />
          </div>
        )}
      </LoadState>
    </StaffPage>
  )
}
