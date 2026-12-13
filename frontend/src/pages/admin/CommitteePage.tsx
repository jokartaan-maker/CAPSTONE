import { useState } from 'react'
import { adminApi } from '../../api/admin'
import { ApiError } from '../../api/client'
import { supAuthApi, type SupervisorRegisterOptions } from '../../api/supervisor/auth'
import type { AdMember, AdMemberActionResponse, AdMemberPayload } from '../../types/admin'
import { useDebounced, useLoad } from '../../hooks/useLoad'
import { useSubmit } from '../../hooks/useSubmit'
import { changedFields } from '../../lib/utils'
import { StaffPage, LoadState, SearchBox, FilterSelect, Badge } from '../../components/layout/StaffPage'
import { Modal } from '../../components/ui/Modal'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Alert'
import { Checkbox, Input, Select } from '../../components/ui/controls'
import { EmptyState } from '../../components/ui/EmptyState'
import { useConfirm } from '../../components/ui/ConfirmDialog'
import { toast } from '../../components/ui/Toast'

function MemberForm({ member, chair, options, onClose, onSaved }: {
  member: AdMember | null; chair: string | null; options: SupervisorRegisterOptions
  onClose: () => void; onSaved: (r: AdMemberActionResponse) => void
}) {
  const initial = {
    name: member?.name ?? '', email: member?.email ?? '', employee_number: member?.employee_number ?? '', phone: member?.phone ?? '',
    academic_title: member?.academic_title ?? '', department: member?.department ?? '', role: member?.role ?? 'member' as AdMember['role'],
  }
  const [form, setForm] = useState(initial)
  const { saving, errors, setErrors, clearErrors, error, submit } = useSubmit()
  const set = (p: Partial<typeof form>) => { setForm(f => ({ ...f, ...p })); clearErrors(Object.keys(p)) }
  const payload = (f: typeof form): AdMemberPayload => ({
    ...f, name: f.name.trim(), email: f.email.trim(), employee_number: f.employee_number.trim() || null, phone: f.phone.trim() || null,
  })

  const save = async () => {
    const e: Record<string, string> = {}
    if (form.name.trim().length < 3) e.name = 'الاسم 3 أحرف على الأقل'
    if (!form.email.trim())          e.email = 'البريد الإلكتروني مطلوب'
    if (!form.academic_title)        e.academic_title = 'اللقب العلمي مطلوب'
    if (!form.department)            e.department = 'القسم مطلوب'
    if (Object.keys(e).length) { setErrors(e); return }

    const changes = changedFields(payload(initial), payload(form))
    if (member && !Object.keys(changes).length) { onClose(); return }
    const res = await submit(() => member ? adminApi.updateMember(member.id, changes) : adminApi.createMember(payload(form)))
    if (res) onSaved(res)
  }

  const isChair = member?.role === 'chair'
  return (
    <Modal title={member ? 'تعديل بيانات العضو' : 'عضو لجنة جديد'} width={600} onClose={onClose} onSubmit={() => void save()}
      sub={member ? member.name : 'يصله بريد إلكتروني ليعيّن كلمة المرور بنفسه.'}
      footer={<>
        <Button type="submit" loading={saving}>{member ? 'حفظ التعديلات' : 'إنشاء الحساب'}</Button>
        <Button type="button" variant="ghost" onClick={onClose}>إلغاء</Button>
      </>}>
      {error && <Alert variant="error">{error}</Alert>}
      <div className="st-form-2">
        <Input id="cm-name" label="الاسم الكامل" required maxLength={100} value={form.name} onChange={e => set({ name: e.target.value })} error={errors.name} />
        <Input id="cm-email" label="البريد الإلكتروني" type="email" dir="ltr" required maxLength={100} value={form.email} onChange={e => set({ email: e.target.value })} error={errors.email} />
        <Select id="cm-title" label="اللقب العلمي" required placeholder="اختر اللقب" options={options.academic_titles} value={form.academic_title} onChange={v => set({ academic_title: v })} error={errors.academic_title} />
        <Select id="cm-dep" label="القسم" required placeholder="اختر القسم" options={options.departments.map(d => ({ value: d, label: d }))} value={form.department} onChange={v => set({ department: v })} error={errors.department} />
        <Input id="cm-emp" label="الرقم الوظيفي" dir="ltr" placeholder="EMP-0060" maxLength={30} value={form.employee_number} onChange={e => set({ employee_number: e.target.value.toUpperCase() })} error={errors.employee_number} />
        <Input id="cm-phone" label="الهاتف" type="tel" dir="ltr" maxLength={20} value={form.phone} onChange={e => set({ phone: e.target.value })} error={errors.phone} />
      </div>
      {isChair
        ? <div className="st-note">هذا العضو رئيس اللجنة. لتغييره، عيّن عضواً آخر رئيساً.</div>
        : <>
          <Checkbox id="cm-chair" label="تعيينه رئيساً للجنة" checked={form.role === 'chair'} error={errors.role}
            disabled={!!member && !member.is_active} onChange={e => set({ role: e.target.checked ? 'chair' : 'member' })} />
          {form.role === 'chair' && chair && <div className="st-note warning">سيصبح {chair} عضواً عادياً.</div>}
        </>}
    </Modal>
  )
}

