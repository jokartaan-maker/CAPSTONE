import { useState } from 'react'
import { committeeApi } from '../../api/committee'
import { ApiError, toFieldErrors } from '../../api/client'
import type { CmDeadline, CmDeadlinePayload, CmDeadlineTeam, CmScoreSummary } from '../../types/committee'
import { useLoad } from '../../hooks/useLoad'
import { changedFields } from '../../lib/utils'
import { dayKey, daysLeftLabel, formatDateTime, formatDayMonthTime, parseDate, todayKey } from '../../lib/format'
import { StaffPage, LoadState, Badge, type BadgeTone } from '../../components/layout/StaffPage'
import { Modal } from '../../components/ui/Modal'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Alert'
import { Checkbox, Input } from '../../components/ui/controls'
import { DateField } from '../../components/ui/DateField'
import { TimeField } from '../../components/ui/Dropdown'
import { EmptyState } from '../../components/ui/EmptyState'
import { useConfirm } from '../../components/ui/ConfirmDialog'
import { toast } from '../../components/ui/Toast'

const STATUS_TONE: Record<CmDeadlineTeam['status'], BadgeTone> = {
  not_submitted: 'muted', pending: 'warning', graded: 'success', returned: 'danger',
}

/* ── إضافة / تعديل مرحلة ── */
function DeadlineForm({ deadline, summary, onClose, onSaved }: {
  deadline: CmDeadline | null; summary: CmScoreSummary; onClose: () => void; onSaved: () => void
}) {
  const due = deadline ? parseDate(deadline.due_at) : null
  const pad = (n: number) => String(n).padStart(2, '0')
  const initial = {
    title:       deadline?.title ?? '',
    description: deadline?.description ?? '',
    date:        due ? dayKey(due) : '',
    time:        due ? `${pad(due.getHours())}:${pad(due.getMinutes())}` : '23:59',
    max_score:   deadline ? String(deadline.max_score) : '',
    allow_late:  deadline?.allow_late ?? true,
  }
  const [form,   setForm]   = useState(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error,  setError]  = useState('')
  const [saving, setSaving] = useState(false)
  const set = (p: Partial<typeof form>) => {
    setForm(f => ({ ...f, ...p }))
    setErrors(e => Object.fromEntries(Object.entries(e).filter(([k]) => !(k in p) && !(k === 'due_at' && ('date' in p || 'time' in p)))))
  }

  // المتاح لهذه المرحلة = المتبقي + علامتها الحالية عند التعديل
  const available = summary.remaining + (deadline?.max_score ?? 0)
  const toPayload = (f: typeof form): CmDeadlinePayload => ({
    title: f.title.trim(), description: f.description.trim() || null,
    due_at: `${f.date} ${f.time}`, allow_late: f.allow_late, max_score: Number(f.max_score),
  })

  const submit = async () => {
    const e: Record<string, string> = {}
    if (form.title.trim().length < 3) e.title = 'العنوان 3 أحرف على الأقل'
    if (!form.date || !form.time)     e.due_at = 'حدّد التاريخ والوقت'
    else if (!deadline && parseDate(`${form.date} ${form.time}`) <= new Date()) e.due_at = 'يجب أن يكون الموعد في المستقبل'
    const score = Number(form.max_score)
    if (!Number.isInteger(score) || score < 1) e.max_score = 'أدخل علامة صحيحة أكبر من صفر'
    else if (score > available)                e.max_score = `الحد الأقصى المتاح ${available}`
    setErrors(e); setError('')
    if (Object.keys(e).length) return

    const payload = toPayload(form)
    const changes = deadline ? changedFields(toPayload(initial), payload) : payload
    if (!Object.keys(changes).length) { onClose(); return }
    setSaving(true)
    try {
      const res = deadline
        ? await committeeApi.updateDeadline(deadline.id, changes)
        : await committeeApi.createDeadline(payload)
      toast.success(res.message)
      onSaved()
    } catch (err) {
      const fe = err instanceof ApiError ? toFieldErrors(err.errors) : {}
      setErrors(fe)
      if (!Object.keys(fe).length) setError(err instanceof ApiError ? err.message : 'تعذّر الحفظ')
      setSaving(false)
    }
  }

  return (
    <Modal title={deadline ? 'تعديل المرحلة' : 'مرحلة تسليم جديدة'} onClose={onClose} onSubmit={() => void submit()}
      footer={<>
        <Button type="submit" loading={saving}>{deadline ? 'حفظ التعديلات' : 'إضافة المرحلة'}</Button>
        <Button type="button" variant="ghost" onClick={onClose}>إلغاء</Button>
      </>}>
      {error && <Alert variant="error">{error}</Alert>}
      <Input id="dl-title" label="عنوان المرحلة" required maxLength={150} placeholder="مثال: التقرير الأول"
        value={form.title} onChange={e => set({ title: e.target.value })} error={errors.title} />
      <div className="field">
        <label className="field-label" htmlFor="dl-desc">الوصف</label>
        <textarea id="dl-desc" className="control no-icon" rows={3} maxLength={2000} placeholder="ماذا يجب أن يسلّم الفريق؟"
          value={form.description} onChange={e => set({ description: e.target.value })} />
        {errors.description && <span className="field-error">{errors.description}</span>}
      </div>
      <div className="st-form-2">
        <DateField label="تاريخ التسليم" required clearable={false} value={form.date} onChange={date => set({ date })}
          min={deadline ? undefined : todayKey()} error={errors.due_at} />
        <TimeField id="dl-time" label="الوقت" required value={form.time} onChange={time => set({ time })} />
      </div>
      <Input id="dl-score" label="العلامة العظمى" type="number" required min={1} max={available} step={1}
        hint={`المتاح ${available} من ${summary.max_total}`}
        value={form.max_score} onChange={e => set({ max_score: e.target.value })} error={errors.max_score} />
      <Checkbox id="dl-late" label="السماح بالتسليم بعد الموعد (يُعلَّم كمتأخر)"
        checked={form.allow_late} onChange={e => set({ allow_late: e.target.checked })} />
    </Modal>
  )
}

