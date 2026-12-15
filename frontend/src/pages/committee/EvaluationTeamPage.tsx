import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { committeeApi } from '../../api/committee'
import { useUnsaved } from '../../lib/unsaved'
import { ApiError } from '../../api/client'
import { useCommitteeAuth } from '../../context/StaffAuthContext'
import type { CmEvalStudent, CmEvaluationInput, CmRules, CmTeamEvaluation, CmTeamEvaluationAction, CriterionKey } from '../../types/committee'
import { useLoad } from '../../hooks/useLoad'
import { formatDateTime } from '../../lib/format'
import { StaffPage, LoadState, Badge } from '../../components/layout/StaffPage'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Alert'
import { Input } from '../../components/ui/controls'
import { useConfirm } from '../../components/ui/ConfirmDialog'
import { toast } from '../../components/ui/Toast'

type Draft = Record<CriterionKey, string> & { feedback: string }

const toDraft = (s: CmEvalStudent): Draft => ({
  presentation: s.my_evaluation ? String(s.my_evaluation.presentation) : '',
  technical:    s.my_evaluation ? String(s.my_evaluation.technical) : '',
  qa:           s.my_evaluation ? String(s.my_evaluation.qa) : '',
  feedback:     s.my_evaluation?.feedback ?? '',
})
const same = (a: Draft, b: Draft) => JSON.stringify(a) === JSON.stringify(b)

/** خطأ لكل معيار، أو {} إذا كان الصف صالحاً */
function validate(d: Draft, rules: CmRules): Partial<Record<CriterionKey, string>> {
  const e: Partial<Record<CriterionKey, string>> = {}
  for (const c of rules.criteria) {
    const raw = d[c.key].trim()
    if (!raw) e[c.key] = 'مطلوب'
    else if (!/^\d+(\.\d{1,2})?$/.test(raw)) e[c.key] = 'رقم بمنزلتين كحد أقصى'
    else if (Number(raw) > c.max) e[c.key] = `من 0 إلى ${c.max}`
  }
  return e
}

