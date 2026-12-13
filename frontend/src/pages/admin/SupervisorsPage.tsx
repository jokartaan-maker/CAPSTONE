import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { adminApi } from '../../api/admin'
import { ApiError } from '../../api/client'
import { supAuthApi, type SupervisorRegisterOptions } from '../../api/supervisor/auth'
import type { AdSupervisor, AdSupervisorActionResponse, RegistrationStatus } from '../../types/admin'
import { useDebounced, useLoad } from '../../hooks/useLoad'
import { useSubmit } from '../../hooks/useSubmit'
import { changedFields } from '../../lib/utils'
import { formatDate } from '../../lib/format'
import { StaffPage, LoadState, Tabs, SearchBox, FilterSelect, Badge, InfoList, decisionTone } from '../../components/layout/StaffPage'
import { Modal } from '../../components/ui/Modal'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Alert'
import { Input, Select } from '../../components/ui/controls'
import { SkillsInput } from '../../components/ui/SkillsInput'
import { EmptyState } from '../../components/ui/EmptyState'
import { useConfirm } from '../../components/ui/ConfirmDialog'
import { toast } from '../../components/ui/Toast'

const MIN_REASON = 10
const TABS = ['all', 'pending', 'approved', 'rejected'] as const
type Tab = typeof TABS[number]

/* ── التفاصيل ── */
function SupervisorDetail({ id, onClose, actions }: {
  id: number; onClose: () => void; actions: (s: AdSupervisor) => React.ReactNode
}) {
  const state = useLoad(() => adminApi.supervisor(id), [id])
  const s = state.data?.supervisor
  return (
    <Modal title={s?.name ?? 'تفاصيل المشرف'} sub={s && `${s.academic_title_label} · ${s.department}`} width={620} onClose={onClose}
      footer={s && actions(s)}>
      <LoadState {...state} onRetry={state.reload}>
        {({ supervisor: v, teams, ideas }) => (
          <>
            {v.rejection_reason && <div className="st-note danger" style={{ marginBottom: 12 }}>سبب الرفض: {v.rejection_reason}</div>}
            <InfoList rows={[
              { label: 'حالة التسجيل',  value: <Badge tone={decisionTone(v.registration_status)}>{v.registration_status_label}</Badge> },
              { label: 'الحساب',        value: v.is_active ? 'مفعّل' : 'معطّل' },
              { label: 'البريد',        value: <span className="st-ltr">{v.email}</span> },
              { label: 'الرقم الوظيفي', value: <span className="st-ltr">{v.employee_number}</span> },
              { label: 'الهاتف',        value: v.phone && <span className="st-ltr">{v.phone}</span> },
              { label: 'التخصص',        value: v.specialization },
              { label: 'اهتماماته',     value: v.research_interests.length ? v.research_interests.join('، ') : null },
              { label: 'الفرق',         value: `${v.current_teams ?? 0} من ${v.max_teams}` },
              { label: 'أفكاره',        value: `${ideas.approved} معتمدة، ${ideas.pending} قيد المراجعة، ${ideas.rejected} مرفوضة` },
              { label: 'تاريخ التسجيل', value: formatDate(v.registered_at) },
            ]} />
            {teams.length > 0 && (
              <>
                <h3 className="st-section-title">فرقه في الفصل الحالي</h3>
                <InfoList rows={teams.map(t => ({ label: t.name, value: `${t.status_label} · ${t.members} أعضاء` }))} />
              </>
            )}
          </>
        )}
      </LoadState>
    </Modal>
  )
}

