import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import './MyTeamPage.css'
import { teamsApi } from '../../api/teams'
import { joinRequestsApi } from '../../api/joinRequests'
import { authApi } from '../../api/auth'
import { FilterSelect } from '../../components/ui/Dropdown'
import { ApiError, toFieldErrors } from '../../api/client'
import type { MyTeam, MyTeamMember, AvailableStudent, ExternalTeamMember } from '../../types/api'
import { Input } from '../../components/ui/controls'
import { HeaderBrand } from '../../components/ui/HeaderBrand'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { useToastMessage } from '../../components/ui/Toast'
import { useConfirm } from '../../components/ui/ConfirmDialog'

import { EmptyState } from '../../components/ui/EmptyState'
import { ActivityTimeline } from '../../components/ui/ActivityTimeline'
import { loadStudentActivity } from '../../lib/activity'
/* ════════════════════════════════════════
   External member form — إضافة عضو غير مسجّل بالاسم والإيميل
════════════════════════════════════════ */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function ExternalMemberForm({ existingEmails, onAdded }: {
  existingEmails: string[]
  onAdded: (name: string) => void
}) {
  const [name,    setName]    = useState('')
  const [email,   setEmail]   = useState('')
  const [errors,  setErrors]  = useState<Record<string, string>>({})
  const [error,   setError]   = useState('')
  const [, setSuccess] = useToastMessage()
  const [saving,  setSaving]  = useState(false)

  const validate = (): Record<string, string> => {
    const e: Record<string, string> = {}
    const n = name.trim()
    const m = email.trim().toLowerCase()
    if (n.length < 3)        e.name  = 'الاسم يجب أن يكون 3 أحرف على الأقل'
    else if (n.length > 100) e.name  = 'الاسم يجب ألا يتجاوز 100 حرف'
    if (!m)                  e.email = 'البريد الإلكتروني مطلوب'
    else if (!EMAIL_RE.test(m) || m.length > 100) e.email = 'البريد الإلكتروني غير صالح'
    else if (existingEmails.includes(m))          e.email = 'هذا البريد موجود في الفريق بالفعل'
    return e
  }

  const submit = async (ev: FormEvent) => {
    ev.preventDefault()
    setError(''); setSuccess('')
    const e = validate()
    setErrors(e)
    if (Object.keys(e).length > 0) return

    setSaving(true)
    const cleanName = name.trim()
    try {
      await teamsApi.addExternalMember({ name: cleanName, email: email.trim().toLowerCase() })
      setSuccess(`تمت إضافة ${cleanName} إلى الفريق.`)
      setName(''); setEmail(''); setErrors({})
      onAdded(cleanName)
    } catch (err) {
      if (err instanceof ApiError && (err.status === 404 || err.status === 405)) {
        setError('إضافة الأعضاء غير المسجّلين غير مفعّلة على الخادم بعد.')
      } else if (err instanceof ApiError) {
        setErrors(toFieldErrors(err.errors))
        setError(err.message)
      } else {
        setError('تعذّرت إضافة العضو')
      }
    } finally { setSaving(false) }
  }

  return (
    <form onSubmit={submit} noValidate className="mt-external-form">
      <div className="mt-external-note">
        أضف زميلاً لم يسجّل في المنصة بعد. يُحسب ضمن أعضاء الفريق فوراً،
        وعندما يسجّل لاحقاً بنفس البريد الإلكتروني يُربط حسابه بالفريق تلقائياً.
      </div>

      {error   && <Alert variant="error">{error}</Alert>}

      <Input
        id="ext-name"
        label="الاسم الكامل"
        required
        value={name}
        maxLength={100}
        placeholder="مثال: أحمد محمد"
        onChange={e => setName(e.target.value)}
        error={errors.name}
      />
      <Input
        id="ext-email"
        label="البريد الإلكتروني"
        required
        type="email"
        dir="ltr"
        value={email}
        maxLength={100}
        placeholder="name@example.com"
        onChange={e => setEmail(e.target.value)}
        error={errors.email}
      />

      <Button type="submit" loading={saving} style={{ width: '100%' }}>
        إضافة إلى الفريق
      </Button>
    </form>
  )
}

