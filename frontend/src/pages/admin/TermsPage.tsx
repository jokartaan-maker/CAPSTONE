import { useState } from 'react'
import { adminApi } from '../../api/admin'
import { ApiError } from '../../api/client'
import type { AdTerm, AdTermPayload, AdTermsResponse } from '../../types/admin'
import { useLoad } from '../../hooks/useLoad'
import { useSubmit } from '../../hooks/useSubmit'
import { changedFields } from '../../lib/utils'
import { formatDate, parseDate } from '../../lib/format'
import { StaffPage, LoadState, Badge } from '../../components/layout/StaffPage'
import { Modal } from '../../components/ui/Modal'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Alert'
import { Input, Select } from '../../components/ui/controls'
import { DateField } from '../../components/ui/DateField'
import { EmptyState } from '../../components/ui/EmptyState'
import { useConfirm } from '../../components/ui/ConfirmDialog'
import { toast } from '../../components/ui/Toast'

function TermForm({ term, semesters, onClose, onSaved }: {
  term: AdTerm | null; semesters: AdTermsResponse['semesters']; onClose: () => void; onSaved: (message: string) => void
}) {
  const initial: AdTermPayload = {
    academic_year: term?.academic_year ?? '', semester: term?.semester ?? '',
    start_date: term?.start_date ?? '', end_date: term?.end_date ?? '',
  }
  const [form, setForm] = useState(initial)
  const { saving, errors, setErrors, clearErrors, error, submit } = useSubmit()
  const set = (p: Partial<AdTermPayload>) => { setForm(f => ({ ...f, ...p })); clearErrors(Object.keys(p)) }

  const save = async () => {
    const e: Record<string, string> = {}
    const m = /^(\d{4})-(\d{4})$/.exec(form.academic_year.trim())
    if (!m || Number(m[2]) !== Number(m[1]) + 1) e.academic_year = 'اكتبها بهذا الشكل: 2026-2027'
    if (!form.semester)   e.semester = 'اختر الفصل'
    if (!form.start_date) e.start_date = 'تاريخ البداية مطلوب'
    if (!form.end_date)   e.end_date = 'تاريخ النهاية مطلوب'
    else if (form.start_date && form.end_date <= form.start_date) e.end_date = 'يجب أن يكون بعد تاريخ البداية'
    if (Object.keys(e).length) { setErrors(e); return }

    const payload = { ...form, academic_year: form.academic_year.trim() }
    const changes = changedFields(initial, payload)
    if (term && !Object.keys(changes).length) { onClose(); return }
    const res = await submit(() => term ? adminApi.updateTerm(term.id, changes) : adminApi.createTerm(payload))
    if (res) onSaved(res.message)
  }

  return (
    <Modal title={term ? 'تعديل الفصل' : 'فصل دراسي جديد'} sub={term ? term.name : 'يُضاف غير مفعّل، ثم تفعّله عندما يبدأ.'}
      onClose={onClose} onSubmit={() => void save()}
      footer={<>
        <Button type="submit" loading={saving}>{term ? 'حفظ التعديلات' : 'إضافة الفصل'}</Button>
        <Button type="button" variant="ghost" onClick={onClose}>إلغاء</Button>
      </>}>
      {error && <Alert variant="error">{error}</Alert>}
      <div className="st-form-2">
        <Input id="tm-year" label="السنة الدراسية" required dir="ltr" placeholder="2026-2027" maxLength={9} value={form.academic_year}
          onChange={e => set({ academic_year: e.target.value })} error={errors.academic_year} />
        <Select id="tm-sem" label="الفصل" required placeholder="اختر الفصل" options={semesters} value={form.semester}
          onChange={e => set({ semester: e.target.value })} error={errors.semester} />
        <DateField label="تاريخ البداية" required clearable={false} value={form.start_date} onChange={start_date => set({ start_date })} error={errors.start_date} />
        <DateField label="تاريخ النهاية" required clearable={false} min={form.start_date || undefined} value={form.end_date} onChange={end_date => set({ end_date })} error={errors.end_date} />
      </div>
    </Modal>
  )
}