/* ── حالة كل فريق في مرحلة ── */
function DeadlineTeams({ deadline, onClose }: { deadline: CmDeadline; onClose: () => void }) {
  const state = useLoad(() => committeeApi.deadline(deadline.id).then(r => r.deadline.teams), [deadline.id])
  return (
    <Modal title={deadline.title} sub={formatDateTime(deadline.due_at)} width={780} onClose={onClose}>
      <LoadState {...state} onRetry={state.reload}>
        {teams => teams.length === 0 ? <EmptyState compact art="team" title="لا توجد فرق في الفصل الحالي" /> : (
          <div className="st-table-wrap">
            <table className="st-table">
              <thead><tr><th>الفريق</th><th>الحالة</th><th>العلامة</th><th>وقت التسليم</th></tr></thead>
              <tbody>
                {teams.map(t => (
                  <tr key={t.id}>
                    <td><div className="st-cell-main">{t.name}</div><div className="st-cell-sub">{t.supervisor ?? '—'}</div></td>
                    <td><span className="st-badges"><Badge tone={STATUS_TONE[t.status]}>{t.status_label}</Badge>{t.is_late && <Badge tone="danger">متأخر</Badge>}</span></td>
                    <td>{t.grade !== null ? `${t.grade} من ${deadline.max_score}` : '—'}</td>
                    <td>{t.submitted_at ? formatDayMonthTime(t.submitted_at) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </LoadState>
    </Modal>
  )
}

export function CommitteeDeadlinesPage() {
  const state = useLoad(() => committeeApi.deadlines(), [])
  const { dialog, confirm } = useConfirm()
  const [editing, setEditing] = useState<CmDeadline | 'new' | null>(null)
  const [viewing, setViewing] = useState<CmDeadline | null>(null)
  const summary = state.data?.summary

  const remove = async (d: CmDeadline) => {
    if (!await confirm({ title: `حذف «${d.title}»`, message: 'ستُحذف المرحلة من تقويم كل الفرق.', confirmLabel: 'حذف', danger: true })) return
    try { toast.success((await committeeApi.deleteDeadline(d.id)).message); void state.reload() }
    catch (e) { toast.error(e instanceof ApiError ? e.message : 'تعذّر الحذف') }
  }

  return (
    <StaffPage crumbs={[{ label: 'نظرة عامة', to: '/committee/dashboard' }, { label: 'مراحل التسليم' }]}
      title="مراحل التسليم" sub="المواعيد والعلامات التي تلتزم بها كل فرق الفصل الحالي."
      actions={<Button disabled={!summary || summary.remaining === 0} onClick={() => setEditing('new')}
        title={summary?.remaining === 0 ? 'وُزّعت كل العلامات، عدّل علامة مرحلة أخرى أولاً' : undefined}>+ مرحلة جديدة</Button>}>
      {dialog}
      {editing && summary && (
        <DeadlineForm deadline={editing === 'new' ? null : editing} summary={summary}
          onClose={() => setEditing(null)} onSaved={() => { setEditing(null); void state.reload() }} />
      )}
      {viewing && <DeadlineTeams deadline={viewing} onClose={() => setViewing(null)} />}

      <LoadState {...state} onRetry={state.reload}>
        {({ deadlines, summary: s }) => (
          <>
            <section className="sl-card" style={{ marginBottom: 16 }}>
              <div className="sl-card-body">
                <InfoLine summary={s} />
                <div className={`st-bar${s.remaining === 0 ? ' full' : ''}`}><span style={{ width: `${Math.min(100, s.total_max_score * 100 / s.max_total)}%` }} /></div>
              </div>
            </section>

            {deadlines.length === 0 ? (
              <EmptyState card art="calendar" title="لا توجد مراحل بعد" text="أضف أول مرحلة تسليم ليراها الطلاب والمشرفون."
                action={{ label: 'إضافة مرحلة', onClick: () => setEditing('new') }} />
            ) : (
              <div className="st-list">
                {deadlines.map(d => (
                  <div key={d.id} className="st-item">
                    <div className="st-item-head">
                      <div>
                        <div className="st-item-title">{d.sort_order}. {d.title}</div>
                        <div className="st-item-meta">
                          <span>{formatDateTime(d.due_at)}</span>
                          <span>{d.max_score} علامة</span>
                          <span>{d.allow_late ? 'يُقبل المتأخر' : 'لا يُقبل المتأخر'}</span>
                        </div>
                      </div>
                      <Badge tone={d.is_past ? 'muted' : d.days_left <= 3 ? 'warning' : 'info'}>{d.is_past ? 'انتهى' : daysLeftLabel(d.days_left)}</Badge>
                    </div>
                    {d.description && <p className="st-prose" style={{ marginTop: 8, fontSize: 'var(--fs-sm)' }}>{d.description}</p>}
                    <div className="st-item-foot">
                      <span className="st-cell-sub">
                        {d.stats && `سلّم ${d.stats.teams_submitted} من ${d.stats.teams_total} · قُيّم ${d.stats.graded} · ينتظر ${d.stats.pending} · أُعيد ${d.stats.returned}`}
                      </span>
                      <div className="st-row-actions">
                        <button type="button" className="st-btn" onClick={() => setViewing(d)}>حالة الفرق</button>
                        <button type="button" className="st-btn" onClick={() => setEditing(d)}>تعديل</button>
                        <button type="button" className="st-btn danger" disabled={d.has_submissions}
                          title={d.has_submissions ? 'لا يمكن حذف مرحلة فيها تسليمات' : undefined} onClick={() => void remove(d)}>حذف</button>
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

function InfoLine({ summary: s }: { summary: CmScoreSummary }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 8, fontSize: 'var(--fs-sm)', color: 'var(--fg-2)' }}>
      <span>وُزّعت <strong>{s.total_max_score}</strong> من {s.max_total} علامة</span>
      <span>{s.remaining > 0 ? `المتبقي ${s.remaining}` : 'اكتمل التوزيع'}</span>
    </div>
  )
}