/* ════════════════════════════════════════
   Invite Member Modal
════════════════════════════════════════ */
type InviteTab = 'registered' | 'external'

function InviteMemberModal({ onClose, onInvited, onExternalAdded, existingEmails }: {
  onClose: () => void
  onInvited: () => void
  onExternalAdded: (name: string) => void
  existingEmails: string[]
}) {
  const [tab,        setTab]        = useState<InviteTab>('registered')
  const [students,   setStudents]   = useState<AvailableStudent[]>([])
  const [search,     setSearch]     = useState('')
  const [loading,    setLoading]    = useState(true)
  const [inviting,   setInviting]   = useState<number | null>(null)
  const [error,      setError]      = useState('')
  const [invited,    setInvited]    = useState<number[]>([])
  const [major,      setMajor]      = useState('')
  const [majors,     setMajors]     = useState<string[]>([])
  const [message,    setMessage]    = useState('')

  /* جلب الطلاب المتاحين */
  const loadStudents = async (q = search, m = major) => {
    setLoading(true)
    try {
      const res = await teamsApi.availableStudents({ search: q || undefined, major: m || undefined })
      setStudents(res.students)
    } catch { setError('تعذّر تحميل الطلاب') }
    finally { setLoading(false) }
  }

  useEffect(() => {
    void loadStudents()
    void authApi.registerOptions().then(r => setMajors(r.majors)).catch(() => null)
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  const handleInvite = async (studentId: number) => {
    setInviting(studentId); setError('')
    try {
      await joinRequestsApi.invite({ student_id: studentId, message: message.trim() || undefined })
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
            <h2 className="modal-title">إضافة عضو جديد</h2>
            <p className="modal-sub">
              {tab === 'registered'
                ? 'ابحث عن طالب مسجّل وأرسل له دعوة للانضمام'
                : 'أضف زميلاً غير مسجّل بالمنصة باسمه وبريده الإلكتروني'}
            </p>
          </div>
          <button className="modal-close" onClick={onClose}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <div className="modal-body">
          <div className="mt-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={tab === 'registered'}
              className={`mt-tab${tab === 'registered' ? ' active' : ''}`}
              onClick={() => setTab('registered')}>
              طالب مسجّل بالمنصة
            </button>
            <button type="button" role="tab" aria-selected={tab === 'external'}
              className={`mt-tab${tab === 'external' ? ' active' : ''}`}
              onClick={() => setTab('external')}>
              غير مسجّل (اسم وإيميل)
            </button>
          </div>

          {tab === 'external' ? (
            <ExternalMemberForm existingEmails={existingEmails} onAdded={onExternalAdded} />
          ) : (
          <>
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

          <div className="filter-row" style={{ marginBottom: 14 }}>
            <FilterSelect label="التخصص" value={major} options={majors.map(m => ({ value: m, label: m }))}
              onChange={v => { setMajor(v); void loadStudents(search, v) }} />
          </div>

          <div className="field" style={{ marginBottom: 14 }}>
            <label className="field-label" htmlFor="invite-message">رسالة مع الدعوة (اختياري)</label>
            <textarea id="invite-message" className="control no-icon" rows={2} maxLength={500}
              placeholder="مثال: نحتاج شخصاً للواجهات، ورأينا مهاراتك مناسبة"
              value={message} onChange={e => setMessage(e.target.value)} />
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
            <EmptyState compact art="user" title="لا يوجد طلاب متاحون حالياً"
              text="يمكنك إضافة زميل غير مسجّل باسمه وبريده."
              action={{ label: 'إضافة غير مسجّل', onClick: () => setTab('external') }} />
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
          </>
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
function MemberRow({ member, isLeader, onRemove, onMakeLeader, canManage }:
  { member: MyTeamMember; isLeader: boolean; onRemove: (id:number) => void
    onMakeLeader: (m: MyTeamMember) => void; canManage: boolean }) {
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
          <button className="mt-crown-btn" onClick={() => onMakeLeader(member)} title="نقل القيادة لهذا العضو">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 8l4 10h12l4-10-6 4-4-7-4 7z"/><line x1="6" y1="21" x2="18" y2="21"/>
            </svg>
          </button>
        )}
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

/* ── External (unregistered) member row ── */
function ExternalMemberRow({ member, canManage, onRemove }:
  { member: ExternalTeamMember; canManage: boolean; onRemove: (m: ExternalTeamMember) => void }) {
  return (
    <div className="mt-member">
      <div className="mt-member-avatar mt-member-avatar-external">
        {member.name.split(' ').slice(0,2).map(w=>w[0]).join('').toUpperCase()}
      </div>
      <div className="mt-member-info">
        <div className="mt-member-name">
          {member.name}
          <span className="mt-external-badge">غير مسجّل بالمنصة</span>
        </div>
        <div className="mt-member-meta" dir="ltr" style={{ textAlign: 'right' }}>{member.email}</div>
      </div>
      <div className="mt-member-actions">
        {canManage && (
          <button className="mt-remove-btn" onClick={() => onRemove(member)} title="إزالة من الفريق">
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
  const { dialog, confirm } = useConfirm()
  const [team,       setTeam]       = useState<MyTeam | null>(null)
  const [loading,    setLoading]    = useState(true)
  const [error,      setError]      = useState('')
  const [,        setMsg]        = useToastMessage()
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

  // القائد وحده في الفريق ← المغادرة تحذف الفريق (الخادم يحذفه وتعود الفكرة متاحة)
  const leaderAlone = !!team && team.is_leader && team.team_members.length === 1

  const handleLeave = async () => {
    const ok = await confirm(leaderAlone
      ? {
          title:        'حذف الفريق',
          message:      `أنت العضو الوحيد في «${team?.name}». المغادرة تحذف الفريق نهائياً، وتصبح الفكرة متاحة لفرق أخرى. هل أنت متأكد؟`,
          confirmLabel: 'حذف الفريق والمغادرة',
          danger:       true,
        }
      : {
          title:        'مغادرة الفريق',
          message:      'هل أنت متأكد من مغادرة الفريق؟ لن تتمكن من العودة إلا بطلب انضمام جديد.',
          confirmLabel: 'مغادرة',
          danger:       true,
        })
    if (!ok) return
    setLeaving(true); setError(''); setMsg('')
    try {
      const res = await teamsApi.leave()
      setTeam(null); setMsg(res.message || 'غادرت الفريق بنجاح.')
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

  const handleMakeLeader = async (member: MyTeamMember) => {
    const ok = await confirm({
      title:        'نقل القيادة',
      message:      `سيصبح ${member.name} قائد الفريق، وتصبح أنت عضواً عادياً. لن تتمكن من إدارة الفريق بعدها إلا إذا أعاد القيادة إليك. هل أنت متأكد؟`,
      confirmLabel: 'نقل القيادة',
    })
    if (!ok) return
    setError(''); setMsg('')
    try {
      const res = await teamsApi.transferLeadership({ student_id: member.id })
      setMsg(res.message || `تم نقل القيادة إلى ${member.name}.`)
      void load()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر نقل القيادة')
    }
  }

  const handleRemoveExternal = async (member: ExternalTeamMember) => {
    const ok = await confirm({
      title:        'إزالة العضو',
      message:      `هل أنت متأكد من إزالة ${member.name} من الفريق؟`,
      confirmLabel: 'إزالة',
      danger:       true,
    })
    if (!ok) return
    try {
      await teamsApi.removeExternalMember(member.id)
      setMsg('تمت إزالة العضو.')
      void load()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر إزالة العضو')
    }
  }

  const externalMembers = team?.external_members ?? []
  const existingEmails  = team
    ? [...team.team_members.map(m => m.email), ...externalMembers.map(m => m.email)].map(e => e.toLowerCase())
    : []

  const isLoading = loading

  return (
    <div className="db-wrap">
      {dialog}
      {showInvite && team && team.free_seats > 0 && (
        <InviteMemberModal
          onClose={() => setShowInvite(false)}
          onInvited={() => { setMsg('تم إرسال الدعوة بنجاح!'); void load() }}
          onExternalAdded={name => { setMsg(`تمت إضافة ${name} إلى الفريق.`); void load() }}
          existingEmails={existingEmails}
        />
      )}
      <header className="db-topbar">
        <div className="db-topbar-breadcrumb">
          <Link to="/student/dashboard">مساحة الطالب</Link>
          <span className="db-topbar-sep">/</span>
          <span className="db-topbar-current">فريقي</span>
        </div>
        <HeaderBrand />
      </header>

      <div className="db-body">
        <div className="db-body-inner">

          <div className="db-page-head">
            <h1 className="db-page-title">فريقي</h1>
            <p className="db-page-sub">معلومات فريقك الحالي وأعضاؤه.</p>
          </div>

          {error && <Alert variant="error">{error}</Alert>}

          {isLoading ? (
            <div className="db-card">
              <div className="db-card-body">
                {[1,2,3].map(i => (
                  <div key={i} style={{display:'flex',gap:12,padding:'12px 0',borderBottom:'1px solid var(--line-soft)'}}>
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
            <EmptyState card art="team" title="ما عندك فريق بعد"
              text="انضم لفريق موجود، أو أنشئ فريقك على فكرة معتمدة وصر قائده."
              action={{ label: 'استكشاف الفرق', to: '/student/teams/explore' }}
              secondary={{ label: 'بنك الأفكار', to: '/student/ideas' }} />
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
                    {team.status_label}
                  </span>
                </div>
                <div className="db-card-body">
                  {team.status === 'rejected' && (
                    <Alert variant="error">
                      رفض المشرف اعتماد الفريق{team.rejection_reason ? `: ${team.rejection_reason}` : '.'}
                    </Alert>
                  )}
                  {team.status === 'forming' && (
                    <div className="mt-review-note">
                      الفريق بانتظار اعتماد المشرف. يمكن اعتماده عند اكتمال عضوين على الأقل،
                      ورفع التسليمات متاح بعد الاعتماد.
                    </div>
                  )}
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
                      style={{width:`${(team.members_count/team.capacity)*100}%`, background:'var(--primary)'}}/>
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
                        style={{ fontSize: 'var(--fs-sm)', padding:'5px 14px', gap:6 }}
                        onClick={() => setShowInvite(true)}
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                        </svg>
                        إضافة عضو
                      </button>
                    )}
                  </div>
                </div>
                <div className="mt-members-list">
                  {team.team_members.map(m => (
                    <MemberRow key={m.id} member={m}
                      isLeader={m.role_key === 'leader'}
                      canManage={team.is_leader}
                      onRemove={handleRemove}
                      onMakeLeader={m => void handleMakeLeader(m)} />
                  ))}
                  {externalMembers.map(m => (
                    <ExternalMemberRow key={`ext-${m.id}`} member={m}
                      canManage={team.is_leader}
                      onRemove={m => void handleRemoveExternal(m)} />
                  ))}
                </div>
                <div className="mt-leave-wrap">
                  {!team.is_leader ? (
                    <Button variant="ghost" loading={leaving} onClick={handleLeave}>
                      مغادرة الفريق
                    </Button>
                  ) : leaderAlone ? (
                    <Button variant="danger" loading={leaving} onClick={handleLeave}>
                      حذف الفريق والمغادرة
                    </Button>
                  ) : (
                    <div className="mt-leave-hint">
                      لمغادرة الفريق، انقل القيادة أولاً لأحد الأعضاء عبر زر التاج
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <path d="M2 8l4 10h12l4-10-6 4-4-7-4 7z"/>
                      </svg>
                      بجانب اسمه.
                    </div>
                  )}
                </div>
              </div>

            </div>
          )}

          {/* سجل نشاط الفريق */}
          {!isLoading && team && (
            <div style={{ marginTop: 18 }}>
              <ActivityTimeline load={loadStudentActivity} reloadKey={team} />
            </div>
          )}

        </div>
      </div>
    </div>
  )
}