export function AdminCommitteePage() {
  const [search, setSearch] = useState('')
  const [active, setActive] = useState<'' | '1' | '0'>('')
  const q = useDebounced(search.trim())
  const [role, setRole] = useState('')
  const state = useLoad(() => adminApi.members({ search: q, role, is_active: active }), [q, role, active])
  const options = useLoad(() => supAuthApi.registerOptions(), []).data
  const { dialog, confirm } = useConfirm()
  const [editing, setEditing] = useState<AdMember | 'new' | null>(null)
  const [busyId,  setBusyId]  = useState<number | null>(null)

  const done = (r: AdMemberActionResponse) => { toast.success(r.message); setEditing(null); void state.reload() }
  const act = async (m: AdMember, fn: () => Promise<AdMemberActionResponse>) => {
    setBusyId(m.id)
    try { done(await fn()) }
    catch (e) { toast.error(e instanceof ApiError ? e.message : 'تعذّر تنفيذ العملية') }
    finally { setBusyId(null) }
  }
  const makeChair = async (m: AdMember) => {
    const current = state.data?.summary.chair
    if (await confirm({ title: `تعيين «${m.name}» رئيساً للجنة`, message: current ? `سيصبح ${current} عضواً عادياً.` : undefined, confirmLabel: 'تعيين رئيساً' })) {
      void act(m, () => adminApi.updateMember(m.id, { role: 'chair' }))
    }
  }
  const toggle = async (m: AdMember) => {
    if (m.is_active && !await confirm({
      title: `تعطيل حساب «${m.name}»`, message: 'سيُسجَّل خروجه من كل الأجهزة. تبقى أصواته وتقييماته محفوظة.', confirmLabel: 'تعطيل', danger: true,
    })) return
    void act(m, () => adminApi.setMemberActive(m.id, !m.is_active))
  }

  return (
    <StaffPage crumbs={[{ label: 'نظرة عامة', to: '/admin/dashboard' }, { label: 'أعضاء اللجنة' }]}
      title="أعضاء اللجنة العلمية"
      sub={state.data ? `${state.data.summary.active} مفعّل من ${state.data.summary.total} · الرئيس: ${state.data.summary.chair ?? 'غير معيّن'}` : 'حسابات اللجنة ورئيسها'}
      actions={<Button disabled={!options} onClick={() => setEditing('new')}>+ عضو جديد</Button>}>
      {dialog}
      {editing && options && (
        <MemberForm member={editing === 'new' ? null : editing} chair={state.data?.summary.chair ?? null} options={options}
          onClose={() => setEditing(null)} onSaved={done} />
      )}

      <div className="st-toolbar">
        <SearchBox value={search} onChange={setSearch} placeholder="ابحث بالاسم أو البريد أو الرقم الوظيفي" />
        <FilterSelect label="الدور" value={role} onChange={setRole} options={[{ value: 'chair', label: 'رئيس اللجنة' }, { value: 'member', label: 'عضو' }]} />
        <FilterSelect label="الحساب" value={active} onChange={v => setActive(v as typeof active)} options={[{ value: '1', label: 'مفعّل' }, { value: '0', label: 'معطّل' }]} />
      </div>

      <LoadState {...state} onRetry={state.reload}>
        {({ members }) => members.length === 0 ? (
          <EmptyState card art={q || role || active ? 'search' : 'user'} title={q || role || active ? 'لا توجد نتائج مطابقة' : 'لا يوجد أعضاء بعد'} />
        ) : (
          <div className="sl-card">
            <div className="st-table-wrap">
              <table className="st-table">
                <thead><tr><th>العضو</th><th>القسم</th><th>الدور</th><th>نشاطه</th><th>الحساب</th><th /></tr></thead>
                <tbody>
                  {members.map(m => (
                    <tr key={m.id} className={m.is_active ? undefined : 'is-off'}>
                      <td><div className="st-cell-main">{m.name}</div><div className="st-cell-sub"><span className="st-ltr">{m.email}</span></div></td>
                      <td>{m.department}<div className="st-cell-sub">{m.academic_title_label}</div></td>
                      <td><Badge tone={m.role === 'chair' ? 'info' : 'muted'}>{m.role_label}</Badge></td>
                      <td>{m.activity.idea_votes} صوت<div className="st-cell-sub">{m.activity.evaluations} تقييم</div></td>
                      <td><Badge tone={m.is_active ? 'success' : 'muted'}>{m.is_active ? 'مفعّل' : 'معطّل'}</Badge></td>
                      <td>
                        <div className="st-row-actions">
                          <button type="button" className="st-btn" disabled={!options} onClick={() => setEditing(m)}>تعديل</button>
                          {m.role !== 'chair' && <>
                            {m.is_active && <button type="button" className="st-btn" disabled={busyId === m.id} onClick={() => void makeChair(m)}>تعيين رئيساً</button>}
                            <button type="button" className={`st-btn ${m.is_active ? 'danger' : 'ok'}`} disabled={busyId === m.id} onClick={() => void toggle(m)}>
                              {m.is_active ? 'تعطيل' : 'تفعيل'}
                            </button>
                          </>}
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