/* ── التعديل ── */
function SupervisorForm({ supervisor: s, options, onClose, onSaved }: {
  supervisor: AdSupervisor; options: SupervisorRegisterOptions; onClose: () => void; onSaved: (r: AdSupervisorActionResponse) => void
}) {
  const initial = {
    name: s.name, email: s.email, employee_number: s.employee_number, phone: s.phone ?? '',
    academic_title: s.academic_title, department: s.department, specialization: s.specialization,
    research_interests: s.research_interests, max_teams: s.max_teams,
  }
  const [form, setForm] = useState(initial)
  const { saving, errors, clearErrors, error, submit } = useSubmit()
  const set = (p: Partial<typeof form>) => { setForm(f => ({ ...f, ...p })); clearErrors(Object.keys(p)) }

  const save = async () => {
    const changes = changedFields(initial, form)
    if (!Object.keys(changes).length) { onClose(); return }
    const res = await submit(() => adminApi.updateSupervisor(s.id, 'phone' in changes ? { ...changes, phone: form.phone.trim() || null } : changes))
    if (res) onSaved(res)
  }
  const interestError = Object.entries(errors).find(([k]) => k.startsWith('research_interests'))?.[1]

  return (
    <Modal title="تعديل بيانات المشرف" sub={s.name} width={620} onClose={onClose} onSubmit={() => void save()}
      footer={<>
        <Button type="submit" loading={saving}>حفظ التعديلات</Button>
        <Button type="button" variant="ghost" onClick={onClose}>إلغاء</Button>
      </>}>
      {error && <Alert variant="error">{error}</Alert>}
      <div className="st-form-2">
        <Input id="sv-name" label="الاسم الكامل" required maxLength={100} value={form.name} onChange={e => set({ name: e.target.value })} error={errors.name} />
        <Input id="sv-email" label="البريد الإلكتروني" type="email" dir="ltr" required maxLength={100} value={form.email} onChange={e => set({ email: e.target.value })} error={errors.email} />
        <Input id="sv-emp" label="الرقم الوظيفي" dir="ltr" required maxLength={30} value={form.employee_number} onChange={e => set({ employee_number: e.target.value.toUpperCase() })} error={errors.employee_number} />
        <Input id="sv-phone" label="الهاتف" type="tel" dir="ltr" maxLength={20} value={form.phone} onChange={e => set({ phone: e.target.value })} error={errors.phone} />
        <Select id="sv-title" label="اللقب العلمي" required options={options.academic_titles} value={form.academic_title} onChange={e => set({ academic_title: e.target.value })} error={errors.academic_title} />
        <Select id="sv-dep" label="القسم" required options={options.departments.map(d => ({ value: d, label: d }))} value={form.department} onChange={e => set({ department: e.target.value })} error={errors.department} />
        <Input id="sv-spec" label="التخصص" required maxLength={150} value={form.specialization} onChange={e => set({ specialization: e.target.value })} error={errors.specialization} />
        <Input id="sv-max" label="الحد الأقصى للفرق" type="number" required min={options.min_teams} max={options.max_teams}
          value={form.max_teams} onChange={e => set({ max_teams: Number(e.target.value) })} error={errors.max_teams} />
      </div>
      <SkillsInput id="sv-int" label="الاهتمامات البحثية" value={form.research_interests} maxSkills={options.max_research_interests}
        onChange={research_interests => set({ research_interests })} error={interestError} />
    </Modal>
  )
}

/* ── الرفض ── */
function RejectForm({ supervisor: s, onClose, onSaved }: {
  supervisor: AdSupervisor; onClose: () => void; onSaved: (r: AdSupervisorActionResponse) => void
}) {
  const [reason, setReason] = useState('')
  const { saving, errors, error, submit } = useSubmit()
  const valid = reason.trim().length >= MIN_REASON
  const send = async () => {
    if (!valid) return
    const res = await submit(() => adminApi.rejectSupervisor(s.id, reason.trim()))
    if (res) onSaved(res)
  }
  return (
    <Modal title={`رفض تسجيل «${s.name}»`} sub="يصله السبب بالبريد الإلكتروني، ويمكنك قبوله لاحقاً." onClose={onClose} onSubmit={() => void send()}
      footer={<>
        <Button type="submit" variant="danger" loading={saving} disabled={!valid}>رفض وإرسال السبب</Button>
        <Button type="button" variant="ghost" onClick={onClose}>إلغاء</Button>
      </>}>
      {error && <Alert variant="error">{error}</Alert>}
      <div className="field">
        <label className="field-label" htmlFor="sv-reason">سبب الرفض <span className="req">*</span></label>
        <textarea id="sv-reason" className="control no-icon" rows={4} maxLength={1000} autoFocus value={reason} onChange={e => setReason(e.target.value)} />
        {errors.reason ? <span className="field-error">{errors.reason}</span> : <span className="field-hint">{MIN_REASON} أحرف على الأقل</span>}
      </div>
    </Modal>
  )
}

