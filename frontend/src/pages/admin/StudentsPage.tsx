import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { adminApi } from '../../api/admin'
import { authApi } from '../../api/auth'
import { ApiError } from '../../api/client'
import type { AdStudent, AdStudentActionResponse } from '../../types/admin'
import type { RegisterOptions } from '../../types/api'
import { useDebounced, useLoad } from '../../hooks/useLoad'
import { useSubmit } from '../../hooks/useSubmit'
import { changedFields } from '../../lib/utils'
import { formatDate } from '../../lib/format'
import { StaffPage, LoadState, SearchBox, FilterSelect, StatCards, Badge, InfoList } from '../../components/layout/StaffPage'
import { Modal } from '../../components/ui/Modal'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Alert'
import { Input, Select } from '../../components/ui/controls'
import { EmptyState } from '../../components/ui/EmptyState'
import { useConfirm } from '../../components/ui/ConfirmDialog'
import { toast } from '../../components/ui/Toast'

type Flag = '' | '1' | '0'

function StudentDetail({ id, onClose, onEdit }: { id: number; onClose: () => void; onEdit?: (s: AdStudent) => void }) {
  const state = useLoad(() => adminApi.student(id), [id])
  const s = state.data?.student
  return (
    <Modal title={s?.name ?? 'تفاصيل الطالب'} sub={s && `${s.major} · السنة ${s.study_year}`} width={580} onClose={onClose}
      footer={s && onEdit && <Button variant="secondary" onClick={() => onEdit(s)}>تعديل البيانات</Button>}>
      <LoadState {...state} onRetry={state.reload}>
        {({ student: v, ideas, final_grade: g }) => (
          <InfoList rows={[
            { label: 'الحساب',         value: <Badge tone={v.is_active ? 'success' : 'muted'}>{v.is_active ? 'مفعّل' : 'معطّل'}</Badge> },
            { label: 'الرقم الجامعي',  value: <span className="st-ltr">{v.university_number}</span> },
            { label: 'البريد',         value: <span className="st-ltr">{v.email}</span> },
            { label: 'الهاتف',         value: v.phone && <span className="st-ltr">{v.phone}</span> },
            { label: 'المهارات',       value: v.skills.length ? v.skills.join('، ') : null },
            { label: 'الفريق',         value: v.team ? `${v.team.name} (${v.team.role_label}) · ${v.team.status_label}` : 'بدون فريق' },
            { label: 'أفكاره',         value: `${ideas.approved} معتمدة، ${ideas.pending} قيد المراجعة، ${ideas.rejected} مرفوضة` },
            { label: 'العلامة النهائية', value: g ? `${g.final_score} · ${g.result_label}` : 'لم تُعتمد بعد' },
            { label: 'تاريخ التسجيل',  value: formatDate(v.registered_at) },
          ]} />
        )}
      </LoadState>
    </Modal>
  )
}

function StudentForm({ student: s, options, onClose, onSaved }: {
  student: AdStudent; options: RegisterOptions; onClose: () => void; onSaved: (r: AdStudentActionResponse) => void
}) {
  const initial = { name: s.name, email: s.email, university_number: s.university_number, major: s.major, study_year: s.study_year, phone: s.phone ?? '' }
  const [form, setForm] = useState(initial)
  const { saving, errors, clearErrors, error, submit } = useSubmit()
  const set = (p: Partial<typeof form>) => { setForm(f => ({ ...f, ...p })); clearErrors(Object.keys(p)) }

  const save = async () => {
    const changes = changedFields(initial, form)
    if (!Object.keys(changes).length) { onClose(); return }
    const res = await submit(() => adminApi.updateStudent(s.id, 'phone' in changes ? { ...changes, phone: form.phone.trim() || null } : changes))
    if (res) onSaved(res)
  }

  return (
    <Modal title="تعديل بيانات الطالب" sub={s.name} width={600} onClose={onClose} onSubmit={() => void save()}
      footer={<>
        <Button type="submit" loading={saving}>حفظ التعديلات</Button>
        <Button type="button" variant="ghost" onClick={onClose}>إلغاء</Button>
      </>}>
      {error && <Alert variant="error">{error}</Alert>}
      <div className="st-form-2">
        <Input id="sd-name" label="الاسم الكامل" required maxLength={100} value={form.name} onChange={e => set({ name: e.target.value })} error={errors.name} />
        <Input id="sd-num" label="الرقم الجامعي" required dir="ltr" inputMode="numeric" maxLength={20} value={form.university_number} onChange={e => set({ university_number: e.target.value })} error={errors.university_number} />
        <Input id="sd-email" label="البريد الإلكتروني" type="email" dir="ltr" required maxLength={100} value={form.email} onChange={e => set({ email: e.target.value })} error={errors.email} />
        <Input id="sd-phone" label="الهاتف" type="tel" dir="ltr" maxLength={20} value={form.phone} onChange={e => set({ phone: e.target.value })} error={errors.phone} />
        <Select id="sd-major" label="القسم" required options={options.majors.map(m => ({ value: m, label: m }))} value={form.major} onChange={e => set({ major: e.target.value })} error={errors.major} />
        <Select id="sd-year" label="السنة الدراسية" required options={options.study_years.map(y => ({ value: y, label: `السنة ${y}` }))} value={form.study_year} onChange={e => set({ study_year: Number(e.target.value) })} error={errors.study_year} />
      </div>
    </Modal>
  )
}

