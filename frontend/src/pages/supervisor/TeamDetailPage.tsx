import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import './TeamDetailPage.css'
import { supTeamsApi } from '../../api/supervisor/teams'
import { useUnsaved } from '../../lib/unsaved'
import { ApiError } from '../../api/client'
import type { SupTeamDetail } from '../../types/supervisor'
import { HeaderBrand } from '../../components/ui/HeaderBrand'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { useToastMessage } from '../../components/ui/Toast'
import { useConfirm } from '../../components/ui/ConfirmDialog'

import { ActivityTimeline } from '../../components/ui/ActivityTimeline'
import { loadSupervisorTeamActivity } from '../../lib/activity'
import { useSupervisorAuth } from '../../context/SupervisorAuthContext'
import { formatDayMonth } from '../../lib/format'
export function SupervisorTeamDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { dialog, confirm } = useConfirm()

  const { supervisor } = useSupervisorAuth()
  const [team,       setTeam]       = useState<SupTeamDetail | null>(null)
  const [loading,    setLoading]    = useState(true)
  const [error,      setError]      = useState('')
  const [,        setMsg]        = useToastMessage()
  const [rejecting,  setRejecting]  = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [showReject, setShowReject] = useState(false)
  useUnsaved(showReject && !!rejectReason.trim())

  const loadTeam = async () => {
    try {
      const res = await supTeamsApi.show(Number(id))
      setTeam(res.team)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر التحميل')
    } finally { setLoading(false) }
  }

  useEffect(() => { void loadTeam() }, [id])

  const handleApprove = async () => {
    if (!team) return
    const ok = await confirm({ title: `اعتماد «${team.name}»`, confirmLabel: 'اعتماد' })
    if (!ok) return
    try { await supTeamsApi.approve(team.id); setMsg('تم اعتماد الفريق!'); void loadTeam() }
    catch (err) { setError(err instanceof ApiError ? err.message : 'خطأ') }
  }

  const handleReject = async () => {
    if (!team || rejectReason.trim().length < 10) return
    setRejecting(true)
    try { await supTeamsApi.reject(team.id, rejectReason.trim()); setMsg('تم رفض الفريق.'); setShowReject(false); void loadTeam() }
    catch (err) { setError(err instanceof ApiError ? err.message : 'خطأ') }
    finally { setRejecting(false) }
  }

  if (loading) return <div className="sl-wrap"><header className="sl-topbar"><HeaderBrand /></header><div className="sl-body"><div className="sl-card"><div className="sl-empty" style={{padding:'52px 16px'}}><div className="sl-empty-text">جارٍ التحميل...</div></div></div></div></div>

  return (
    <div className="sl-wrap">
      {dialog}
      <header className="sl-topbar">
        <div className="sl-topbar-breadcrumb">
          <Link to="/supervisor/teams">فرقي</Link>
          <span className="sl-topbar-sep">/</span>
          <span className="sl-topbar-current">{team?.name ?? '—'}</span>
        </div>
        <HeaderBrand />
      </header>

      <div className="sl-body">
        <div className="sl-body-inner">

          {error && <Alert variant="error">{error}</Alert>}

          {team && (
            <>
              {/* Hero */}
              <div className="sup-team-hero">
                <div className="sup-team-hero-left">
                  <button className="idd-back-btn" onClick={() => navigate(-1)}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
                    العودة
                  </button>
                  <div className="sup-team-hero-name">{team.name}</div>
                  <div className="sup-team-hero-meta">
                    <span className={`sup-badge sup-badge-${team.status}`}>{team.status_label}</span>
                    <span className="sup-team-hero-term">{team.academic_term}</span>
                    <span>{team.members_count}/{team.capacity} أعضاء</span>
                  </div>
                  {team.rejection_reason && (
                    <div className="sup-rejection-note">سبب الرفض: {team.rejection_reason}</div>
                  )}
                </div>
                <div className="sup-team-hero-actions">
                  {team.can_approve && (
                    <Button onClick={handleApprove}>اعتماد الفريق</Button>
                  )}
                  {team.can_reject && (
                    <Button variant="ghost" onClick={() => setShowReject(v => !v)}>رفض</Button>
                  )}
                </div>
              </div>

              {/* Reject form */}
              {showReject && (
                <div className="sl-card" style={{ marginBottom:16 }}>
                  <div className="sl-card-body">
                    <div className="field">
                      <label className="field-label">سبب الرفض <span className="req">*</span></label>
                      <textarea className="control no-icon" rows={3}
                        placeholder="اكتب سبباً واضحاً (10 أحرف على الأقل)..."
                        value={rejectReason} onChange={e => setRejectReason(e.target.value)} />
                    </div>
                    <div style={{ display:'flex', gap:8 }}>
                      <Button loading={rejecting} disabled={rejectReason.trim().length < 10} onClick={handleReject}>تأكيد الرفض</Button>
                      <Button variant="ghost" onClick={() => setShowReject(false)}>إلغاء</Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Two-col layout */}
              <div className="sup-detail-layout">

                {/* Main */}
                <div className="sup-detail-main">

                  {/* Idea */}
                  <div className="sl-card" style={{ marginBottom:14 }}>
                    <div className="sl-card-header"><div className="sl-card-title">فكرة المشروع</div></div>
                    <div className="sl-card-body">
                      <div className="sup-idea-code">{team.idea.code} · {team.idea.field}</div>
                      <div className="sup-idea-title">{team.idea.title}</div>
                      {team.idea.description && <p className="sup-idea-desc">{team.idea.description}</p>}
                      {team.idea.problem && <>
                        <div className="sup-idea-label">المشكلة التي يحلها</div>
                        <p className="sup-idea-desc">{team.idea.problem}</p>
                      </>}
                      {team.idea.features.length > 0 && <>
                        <div className="sup-idea-label">الميزات</div>
                        <ul className="sup-idea-desc sup-idea-list">{team.idea.features.map(f => <li key={f}>{f}</li>)}</ul>
                      </>}
                      {team.idea.tech_stack.length > 0 && (
                        <div className="idd-tech-wrap" style={{ marginTop:10 }}>
                          {team.idea.tech_stack.map(t => <span key={t} className="idd-tech-badge">{t}</span>)}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Progress */}
                  {team.progress && (
                    <div className="sl-card" style={{ marginBottom:14 }}>
                      <div className="sl-card-header">
                        <div className="sl-card-title">تقدم المهام</div>
                        <Link to={`/supervisor/teams/${team.id}/tasks`} className="sl-card-link">إدارة المهام ←</Link>
                      </div>
                      <div className="sl-card-body">
                        <div className="sup-progress-pct">{team.progress.percent}%</div>
                        <div className="et-progress-track" style={{ marginBottom:10 }}>
                          <div className="et-progress-fill" style={{ width:`${team.progress.percent}%`, background:'var(--primary)' }} />
                        </div>
                        <div className="sup-progress-stats">
                          {[
                            { label:'المجموع', val: team.progress.total },
                            { label:'منجزة',   val: team.progress.done },
                            { label:'جارية',   val: team.progress.in_progress },
                            { label:'متبقية',  val: team.progress.todo },
                            { label:'متأخرة',  val: team.progress.overdue },
                          ].map(s => (
                            <div key={s.label} className={`sup-prog-stat${s.label==='متأخرة'&&s.val>0?' warn':''}`}>
                              <span className="sup-prog-val">{s.val}</span>
                              <span className="sup-prog-label">{s.label}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Deadlines */}
                  {team.deadlines.length > 0 && (
                    <div className="sl-card">
                      <div className="sl-card-header"><div className="sl-card-title">مراحل التسليم</div></div>
                      <div className="sup-deadlines-list">
                        {team.deadlines.map(d => (
                          <div key={d.id} className="sup-deadline-row">
                            <div className="sup-deadline-info">
                              <div className="sup-deadline-name">{d.title}</div>
                              <div className="sup-deadline-date">{formatDayMonth(d.due_at)}</div>
                            </div>
                            <div className="sup-deadline-status">
                              {d.submitted ? (
                                d.latest_submission?.is_graded
                                  ? <span className="sup-badge sup-badge-active">مقيَّم · {d.latest_submission.grade}/{d.max_score}</span>
                                  : <span className="sup-badge sup-badge-forming">مُسلَّم</span>
                              ) : (
                                <span className="sup-badge sup-badge-closed">لم يُسلَّم</span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                </div>

                {/* Sidebar */}
                <aside className="sup-detail-side">

                  {/* Members */}
                  <div className="sl-card">
                    <div className="sl-card-header"><div className="sl-card-title">الأعضاء</div></div>
                    <div className="sup-members-list">
                      {team.members.map(m => (
                        <div key={m.id} className="sup-member-row">
                          <div className="db-member-avatar">
                            {m.name.split(' ').slice(0,2).map(w=>w[0]).join('').toUpperCase()}
                          </div>
                          <div>
                            <div className="db-member-name">{m.name}</div>
                            <div className="db-member-role">{m.major ?? '—'}{m.study_year ? ` · السنة ${m.study_year}` : ''} · {m.role_label}</div>
                          </div>
                        </div>
                      ))}
                      {team.external_members.map(m => (
                        <div key={`ext-${m.id}`} className="sup-member-row">
                          <div className="db-member-avatar mt-member-avatar-external">
                            {m.name.split(' ').slice(0,2).map(w=>w[0]).join('').toUpperCase()}
                          </div>
                          <div style={{ minWidth:0 }}>
                            <div className="db-member-name">{m.name}<span className="mt-external-badge">{m.label}</span></div>
                            <div className="db-member-role" style={{ overflowWrap:'anywhere' }}>{m.email}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Notes summary */}
                  {team.notes && (
                    <div className="sl-card" style={{ marginTop:14 }}>
                      <div className="sl-card-header">
                        <div className="sl-card-title">الملاحظات</div>
                        <Link to={`/supervisor/notes?team_id=${team.id}`} className="sl-card-link">عرض</Link>
                      </div>
                      <div className="sl-card-body" style={{ display:'flex', gap:16 }}>
                        <div className="sup-note-stat"><span>{team.notes.open}</span> مفتوحة</div>
                        {team.notes.urgent_open > 0 && <div className="sup-note-stat sup-note-urgent"><span>{team.notes.urgent_open}</span> عاجلة</div>}
                        <div className="sup-note-stat"><span>{team.notes.resolved}</span> مُعالَجة</div>
                      </div>
                    </div>
                  )}

                </aside>
              </div>

              {/* سجل نشاط الفريق */}
              <div style={{ marginTop: 18 }}>
                <ActivityTimeline cardClass="sl-card" reloadKey={team}
                  load={() => loadSupervisorTeamActivity(team, supervisor?.name)} />
              </div>
            </>
          )}

        </div>
      </div>
    </div>
  )
}