export function AdminSupervisorsPage() {
  const [params, setParams] = useSearchParams()
  const raw = params.get('status') as Tab
  const tab: Tab = TABS.includes(raw) ? raw : 'all'
  const openId = Number(params.get('id')) || null
  const [search, setSearch] = useState('')
  const [dept,   setDept]   = useState('')
  const [active, setActive] = useState<'' | '1' | '0'>('')
  const q = useDebounced(search.trim())

  const state = useLoad(() => adminApi.supervisors({
    registration_status: tab === 'all' ? undefined : tab, search: q, department: dept, is_active: active,
  }), [tab, q, dept, active])
  const options = useLoad(() => supAuthApi.registerOptions(), []).data

  const { dialog, confirm } = useConfirm()
  const [editing,   setEditing]   = useState<AdSupervisor | null>(null)
  const [rejecting, setRejecting] = useState<AdSupervisor | null>(null)
  const [busyId,    setBusyId]    = useState<number | null>(null)

  const go = (p: { status?: Tab; id?: number | null }) => {
    const next: Record<string, string> = { status: p.status ?? tab }
    if (p.id) next.id = String(p.id)
    setParams(next, { replace: true })
  }
  const done = (r: AdSupervisorActionResponse) => {
    if (r.warning) toast.warning(r.message, { description: r.warning, duration: 8000 })
    else toast.success(r.message)
    setEditing(null); setRejecting(null); go({ id: null })
    void state.reload()
  }
  const act = async (s: AdSupervisor, fn: () => Promise<AdSupervisorActionResponse>) => {
    setBusyId(s.id)
    try { done(await fn()) }
    catch (e) { toast.error(e instanceof ApiError ? e.message : 'تعذّر تنفيذ العملية') }
    finally { setBusyId(null) }
  }
  const approve = async (s: AdSupervisor) => {
    if (await confirm({ title: `قبول تسجيل «${s.name}»`, message: 'سيستطيع تسجيل الدخول، ويصله بريد إلكتروني بالقبول.', confirmLabel: 'قبول' })) {
      void act(s, () => adminApi.approveSupervisor(s.id))
    }
  }
  const toggle = async (s: AdSupervisor) => {
    if (s.is_active && !await confirm({
      title: `تعطيل حساب «${s.name}»`, confirmLabel: 'تعطيل', danger: true,
      message: `سيُسجَّل خروجه من كل الأجهزة ولن يستطيع الدخول.${s.current_teams ? ` لديه ${s.current_teams} فرق في الفصل الحالي.` : ''}`,
    })) return
    void act(s, () => adminApi.setSupervisorActive(s.id, !s.is_active))
  }

  const decisions = (s: AdSupervisor) => <>
    {s.registration_status !== 'approved' && <button type="button" className="st-btn ok" disabled={busyId === s.id} onClick={() => void approve(s)}>قبول</button>}
    {s.registration_status === 'pending' && <button type="button" className="st-btn danger" disabled={busyId === s.id} onClick={() => setRejecting(s)}>رفض</button>}
  </>

  return (
    <StaffPage crumbs={[{ label: 'نظرة عامة', to: '/admin/dashboard' }, { label: 'المشرفون' }]}
      title="المشرفون" sub="راجع طلبات التسجيل وأدر حسابات المشرفين.">
      {dialog}
      {openId && !editing && !rejecting && (
        <SupervisorDetail key={openId} id={openId} onClose={() => go({ id: null })} actions={s => <>
          {s.registration_status !== 'approved' && <Button disabled={busyId !== null} onClick={() => void approve(s)}>قبول</Button>}
          {s.registration_status !== 'rejected' && (
            <Button variant="danger" disabled={!!s.current_teams} title={s.current_teams ? 'لديه فرق في الفصل الحالي، يمكنك تعطيل الحساب بدلاً من ذلك' : undefined}
              onClick={() => setRejecting(s)}>{s.registration_status === 'approved' ? 'إلغاء القبول' : 'رفض'}</Button>
          )}
          <Button variant="ghost" disabled={!options} onClick={() => setEditing(s)}>تعديل البيانات</Button>
        </>} />
      )}
      {editing && options && <SupervisorForm supervisor={editing} options={options} onClose={() => setEditing(null)} onSaved={done} />}
      {rejecting && <RejectForm supervisor={rejecting} onClose={() => setRejecting(null)} onSaved={done} />}

      <div className="st-toolbar">
        <SearchBox value={search} onChange={setSearch} placeholder="ابحث بالاسم أو البريد أو الرقم الوظيفي" />
        <FilterSelect label="القسم" value={dept} onChange={setDept} options={(options?.departments ?? []).map(d => ({ value: d, label: d }))} />
        <FilterSelect label="الحساب" value={active} onChange={v => setActive(v as typeof active)} options={[{ value: '1', label: 'مفعّل' }, { value: '0', label: 'معطّل' }]} />
      </div>

      <LoadState {...state} onRetry={state.reload}>
        {({ supervisors, summary: s }) => (
          <>
            <Tabs<Tab> value={tab} onChange={k => go({ status: k, id: null })} tabs={[
              { key: 'all',      label: 'الكل' },
              { key: 'pending',  label: `معلّقة (${s.pending})` },
              { key: 'approved', label: `مقبولون (${s.approved})` },
              { key: 'rejected', label: `مرفوضون (${s.rejected})` },
            ]} />
            {supervisors.length === 0 ? (
              <EmptyState card art={q || dept || active ? 'search' : 'user'} title={q || dept || active ? 'لا توجد نتائج مطابقة' : 'لا يوجد مشرفون هنا'} />
            ) : (
              <div className="sl-card">
                <div className="st-table-wrap">
                  <table className="st-table">
                    <thead><tr><th>المشرف</th><th>القسم</th><th>الفرق</th><th>التسجيل</th><th>الحساب</th><th /></tr></thead>
                    <tbody>
                      {supervisors.map(v => (
                        <tr key={v.id} className={v.is_active ? undefined : 'is-off'}>
                          <td><div className="st-cell-main">{v.name}</div><div className="st-cell-sub"><span className="st-ltr">{v.email}</span></div></td>
                          <td>{v.department}<div className="st-cell-sub">{v.academic_title_label}</div></td>
                          <td>{v.current_teams ?? 0} من {v.max_teams}</td>
                          <td><Badge tone={decisionTone(v.registration_status as RegistrationStatus)}>{v.registration_status_label}</Badge></td>
                          <td><Badge tone={v.is_active ? 'success' : 'muted'}>{v.is_active ? 'مفعّل' : 'معطّل'}</Badge></td>
                          <td>
                            <div className="st-row-actions">
                              {decisions(v)}
                              <button type="button" className="st-btn" onClick={() => go({ id: v.id })}>التفاصيل</button>
                              {v.registration_status === 'approved' && (
                                <button type="button" className={`st-btn ${v.is_active ? 'danger' : 'ok'}`} disabled={busyId === v.id} onClick={() => void toggle(v)}>
                                  {v.is_active ? 'تعطيل' : 'تفعيل'}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </LoadState>
    </StaffPage>
  )
}