export function AdminTermsPage() {
  const state = useLoad(() => adminApi.terms(), [])
  const { dialog, confirm } = useConfirm()
  const [editing, setEditing] = useState<AdTerm | 'new' | null>(null)
  const [busyId,  setBusyId]  = useState<number | null>(null)

  const done = (message: string) => { toast.success(message); setEditing(null); void state.reload() }
  const act = async (t: AdTerm, fn: () => Promise<{ message: string }>) => {
    setBusyId(t.id)
    try { done((await fn()).message) }
    catch (e) { toast.error(e instanceof ApiError ? e.message : 'تعذّر تنفيذ العملية') }
    finally { setBusyId(null) }
  }
  const activate = async (t: AdTerm) => {
    const current = state.data?.current
    if (await confirm({
      title: `تفعيل «${t.name}»`, confirmLabel: 'تفعيل الفصل',
      message: current ? `سيصبح الفصل الحالي بدلاً من «${current}»، وتنتقل كل البوابات إلى أفكاره وفرقه ومواعيده.` : 'سيصبح الفصل الحالي في كل البوابات.',
    })) void act(t, () => adminApi.activateTerm(t.id))
  }
  const remove = async (t: AdTerm) => {
    if (await confirm({ title: `حذف «${t.name}»`, message: 'لا يمكن التراجع عن الحذف.', confirmLabel: 'حذف', danger: true })) {
      void act(t, () => adminApi.deleteTerm(t.id))
    }
  }

  return (
    <StaffPage crumbs={[{ label: 'نظرة عامة', to: '/admin/dashboard' }, { label: 'الفصول الدراسية' }]}
      title="الفصول الدراسية" sub="يعمل النظام على فصل حالي واحد، وتبقى بيانات الفصول السابقة محفوظة."
      actions={<Button disabled={!state.data} onClick={() => setEditing('new')}>+ فصل جديد</Button>}>
      {dialog}
      {editing && state.data && (
        <TermForm term={editing === 'new' ? null : editing} semesters={state.data.semesters} onClose={() => setEditing(null)} onSaved={done} />
      )}
      <LoadState {...state} onRetry={state.reload}>
        {({ terms, current }) => (
          <>
            {!current && terms.length > 0 && <Alert variant="warning">لا يوجد فصل حالي. فعّل فصلاً حتى تعمل بقية البوابات.</Alert>}
            {terms.length === 0 ? (
              <EmptyState card art="calendar" title="لا توجد فصول بعد" action={{ label: 'إضافة فصل', onClick: () => setEditing('new') }} />
            ) : (
              <div className="st-list">
                {terms.map(t => (
                  <div key={t.id} className="st-item">
                    <div className="st-item-head">
                      <div>
                        <div className="st-item-title">{t.name}</div>
                        <div className="st-item-meta">
                          <span>{formatDate(parseDate(t.start_date))} – {formatDate(parseDate(t.end_date))}</span>
                        </div>
                      </div>
                      {t.is_current && <Badge tone="success">الفصل الحالي</Badge>}
                    </div>
                    <div className="st-item-foot">
                      <span className="st-cell-sub">الأفكار: {t.counts.ideas} · الفرق: {t.counts.teams} · مراحل التسليم: {t.counts.deadlines}</span>
                      <div className="st-row-actions">
                        {!t.is_current && <button type="button" className="st-btn ok" disabled={busyId === t.id} onClick={() => void activate(t)}>تفعيل</button>}
                        <button type="button" className="st-btn" onClick={() => setEditing(t)}>تعديل</button>
                        {!t.is_current && (
                          <button type="button" className="st-btn danger" disabled={!t.can_delete || busyId === t.id}
                            title={t.can_delete ? undefined : 'لا يمكن حذف فصل فيه بيانات'} onClick={() => void remove(t)}>حذف</button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </LoadState>
    </StaffPage>
  )
}