function StudentCard({ student: s, rules, draft, errors, locked, onChange }: {
  student: CmEvalStudent; rules: CmRules; draft: Draft; locked: boolean
  errors: Partial<Record<CriterionKey, string>>; onChange: (d: Draft) => void
}) {
  const filled = rules.criteria.every(c => draft[c.key].trim() && !isNaN(Number(draft[c.key])))
  const total  = filled ? Math.round(rules.criteria.reduce((n, c) => n + Number(draft[c.key]), 0) * 100) / 100 : null
  const others = s.evaluations.filter(e => !e.is_mine)

  return (
    <section className="sl-card">
      <div className="sl-card-header">
        <div>
          <div className="sl-card-title">{s.name}</div>
          <div className="sl-card-sub">{s.role === 'leader' ? 'قائد الفريق' : 'عضو'} · قيّمه {s.evaluators_count} من {rules.min_evaluators} على الأقل</div>
        </div>
        <div className="st-badges">
          {s.my_evaluation ? <Badge tone="success">قيّمته</Badge> : <Badge tone="muted">لم تقيّمه</Badge>}
          {s.passed !== null && <Badge tone={s.passed ? 'success' : 'danger'}>{s.passed ? 'ناجح' : 'راسب'}</Badge>}
        </div>
      </div>
      <div className="sl-card-body">
        {!locked && (
          <>
            <div className="st-criteria">
              {rules.criteria.map(c => (
                <Input key={c.key} id={`ev-${s.id}-${c.key}`} label={`${c.label} (من ${c.max})`} type="number" inputMode="decimal"
                  min={0} max={c.max} step="0.25" value={draft[c.key]} error={errors[c.key]}
                  onChange={e => onChange({ ...draft, [c.key]: e.target.value })} />
              ))}
              <div className="st-total"><strong>{total ?? '—'}</strong><span>المجموع من 100</span></div>
            </div>
            <div className="field">
              <label className="field-label" htmlFor={`ev-${s.id}-fb`}>ملاحظات للطالب (اختياري)</label>
              <textarea id={`ev-${s.id}-fb`} className="control no-icon" rows={2} maxLength={1000}
                placeholder="تظهر للطالب بدون اسمك بعد اعتماد العلامات" value={draft.feedback}
                onChange={e => onChange({ ...draft, feedback: e.target.value })} />
            </div>
          </>
        )}
        <div className="st-scores">
          <span>علامة اللجنة <strong>{s.committee_score ?? '—'}</strong></span>
          <span>{locked ? 'العلامة النهائية' : 'النهائية المتوقعة'} <strong>{s.final_score ?? '—'}</strong></span>
        </div>
        {(locked ? s.evaluations : others).length > 0 && (
          <div className="st-eval-others">
            {(locked ? s.evaluations : others).map((e, i) => (
              <div key={i}>
                <strong>{e.member}{e.is_mine && ' (أنت)'}: {e.total}</strong>
                {' — '}{rules.criteria.map(c => `${c.label} ${e[c.key]}`).join('، ')}
                {e.feedback && <div>«{e.feedback}»</div>}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

function TeamEvaluation({ data, onUpdate, reload }: { data: CmTeamEvaluation; onUpdate: (d: CmTeamEvaluation) => void; reload: () => Promise<void> }) {
  const { user } = useCommitteeAuth()
  const { dialog, confirm } = useConfirm()
  const { team, supervisor, students, rules, blockers } = data
  const [drafts, setDrafts] = useState<Record<number, Draft>>(() => Object.fromEntries(students.map(s => [s.id, toDraft(s)])))
  const [errors, setErrors] = useState<Record<number, Partial<Record<CriterionKey, string>>>>({})
  const [error,  setError]  = useState('')
  const [busy,   setBusy]   = useState<'save' | 'finalize' | 'reopen' | null>(null)

  const draftOf = (s: CmEvalStudent) => drafts[s.id] ?? toDraft(s)
  const changed = students.filter(s => !same(draftOf(s), toDraft(s)))
  useUnsaved(!team.is_finalized && changed.length > 0)

  const run = async (kind: 'save' | 'finalize' | 'reopen', fn: () => Promise<CmTeamEvaluationAction>) => {
    setBusy(kind); setError('')
    try {
      const res = await fn()
      toast.success(res.message)
      setDrafts(Object.fromEntries(res.students.map(s => [s.id, toDraft(s)])))
      onUpdate(res)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'تعذّر تنفيذ العملية')
      // ربما تغيّرت الحالة من عضو آخر: نجلب الشروط الحالية. ما كتبه المستخدم يبقى في drafts.
      if (e instanceof ApiError && e.status === 422 && kind !== 'save') void reload()
    } finally { setBusy(null) }
  }

  const save = () => {
    const found: typeof errors = {}
    for (const s of changed) {
      const e = validate(draftOf(s), rules)
      if (Object.keys(e).length) found[s.id] = e
    }
    setErrors(found)
    if (Object.keys(found).length) { setError('راجع العلامات الناقصة أو غير الصحيحة'); return }
    const rows: CmEvaluationInput[] = changed.map(s => {
      const d = draftOf(s)
      return { student_id: s.id, presentation: Number(d.presentation), technical: Number(d.technical), qa: Number(d.qa), feedback: d.feedback.trim() || undefined }
    })
    void run('save', () => committeeApi.evaluate(team.id, rows))
  }

  const finalize = async () => {
    if (await confirm({ title: `اعتماد علامات «${team.name}»`, message: 'ستظهر العلامات النهائية للطلاب فوراً، ويتوقف تعديل التقييم.', confirmLabel: 'اعتماد العلامات' })) {
      void run('finalize', () => committeeApi.finalize(team.id))
    }
  }
  const reopen = async () => {
    if (await confirm({ title: 'إلغاء اعتماد العلامات', message: 'ستختفي العلامات النهائية عند الطلاب حتى تعتمدها من جديد.', confirmLabel: 'إلغاء الاعتماد', danger: true })) {
      void run('reopen', () => committeeApi.reopen(team.id))
    }
  }

  return (
    <div className="st-grid-2">
      {dialog}
      <div className="st-stack">
        {error && <Alert variant="error">{error}</Alert>}
        {students.map(s => (
          <StudentCard key={s.id} student={s} rules={rules} draft={draftOf(s)} errors={errors[s.id] ?? {}} locked={team.is_finalized}
            onChange={d => { setError(''); setDrafts(x => ({ ...x, [s.id]: d })); setErrors(x => ({ ...x, [s.id]: {} })) }} />
        ))}
        {!team.is_finalized && (
          <div>
            <Button loading={busy === 'save'} disabled={busy !== null || changed.length === 0} onClick={save}>
              {changed.length > 0 ? `حفظ التقييم (${changed.length})` : 'حفظ التقييم'}
            </Button>
          </div>
        )}
      </div>

      <div className="st-stack">
        <section className="sl-card">
          <div className="sl-card-header"><div className="sl-card-title">الاعتماد النهائي</div></div>
          <div className="sl-card-body">
            {team.is_finalized ? (
              <>
                <p className="st-prose" style={{ fontSize: 'var(--fs-sm)' }}>
                  اعتمدها {team.finalized_by ?? 'رئيس اللجنة'}{team.finalized_at && ` بتاريخ ${formatDateTime(team.finalized_at)}`}.
                </p>
                {user?.is_chair && (
                  <Button variant="danger" className="btn-block" style={{ marginTop: 14 }} loading={busy === 'reopen'} disabled={busy !== null} onClick={() => void reopen()}>
                    إلغاء الاعتماد
                  </Button>
                )}
              </>
            ) : (
              <>
                {blockers.length > 0
                  ? <div className="st-note warning">قبل الاعتماد:<ul>{blockers.map(b => <li key={b}>{b}</li>)}</ul></div>
                  : <div className="st-note">اكتملت كل الشروط{user?.is_chair ? '، ويمكنك اعتماد العلامات.' : '، بانتظار اعتماد رئيس اللجنة.'}</div>}
                {user?.is_chair && (
                  <Button className="btn-block" style={{ marginTop: 14 }} loading={busy === 'finalize'}
                    disabled={busy !== null || !data.can_finalize || changed.length > 0} onClick={() => void finalize()}>
                    اعتماد العلامات
                  </Button>
                )}
                {user?.is_chair && data.can_finalize && changed.length > 0 && <span className="field-hint">احفظ تقييمك أولاً.</span>}
              </>
            )}
          </div>
        </section>

        <section className="sl-card">
          <div className="sl-card-header">
            <div className="sl-card-title">علامة المشرف</div>
            <strong>{supervisor.score} من 100</strong>
          </div>
          <div className="sl-card-body">
            {supervisor.items.length === 0 ? <div className="sl-empty-text">لا توجد مراحل تسليم.</div> : (
              <dl className="st-info">
                {supervisor.items.map(i => (
                  <div key={i.deadline_id}><dt>{i.title}</dt><dd>{i.status === 'graded' ? `${i.grade} من ${i.max_score}` : i.status_label}</dd></div>
                ))}
              </dl>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}

export function CommitteeEvaluationTeamPage() {
  const id = Number(useParams().teamId)
  const state = useLoad(() => committeeApi.teamEvaluation(id), [id])
  const team = state.data?.team

  return (
    <StaffPage
      crumbs={[{ label: 'تقييم العروض', to: '/committee/evaluations' }, { label: team?.name ?? 'تقييم فريق' }]}
      title={team?.name ?? 'تقييم فريق'}
      sub={team && `المشرف: ${team.supervisor ?? '—'}`}
      actions={team && <Badge tone={team.is_finalized ? 'success' : 'warning'}>{team.is_finalized ? 'العلامات معتمدة' : 'قيد التقييم'}</Badge>}
    >
      <LoadState {...state} onRetry={state.reload}>
        {d => <TeamEvaluation key={d.team.id} data={d} onUpdate={state.setData} reload={state.reload} />}
      </LoadState>
    </StaffPage>
  )
}
