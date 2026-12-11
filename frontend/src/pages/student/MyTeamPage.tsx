import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './MyTeamPage.css'
import { teamsApi } from '../../api/teams'
import { joinRequestsApi } from '../../api/joinRequests'
import { ApiError } from '../../api/client'
import type { MyTeam, MyTeamMember, AvailableStudent } from '../../types/api'
import { CapstoneLogotype } from '../../components/ui/CapstoneLogotype'
import { usePageLoader } from '../../hooks/usePageLoader'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { useConfirm } from '../../components/ui/ConfirmDialog'

/* ════════════════════════════════════════
   Invite Member Modal
════════════════════════════════════════ */
function InviteMemberModal({ onClose, onInvited }: {
  onClose: () => void
  onInvited: () => void
}) {
  const [students,   setStudents]   = useState<AvailableStudent[]>([])
  const [search,     setSearch]     = useState('')
  const [loading,    setLoading]    = useState(true)
  const [inviting,   setInviting]   = useState<number | null>(null)
  const [error,      setError]      = useState('')
  const [invited,    setInvited]    = useState<number[]>([])

  /* جلب الطلاب المتاحين */
  const loadStudents = async (q = '') => {
    setLoading(true)
    try {
      const res = await teamsApi.availableStudents({ search: q || undefined })
      setStudents(res.students)
    } catch { setError('تعذّر تحميل الطلاب') }
    finally { setLoading(false) }
  }

  useEffect(() => {
    void loadStudents()
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  const handleInvite = async (studentId: number) => {
    setInviting(studentId); setError('')
    try {
      await joinRequestsApi.invite({ student_id: studentId })
      setInvited(prev => [...prev, studentId])
      onInvited()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر إرسال الدعوة')
    } finally { setInviting(null) }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()} style={{ maxWidth: 500 }}>

        <div className="modal-header">
          <div>
            <h2 className="modal-title">دعوة عضو جديد</h2>
            <p className="modal-sub">ابحث عن طالب متاح وأرسل له دعوة للانضمام</p>
          </div>
          <button className="modal-close" onClick={onClose}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <div className="modal-body">
          {error && <Alert variant="error">{error}</Alert>}

          {/* Search */}
          <div className="ideas-search-wrap" style={{ marginBottom: 14 }}>
            <svg className="ideas-search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <input
              className="ideas-search-input"
              placeholder="ابحث باسم الطالب أو تخصصه"
              value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && void loadStudents(search)}
            />
          </div>

          {/* Students list */}
          {loading ? (
            <div className="mt-invite-list">
              {[1,2,3].map(i => (
                <div key={i} className="mt-invite-row">
                  <div className="skel-block" style={{ width:38, height:38, borderRadius:'50%', flexShrink:0 }}/>
                  <div style={{ flex:1 }}>
                    <div className="skel-block" style={{ width:'50%', height:13, borderRadius:4, marginBottom:6 }}/>
                    <div className="skel-block" style={{ width:'70%', height:10, borderRadius:4 }}/>
                  </div>
                </div>
              ))}
            </div>
          ) : students.length === 0 ? (
            <div className="db-empty" style={{ padding: '24px 0' }}>
              <div className="db-empty-emoji">👤</div>
              <div className="db-empty-text">لا يوجد طلاب متاحون حالياً</div>
            </div>
          ) : (
            <div className="mt-invite-list">
              {students.map(s => {
                const isInvited = invited.includes(s.id)
                return (
                  <div key={s.id} className="mt-invite-row">
                    <div className="mt-invite-avatar">
                      {s.name.split(' ').slice(0,2).map(w=>w[0]).join('').toUpperCase()}
                    </div>
                    <div className="mt-invite-info">
                      <div className="mt-invite-name">{s.name}</div>
                      <div className="mt-invite-meta">
                        {s.major ?? '—'}
                        {s.study_year ? ` · السنة ${s.study_year}` : ''}
                      </div>
                      {s.skills.length > 0 && (
                        <div className="mt-member-skills" style={{ marginTop: 4 }}>
                          {s.skills.slice(0,3).map(sk => (
                            <span key={sk} className="mt-skill">{sk}</span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="mt-invite-action">
                      {isInvited ? (
                        <span className="mt-invited-badge">
                          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="20 6 9 17 4 12"/>
                          </svg>
                          أُرسلت
                        </span>
                      ) : (
                        <button
                          className="btn btn-primary mt-invite-btn"
                          disabled={inviting === s.id}
                          onClick={() => void handleInvite(s.id)}
                        >
                          {inviting === s.id ? '...' : 'دعوة'}
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" style={{ width:'100%' }} onClick={onClose}>
            إغلاق
          </button>
        </div>

      </div>
    </div>
  )
}

/* ── Member row ── */
function MemberRow({ member, isLeader, onRemove, canManage }:
  { member: MyTeamMember; isLeader: boolean; onRemove: (id:number) => void; canManage: boolean }) {
  return (
    <div className="mt-member">
      <div className="mt-member-avatar">
        {member.name.split(' ').slice(0,2).map(w=>w[0]).join('').toUpperCase()}
      </div>
      <div className="mt-member-info">
        <div className="mt-member-name">
          {member.name}
          {member.is_me && <span className="mt-me-badge">أنا</span>}
        </div>
        <div className="mt-member-meta">{member.major ?? '—'} · {member.role}</div>
        {member.skills.length > 0 && (
          <div className="mt-member-skills">
            {member.skills.slice(0,3).map(s => <span key={s} className="mt-skill">{s}</span>)}
          </div>
        )}
      </div>
      <div className="mt-member-actions">
        {isLeader && <span className="mt-leader-badge">قائد</span>}
        {canManage && !member.is_me && !isLeader && (
          <button className="mt-remove-btn" onClick={() => onRemove(member.id)} title="إزالة من الفريق">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        )}
      </div>
    </div>
  )
}

export function MyTeamPage() {
  const pageLoading = usePageLoader(350)
  const { dialog, confirm } = useConfirm()
  const [team,       setTeam]       = useState<MyTeam | null>(null)
  const [loading,    setLoading]    = useState(true)
  const [error,      setError]      = useState('')
  const [msg,        setMsg]        = useState('')
  const [leaving,    setLeaving]    = useState(false)
  const [showInvite, setShowInvite] = useState(false)

  const load = async () => {
    setLoading(true); setError('')
    try {
      const res = await teamsApi.myTeam()
      setTeam(res.team ?? null)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر تحميل بيانات الفريق')
    } finally { setLoading(false) }
  }

  useEffect(() => { void load() }, [])

  const handleLeave = async () => {
    const ok = await confirm({
      title:        'مغادرة الفريق',
      message:      'هل أنت متأكد من مغادرة الفريق؟ لن تتمكن من العودة إلا بطلب انضمام جديد.',
      confirmLabel: 'مغادرة',
      danger:       true,
    })
    if (!ok) return
    setLeaving(true)
    try {
      await teamsApi.leave()
      setTeam(null); setMsg('غادرت الفريق بنجاح.')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر مغادرة الفريق')
    } finally { setLeaving(false) }
  }

  const handleRemove = async (studentId: number) => {
    const ok = await confirm({
      title:        'إزالة العضو',
      message:      'هل أنت متأكد من إزالة هذا العضو من الفريق؟',
      confirmLabel: 'إزالة',
      danger:       true,
    })
    if (!ok) return
    try {
      await teamsApi.removeMember(studentId)
      setMsg('تمت إزالة العضو.')
      void load()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر إزالة العضو')
    }
  }

  const isLoading = loading || pageLoading

  return (
    <div className="db-wrap">
      {dialog}
      {showInvite && team && team.free_seats > 0 && (
        <InviteMemberModal
          onClose={() => setShowInvite(false)}
          onInvited={() => { setMsg('تم إرسال الدعوة بنجاح!'); void load() }}
        />
      )}
      <header className="db-topbar">
        <div className="db-topbar-breadcrumb">
          <Link to="/student/dashboard">مساحة الطالب</Link>
          <span className="db-topbar-sep">/</span>
          <span className="db-topbar-current">فريقي</span>
        </div>
        <CapstoneLogotype height={36} />
      </header>

      <div className="db-body">
        <div className="db-body-inner">

          <div className="db-page-head">
            <h1 className="db-page-title">فريقي</h1>
            <p className="db-page-sub">معلومات فريقك الحالي وأعضاؤه.</p>
          </div>

          {error && <Alert variant="error">{error}</Alert>}
          {msg   && <Alert variant="success">{msg}</Alert>}

          {isLoading ? (
            <div className="db-card">
              <div className="db-card-body">
                {[1,2,3].map(i => (
                  <div key={i} style={{display:'flex',gap:12,padding:'12px 0',borderBottom:'1px solid #f0f2f5'}}>
                    <div className="skel-block" style={{width:40,height:40,borderRadius:'50%',flexShrink:0}}/>
                    <div style={{flex:1}}>
                      <div className="skel-block" style={{width:'50%',height:13,borderRadius:4,marginBottom:7}}/>
                      <div className="skel-block" style={{width:'70%',height:11,borderRadius:4}}/>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : !team ? (
            <div className="db-card">
              <div className="db-empty" style={{padding:'52px 16px'}}>
                <div className="db-empty-emoji">👥</div>
                <div className="db-empty-text">أنت لست في فريق حالياً</div>
                <Link to="/student/teams/explore" className="btn btn-primary" style={{marginTop:14}}>
                  استكشاف الفرق
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-layout">

              {/* بطاقة الفريق */}
              <div className="db-card mt-info-card">
                <div className="db-card-header">
                  <div>
                    <div className="db-card-title">{team.name}</div>
                    <div className="db-card-sub">{team.academic_term ?? '—'}</div>
                  </div>
                  <span className={`mt-status-badge ${team.status}`}>
                    {team.status === 'forming' ? 'قيد التشكيل' : team.status === 'active' ? 'نشط' : 'مكتمل'}
                  </span>
                </div>
                <div className="db-card-body">
                  {team.idea && (
                    <div className="mt-idea-box">
                      <div className="mt-idea-code">{team.idea.code}</div>
                      <div className="mt-idea-title">{team.idea.title}</div>
                      <div className="mt-idea-field">{team.idea.field}</div>
                      {team.idea.tech_stack.length > 0 && (
                        <div className="mt-idea-tags">
                          {team.idea.tech_stack.map(t => <span key={t} className="idea-tag">{t}</span>)}
                        </div>
                      )}
                    </div>
                  )}
                  {team.supervisor && (
                    <div className="mt-supervisor-box">
                      <div className="mt-supervisor-label">المشرف الأكاديمي</div>
                      <div className="mt-supervisor-name">{team.supervisor.name}</div>
                      {team.supervisor.title && <div className="mt-supervisor-title">{team.supervisor.title}</div>}
                    </div>
                  )}
                  <div className="mt-seats-row">
                    <span className="mt-seats-label">المقاعد المتاحة</span>
                    <span className="mt-seats-val">{team.free_seats} / {team.capacity}</span>
                  </div>
                  <div className="et-progress-track" style={{marginTop:6}}>
                    <div className="et-progress-fill"
                      style={{width:`${(team.members_count/team.capacity)*100}%`, background:'#0b1f35'}}/>
                  </div>
                </div>
              </div>

              {/* الأعضاء */}
              <div className="db-card">
                <div className="db-card-header">
                  <div className="db-card-title">أعضاء الفريق</div>
                  <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                    {team.is_leader && team.pending_requests != null && team.pending_requests > 0 && (
                      <Link to="/student/join-requests" className="mt-pending-link">
                        {team.pending_requests} طلب انضمام
                      </Link>
                    )}
                    {team.is_leader && team.free_seats > 0 && (
                      <button
                        className="btn btn-primary"
                        style={{ fontSize:12, padding:'5px 14px', gap:6 }}
                        onClick={() => setShowInvite(true)}
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                        </svg>
                        دعوة عضو
                      </button>
                    )}
                  </div>
                </div>
                <div className="mt-members-list">
                  {team.team_members.map(m => (
                    <MemberRow key={m.id} member={m}
                      isLeader={m.role_key === 'leader'}
                      canManage={team.is_leader}
                      onRemove={handleRemove} />
                  ))}
                </div>
                {!team.is_leader && (
                  <div className="mt-leave-wrap">
                    <Button variant="ghost" loading={leaving} onClick={handleLeave}>
                      مغادرة الفريق
                    </Button>
                  </div>
                )}
              </div>

            </div>
          )}

        </div>
      </div>
    </div>
  )
}
