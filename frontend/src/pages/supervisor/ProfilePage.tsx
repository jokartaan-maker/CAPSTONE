import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { supProfileApi } from '../../api/supervisor/profile'
import { ApiError, toFieldErrors } from '../../api/client'
import type { SupProfileResponse } from '../../types/supervisor'
import { HeaderBrand } from '../../components/ui/HeaderBrand'
import { PasswordInput } from '../../components/ui/controls'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Alert'
import { Spinner } from '../../components/ui/Spinner'

export function SupervisorProfilePage() {
  const [profile,   setProfile]   = useState<SupProfileResponse | null>(null)
  const [loading,   setLoading]   = useState(true)
  const [current,   setCurrent]   = useState('')
  const [newPass,   setNewPass]   = useState('')
  const [confirm,   setConfirm]   = useState('')
  const [passErr,   setPassErr]   = useState<Record<string,string>>({})
  const [passFormErr, setPassFormErr] = useState('')
  const [passSuccess, setPassSuccess] = useState('')
  const [passLoading, setPassLoading] = useState(false)

  useEffect(() => {
    void supProfileApi.show().then(setProfile).finally(() => setLoading(false))
  }, [])

  const onPassSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setPassErr({}); setPassFormErr(''); setPassSuccess('')
    const ce: Record<string,string> = {}
    if (!current)            ce.current_password      = 'مطلوب'
    if (!newPass)            ce.password              = 'مطلوب'
    if (newPass !== confirm) ce.password_confirmation = 'غير مطابق'
    if (Object.keys(ce).length) { setPassErr(ce); return }
    setPassLoading(true)
    try {
      const res = await supProfileApi.changePassword({ current_password: current, password: newPass, password_confirmation: confirm })
      setPassSuccess(res.message); setCurrent(''); setNewPass(''); setConfirm('')
    } catch (err) {
      if (err instanceof ApiError) {
        const fe = toFieldErrors(err.errors)
        setPassErr(fe)
        if (!Object.keys(fe).length) setPassFormErr(err.message)
      } else { setPassFormErr('تعذّر الاتصال') }
    } finally { setPassLoading(false) }
  }

  if (loading) return <Spinner variant="page" label="جارٍ التحميل..." />

  const sup = profile?.supervisor
  const initials = sup?.name.split(' ').slice(0,2).map(w=>w[0]).join('').toUpperCase() ?? '؟'

  return (
    <div className="sl-wrap">
      <header className="sl-topbar">
        <div className="sl-topbar-breadcrumb">
          <Link to="/supervisor/dashboard">نظرة عامة</Link>
          <span className="sl-topbar-sep">/</span>
          <span className="sl-topbar-current">ملفي الشخصي</span>
        </div>
        <HeaderBrand />
      </header>

      <div className="sl-body">
        <div className="sl-body-inner">

          <div className="sl-page-head">
            <h1 className="sl-page-title">ملفي الشخصي</h1>
          </div>

          <div className="account-grid">

            {/* Profile info */}
            <div className="account-col">
              <section className="account-card">
                <div className="account-card-title">البيانات الشخصية</div>

                <div className="acct-profile-head">
                  <div className="acct-avatar">{initials}</div>
                  <div>
                    <div className="acct-name">{sup?.name}</div>
                    <div className="acct-email">{sup?.email}</div>
                    <div className="acct-status-badge">
                      <span className="acct-status-dot"/>
                      {sup?.academic_title_label ?? 'مشرف أكاديمي'}
                    </div>
                  </div>
                </div>

                <div className="acct-info-list">
                  {[
                    { label:'الرقم الوظيفي', val: sup?.employee_number ?? '—' },
                    { label:'القسم',          val: sup?.department ?? '—' },
                    { label:'التخصص',         val: sup?.specialization ?? '—' },
                    { label:'البريد',          val: sup?.email ?? '—' },
                    { label:'الهاتف',          val: sup?.phone ?? '—' },
                    { label:'الحد الأقصى للفرق', val: String(sup?.max_teams ?? '—') },
                  ].map(r => (
                    <div key={r.label} className="acct-info-row">
                      <span className="acct-info-label">{r.label}</span>
                      <span className="acct-info-value">{r.val}</span>
                    </div>
                  ))}
                </div>

                {profile?.workload && (
                  <div className="acct-strength" style={{ marginTop:16 }}>
                    <div className="acct-strength-head">
                      <span>عبء الإشراف</span>
                      <span className="acct-strength-label">{profile.workload.current_teams} / {profile.workload.max_teams}</span>
                    </div>
                    <div className="acct-strength-bars">
                      {Array.from({ length: profile.workload.max_teams }).map((_, i) => (
                        <span key={i} style={{ background: i < profile.workload.current_teams ? 'var(--primary)' : 'var(--surface-4)' }} />
                      ))}
                    </div>
                  </div>
                )}

                {profile?.note && (
                  <div className="fp-info-note" style={{ marginTop:14 }}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0}}>
                      <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
                    </svg>
                    <span>{profile.note}</span>
                  </div>
                )}
              </section>
            </div>

            {/* Change password */}
            <div className="account-col">
              <section className="account-card">
                <div className="account-card-title">تغيير كلمة المرور</div>

                {passSuccess && <div className="acct-pass-ok"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>{passSuccess}</div>}
                {passFormErr && <Alert variant="error">{passFormErr}</Alert>}

                <form onSubmit={onPassSubmit} noValidate>
                  <PasswordInput id="sup-current" label="كلمة المرور الحالية" required
                    autoComplete="current-password" placeholder="••••••••"
                    value={current} onChange={e => setCurrent(e.target.value)} error={passErr.current_password} />
                  <PasswordInput id="sup-new" label="كلمة المرور الجديدة" required
                    autoComplete="new-password" placeholder="••••••••"
                    value={newPass} onChange={e => setNewPass(e.target.value)} error={passErr.password} />
                  <PasswordInput id="sup-confirm" label="تأكيد كلمة المرور" required
                    autoComplete="new-password" placeholder="••••••••"
                    value={confirm} onChange={e => setConfirm(e.target.value)} error={passErr.password_confirmation} />
                  <div className="acct-actions">
                    <Button type="submit" loading={passLoading}>تحديث كلمة المرور</Button>
                  </div>
                </form>
              </section>
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}
