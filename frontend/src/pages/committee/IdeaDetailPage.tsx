import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { committeeApi } from '../../api/committee'
import { ApiError } from '../../api/client'
import type { CmIdeaDetail, Vote } from '../../types/committee'
import { useLoad } from '../../hooks/useLoad'
import { formatDate, formatDayMonthTime } from '../../lib/format'
import { StaffPage, LoadState, Badge, InfoList, decisionTone } from '../../components/layout/StaffPage'
import { Modal } from '../../components/ui/Modal'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Alert'
import { toast } from '../../components/ui/Toast'

const MIN_REASON = 10

function VotePanel({ idea, onVoted }: { idea: CmIdeaDetail; onVoted: (i: CmIdeaDetail) => void }) {
  const [busy,      setBusy]      = useState<Vote | null>(null)
  const [error,     setError]     = useState('')
  const [rejecting, setRejecting] = useState(false)
  const [reason,    setReason]    = useState('')
  const mine = idea.my_vote
  const s = idea.votes_summary

  const vote = async (v: Vote) => {
    setBusy(v); setError('')
    try {
      const res = await committeeApi.vote(idea.id, v, v === 'reject' ? reason.trim() : undefined)
      toast.success(res.message)
      setRejecting(false)
      onVoted(res.idea)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'تعذّر تسجيل الصوت')
    } finally { setBusy(null) }
  }

  const openReject = () => { setReason(mine?.reason ?? ''); setError(''); setRejecting(true) }

  return (
    <section className="sl-card">
      <div className="sl-card-header"><div className="sl-card-title">التصويت</div></div>
      <div className="sl-card-body">
        {error && !rejecting && <Alert variant="error">{error}</Alert>}
        <InfoList rows={[
          { label: 'موافق',           value: `${s.approve} من ${s.required}` },
          { label: 'رافض',            value: `${s.reject} من ${s.required}` },
          { label: 'صوتك',            value: mine ? (mine.vote === 'approve' ? 'موافق' : 'رافض') : 'لم تصوّت بعد' },
        ]} />
        {idea.team && (
          <div className="st-note warning" style={{ marginTop: 10 }}>
            على هذه الفكرة فريق «{idea.team.name}»، فلا يمكن إلغاء اعتمادها.
          </div>
        )}
        <div className="st-vote-actions">
          <Button loading={busy === 'approve'} disabled={busy !== null || mine?.vote === 'approve'} onClick={() => void vote('approve')}>
            {mine?.vote === 'approve' ? 'وافقت' : 'موافقة'}
          </Button>
          <Button variant="danger" disabled={busy !== null} onClick={openReject}>
            {mine?.vote === 'reject' ? 'تعديل السبب' : 'رفض'}
          </Button>
        </div>
      </div>

      {rejecting && (
        <Modal title="رفض الفكرة" sub="يظهر السبب للطالب بدون اسمك." onClose={() => setRejecting(false)}
          onSubmit={() => { if (reason.trim().length >= MIN_REASON) void vote('reject') }}
          footer={<>
            <Button type="submit" variant="danger" loading={busy === 'reject'} disabled={reason.trim().length < MIN_REASON}>تأكيد الرفض</Button>
            <Button type="button" variant="ghost" onClick={() => setRejecting(false)}>إلغاء</Button>
          </>}>
          {error && <Alert variant="error">{error}</Alert>}
          <div className="field">
            <label className="field-label" htmlFor="rj-reason">سبب الرفض <span className="req">*</span></label>
            <textarea id="rj-reason" className="control no-icon" rows={5} maxLength={1000} autoFocus
              placeholder="وضّح للطالب ما الذي يحتاج تعديلاً..." value={reason} onChange={e => setReason(e.target.value)} />
            <span className="field-hint">{MIN_REASON} أحرف على الأقل</span>
          </div>
        </Modal>
      )}
    </section>
  )
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return <><h3 className="st-section-title">{title}</h3>{children}</>
}

export function CommitteeIdeaDetailPage() {
  const id = Number(useParams().id)
  const state = useLoad(() => committeeApi.idea(id).then(r => r.idea), [id])
  const idea = state.data

  return (
    <StaffPage
      crumbs={[{ label: 'مراجعة الأفكار', to: '/committee/ideas' }, { label: idea?.code ?? 'تفاصيل الفكرة' }]}
      title={idea?.title ?? 'تفاصيل الفكرة'}
      sub={idea && <>{idea.code} · {idea.field}{idea.academic_term && ` · ${idea.academic_term}`}</>}
      actions={idea && <Badge tone={decisionTone(idea.status)}>{idea.status_label}</Badge>}
    >
      <LoadState {...state} onRetry={state.reload}>
        {i => (
          <div className="st-grid-2">
            <section className="sl-card">
              <div className="sl-card-body">
                <h3 className="st-section-title" style={{ marginTop: 0 }}>الوصف</h3>
                <p className="st-prose">{i.description}</p>
                {i.problem && <Block title="المشكلة"><p className="st-prose">{i.problem}</p></Block>}
                {i.features.length > 0 && <Block title="الوظائف"><ul className="st-bullets">{i.features.map((f, n) => <li key={n}>{f}</li>)}</ul></Block>}
                {i.requirements.length > 0 && <Block title="المتطلبات"><ul className="st-bullets">{i.requirements.map((f, n) => <li key={n}>{f}</li>)}</ul></Block>}
                {i.tech_stack.length > 0 && <Block title="التقنيات"><div className="st-chips">{i.tech_stack.map(t => <span key={t} className="st-chip">{t}</span>)}</div></Block>}
              </div>
            </section>

            <div className="st-stack">
              <VotePanel idea={i} onVoted={state.setData} />

              <section className="sl-card">
                <div className="sl-card-header"><div className="sl-card-title">أصوات الأعضاء</div></div>
                <div className="sl-card-body">
                  {i.votes.length === 0 ? <div className="sl-empty-text">لم يصوّت أحد بعد.</div> : i.votes.map(v => (
                    <div key={v.id} className="st-vote-row">
                      <div className="st-vote-row-head">
                        <span>{v.member.name}{v.is_mine && ' (أنت)'}</span>
                        <Badge tone={v.vote === 'approve' ? 'success' : 'danger'}>{v.vote_label}</Badge>
                      </div>
                      <div className="st-cell-sub">{v.member.role_label} · {formatDayMonthTime(v.voted_at)}</div>
                      {v.reason && <p className="st-vote-reason">{v.reason}</p>}
                    </div>
                  ))}
                </div>
              </section>

              <section className="sl-card">
                <div className="sl-card-header"><div className="sl-card-title">معلومات المقترح</div></div>
                <div className="sl-card-body">
                  <InfoList rows={[
                    { label: 'صاحب الفكرة', value: i.proposed_by ? `${i.proposed_by.name} (${i.proposed_by.university_number})` : 'بنك الأفكار' },
                    ...(i.proposed_by ? [{ label: 'الاختصاص', value: i.proposed_by.major }] : []),
                    { label: 'المشرف المقترح', value: i.supervisor ? i.supervisor.name : '—' },
                    ...(i.supervisor ? [
                      { label: 'اختصاصه',    value: i.supervisor.specialization },
                      { label: 'فرقه الحالية', value: `${i.supervisor.current_teams ?? 0} من ${i.supervisor.max_teams}` },
                    ] : []),
                    { label: 'تاريخ الاقتراح', value: formatDate(i.created_at) },
                  ]} />
                </div>
              </section>
            </div>
          </div>
        )}
      </LoadState>
    </StaffPage>
  )
}