export function AdminStudentsPage() {
  const [params, setParams] = useSearchParams()
  const openId = Number(params.get('id')) || null
  const setOpen = (id: number | null) => setParams(id ? { id: String(id) } : {}, { replace: true })
  const [search, setSearch] = useState('')
  const [major,  setMajor]  = useState('')
  const [year,   setYear]   = useState('')
  const [team,   setTeam]   = useState<Flag>('')
  const [active, setActive] = useState<Flag>('')
  const q = useDebounced(search.trim())
  const filtered = !!(q || major || year || team || active)

  const state = useLoad(() => adminApi.students({ search: q, major, study_year: year, has_team: team, is_active: active }), [q, major, year, team, active])
  const options = useLoad(() => authApi.registerOptions(), []).data

  const { dialog, confirm } = useConfirm()
  const [editing, setEditing] = useState<AdStudent | null>(null)
  const [busyId,  setBusyId]  = useState<number | null>(null)

  const done = (r: AdStudentActionResponse) => {
    if (r.warning) toast.warning(r.message, { description: r.warning, duration: 8000 })
    else toast.success(r.message)
    setEditing(null); setOpen(null)
    void state.reload()
  }
  const toggle = async (s: AdStudent) => {
    if (s.is_active && !await confirm({
      title: `تعطيل حساب «${s.name}»`, confirmLabel: 'تعطيل', danger: true,
      message: `سيُسجَّل خروجه من كل الأجهزة ولن يستطيع الدخول.${s.team ? ` يبقى في فريق «${s.team.name}».` : ''}`,
    })) return
    setBusyId(s.id)
    try { done(await adminApi.setStudentActive(s.id, !s.is_active)) }
    catch (e) { toast.error(e instanceof ApiError ? e.message : 'تعذّر تنفيذ العملية') }
    finally { setBusyId(null) }
  }

  return (
    <StaffPage crumbs={[{ label: 'نظرة عامة', to: '/admin/dashboard' }, { label: 'الطلاب' }]} title="الطلاب" sub="ابحث عن طالب وعدّل بياناته أو حالة حسابه.">
      {dialog}
      {openId && !editing && <StudentDetail key={openId} id={openId} onClose={() => setOpen(null)} onEdit={options ? setEditing : undefined} />}
      {editing && options && <StudentForm student={editing} options={options} onClose={() => setEditing(null)} onSaved={done} />}

      {state.data && (
        <StatCards items={[
          { label: 'كل الطلاب',   value: state.data.summary.total,        sub: 'حسابات مسجّلة',        tone: 'blue' },
          { label: 'ضمن فريق',    value: state.data.summary.with_team,    sub: 'في الفصل الحالي',      tone: 'teal' },
          { label: 'بدون فريق',   value: state.data.summary.without_team, sub: 'في الفصل الحالي',      tone: 'amber' },
          { label: 'حسابات معطّلة', value: state.data.summary.inactive,   sub: 'لا تستطيع الدخول',     tone: 'red' },
        ]} />
      )}

      <div className="st-toolbar">
        <SearchBox value={search} onChange={setSearch} placeholder="ابحث بالاسم أو البريد أو الرقم الجامعي" />
        <FilterSelect label="القسم" value={major} onChange={setMajor} options={(options?.majors ?? []).map(m => ({ value: m, label: m }))} />
        <FilterSelect label="السنة" value={year} onChange={setYear} options={(options?.study_years ?? []).map(y => ({ value: String(y), label: `السنة ${y}` }))} />
        <FilterSelect label="الفريق" value={team} onChange={v => setTeam(v as Flag)} options={[{ value: '1', label: 'ضمن فريق' }, { value: '0', label: 'بدون فريق' }]} />
        <FilterSelect label="الحساب" value={active} onChange={v => setActive(v as Flag)} options={[{ value: '1', label: 'مفعّل' }, { value: '0', label: 'معطّل' }]} />
      </div>

      <LoadState {...state} onRetry={state.reload}>
        {({ students }) => students.length === 0 ? (
          <EmptyState card art={filtered ? 'search' : 'user'} title={filtered ? 'لا توجد نتائج مطابقة' : 'لا يوجد طلاب بعد'} />
        ) : (
          <div className="sl-card">
            <div className="st-table-wrap">
              <table className="st-table">
                <thead><tr><th>الطالب</th><th>الرقم الجامعي</th><th>القسم</th><th>الفريق</th><th>الحساب</th><th /></tr></thead>
                <tbody>
                  {students.map(s => (
                    <tr key={s.id} className={s.is_active ? undefined : 'is-off'}>
                      <td><div className="st-cell-main">{s.name}</div><div className="st-cell-sub"><span className="st-ltr">{s.email}</span></div></td>
                      <td><span className="st-ltr">{s.university_number}</span></td>
                      <td>{s.major}<div className="st-cell-sub">السنة {s.study_year}</div></td>
                      <td>{s.team ? <>{s.team.name}<div className="st-cell-sub">{s.team.role_label}</div></> : '—'}</td>
                      <td><Badge tone={s.is_active ? 'success' : 'muted'}>{s.is_active ? 'مفعّل' : 'معطّل'}</Badge></td>
                      <td>
                        <div className="st-row-actions">
                          <button type="button" className="st-btn" onClick={() => setOpen(s.id)}>التفاصيل</button>
                          <button type="button" className="st-btn" disabled={!options} onClick={() => setEditing(s)}>تعديل</button>
                          <button type="button" className={`st-btn ${s.is_active ? 'danger' : 'ok'}`} disabled={busyId === s.id} onClick={() => void toggle(s)}>
                            {s.is_active ? 'تعطيل' : 'تفعيل'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </LoadState>
    </StaffPage>
  )
}
