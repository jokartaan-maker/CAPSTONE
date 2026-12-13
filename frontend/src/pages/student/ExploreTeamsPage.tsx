import { useEffect, useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import './ExploreTeamsPage.css'
import { teamsApi } from '../../api/teams'
import { joinRequestsApi } from '../../api/joinRequests'
import { ApiError } from '../../api/client'
import type { Team, StoreTeamPayload } from '../../types/api'
import { ideasApi } from '../../api/ideas'
import { authApi } from '../../api/auth'
import { Modal } from '../../components/ui/Modal'
import { FilterSelect } from '../../components/ui/Dropdown'
import type { Idea } from '../../types/api'
import { HeaderBrand } from '../../components/ui/HeaderBrand'
import { Alert } from '../../components/ui/Alert'
import { useToastMessage } from '../../components/ui/Toast'
import { Button } from '../../components/ui/Button'

import { EmptyState } from '../../components/ui/EmptyState'
import { formatDayMonth } from '../../lib/format'
/* ── Team card ── */
function TeamCard({ team, onJoin }: { team: Team; onJoin: (team: Team) => void }) {
  const pct = Math.round((team.members / team.capacity) * 100)
  const full = team.members >= team.capacity

  return (
    <div className="et-card">
      <div className="et-card-head">
        <div>
          <div className="et-card-name">{team.name}</div>
          {team.idea && (
            <div className="et-card-idea">{team.idea.code} · {team.idea.title}</div>
          )}
        </div>
        <span className={`et-card-badge ${full ? 'full' : 'open'}`}>
          {full ? 'مكتمل' : 'متاح'}
        </span>
      </div>

      {team.idea && (
        <div className="et-card-field">{team.idea.field}</div>
      )}

      <div className="et-card-members-row">
        <span className="et-card-members-label">الأعضاء</span>
        <span className="et-card-members-count">{team.members} / {team.capacity}</span>
      </div>
      <div className="et-progress-track">
        <div className="et-progress-fill" style={{ width: `${pct}%`, background: full ? 'var(--danger-solid)' : 'var(--primary)' }} />
      </div>

      {team.supervisor && (
        <div className="et-card-supervisor">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
          </svg>
          {team.supervisor}
        </div>
      )}

      <div className="et-card-footer">
        <span className="et-card-date">
          {formatDayMonth(team.created_at)}
        </span>
        {!full && (
          <button className="btn btn-primary et-join-btn" onClick={() => onJoin(team)}>
            طلب الانضمام
          </button>
        )}
      </div>
    </div>
  )
}

/* ── Create team modal ── */
function CreateTeamModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [name,    setName]    = useState('')
  const [ideaId,  setIdeaId]  = useState<number | null>(null)
  const [ideas,   setIdeas]   = useState<Idea[] | null>(null)
  const [open,    setOpen]    = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error,   setError]   = useState('')
  const [errors,  setErrors]  = useState<Record<string,string>>({})
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // فريق واحد لكل فكرة: نعرض الأفكار غير المحجوزة فقط
    ideasApi.index()
      .then(r => setIdeas(r.ideas.filter(i => i.teams.length === 0)))
      .catch(() => setError('تعذّر تحميل الأفكار، أغلق النافذة وحاول مرة أخرى'))
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  const handleSubmit = async () => {
    const e: Record<string,string> = {}
    if (!name.trim()) e.name = 'اسم الفريق مطلوب'
    if (!ideaId)      e.idea = 'الفكرة مطلوبة'
    if (Object.keys(e).length) { setErrors(e); return }
    setSubmitting(true); setError('')
    try {
      const payload: StoreTeamPayload = { name: name.trim(), idea_id: ideaId! }
      await teamsApi.store(payload)
      onCreated()
    } catch (err) {
      if (err instanceof ApiError) {
        // Backend يرجع validation errors — اعرضها كـ field errors
        if (err.errors) {
          const fe: Record<string,string> = {}
          if (err.errors.name)    fe.name = err.errors.name[0]
          if (err.errors.idea_id) fe.idea = err.errors.idea_id[0]
          if (Object.keys(fe).length) { setErrors(fe); return }
        }
        setError(err.message)
      } else {
        setError('تعذّر إنشاء الفريق')
      }
    } finally { setSubmitting(false) }
  }

  const selected = ideas?.find(i => i.id === ideaId)

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">إنشاء فريق جديد</h2>
            <p className="modal-sub">اختر فكرة من بنك الأفكار وأنشئ فريقك</p>
          </div>
          <button className="modal-close" onClick={onClose}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
        <div className="modal-body">
          {error && <Alert variant="error">{error}</Alert>}
          <div className="field">
            <label className="field-label">اسم الفريق <span className="req">*</span></label>
            <input
              className={`control no-icon${errors.name ? ' has-error' : ''}`}
              placeholder="مثال: فريق أثر"
              value={name}
              onChange={e => setName(e.target.value)}
              autoFocus
            />
            {errors.name && <span className="field-error">{errors.name}</span>}
          </div>
          <div className="field">
            <label className="field-label">الفكرة <span className="req">*</span></label>
            <div className="et-idea-dropdown" ref={ref}>
              <button type="button" className={`et-idea-btn${open?' open':''}`}
                onClick={() => setOpen(o => !o)}>
                <span className={selected ? '' : 'placeholder'}>
                  {selected ? `${selected.code} — ${selected.title}` : '— اختر فكرة من بنك الأفكار —'}
                </span>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={`ideas-dropdown-chevron${open?' rotated':''}`}>
                  <path d="m6 9 6 6 6-6"/>
                </svg>
              </button>
              {open && (
                <div className="et-idea-menu">
                  {ideas?.length === 0 && <div className="et-idea-none">كل الأفكار محجوزة حالياً، يمكنك اقتراح فكرة جديدة من بنك الأفكار.</div>}
                  {ideas?.map(idea => (
                    <button key={idea.id} type="button"
                      className={`et-idea-item${ideaId===idea.id?' active':''}`}
                      onClick={() => { setIdeaId(idea.id); setOpen(false) }}>
                      <span className="et-idea-code">{idea.code}</span>
                      {idea.title}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {errors.idea && <span className="field-error">{errors.idea}</span>}
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>إلغاء</button>
          <Button loading={submitting} onClick={handleSubmit}>إنشاء الفريق</Button>
        </div>
      </div>
    </div>
  )
}

/* ── طلب انضمام مع رسالة اختيارية للقائد ── */
function JoinModal({ team, onClose, onSent }: { team: Team; onClose: () => void; onSent: (msg: string) => void }) {
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [error,   setError]   = useState('')

  const send = async () => {
    setSending(true); setError('')
    try {
      const res = await joinRequestsApi.send(team.id, { message: message.trim() || undefined })
      onSent(res.message)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر إرسال الطلب')
      setSending(false)
    }
  }

  return (
    <Modal title={`الانضمام إلى «${team.name}»`} sub="يصل طلبك إلى قائد الفريق ليوافق عليه." width={460}
      onClose={onClose} onSubmit={() => void send()}
      footer={<>
        <Button type="submit" loading={sending}>إرسال الطلب</Button>
        <Button type="button" variant="ghost" onClick={onClose}>إلغاء</Button>
      </>}>
      {error && <Alert variant="error">{error}</Alert>}
      <div className="field">
        <label className="field-label" htmlFor="join-message">رسالة للقائد (اختياري)</label>
        <textarea id="join-message" className="control no-icon" rows={4} maxLength={500}
          placeholder="عرّف بنفسك ومهاراتك وبماذا ستساعد الفريق"
          value={message} onChange={e => setMessage(e.target.value)} />
        <span className="field-hint">{message.length} من 500 حرف</span>
      </div>
    </Modal>
  )
}

/* ── Main Page ── */
export function ExploreTeamsPage() {
  const [teams,   setTeams]   = useState<Team[]>([])
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState('')
  const [search,  setSearch]  = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [joining, setJoining] = useState<Team | null>(null)
  const [field,   setField]   = useState('')
  const [status,  setStatus]  = useState('')
  const [majors,  setMajors]  = useState<string[]>([])
  const [, setJoinMsg] = useToastMessage()

  const load = async (s = search, f = field, st = status) => {
    setLoading(true); setError('')
    try {
      const res = await teamsApi.explore({ search: s || undefined, field: f || undefined, status: st || undefined })
      setTeams(res.teams)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر تحميل الفرق')
    } finally { setLoading(false) }
  }

  useEffect(() => {
    void load()
    void authApi.registerOptions().then(r => setMajors(r.majors)).catch(() => null)
  }, [])

  const isLoading = loading

  return (
    <div className="db-wrap">
      {joining && (
        <JoinModal team={joining} onClose={() => setJoining(null)}
          onSent={msg => { setJoining(null); setJoinMsg(msg) }} />
      )}
      {showCreate && (
        <CreateTeamModal
          onClose={() => setShowCreate(false)}
          onCreated={() => { setShowCreate(false); void load() }}
        />
      )}

      <header className="db-topbar">
        <div className="db-topbar-breadcrumb">
          <Link to="/student/dashboard">مساحة الطالب</Link>
          <span className="db-topbar-sep">/</span>
          <span className="db-topbar-current">استكشاف الفرق</span>
        </div>
        <HeaderBrand />
      </header>

      <div className="db-body">
        <div className="db-body-inner">

          <div className="db-page-head">
            <div className="db-page-eyebrow">استكشاف الفرق المتاحة</div>
            <h1 className="db-page-title">استكشاف الفرق</h1>
            <p className="db-page-sub">ابحث عن فريق يناسبك أو أنشئ فريقاً جديداً.</p>
          </div>

          {error   && <Alert variant="error">{error}</Alert>}

          <div className="et-toolbar">
            <div className="ideas-search-wrap" style={{flex:1}}>
              <svg className="ideas-search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              <input className="ideas-search-input" placeholder="ابحث باسم الفريق أو الفكرة"
                value={search}
                onChange={e => setSearch(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && void load(search)} />
            </div>
            <button className="btn btn-secondary" onClick={() => void load(search)}>بحث</button>
            <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
              إنشاء فريق
            </button>
          </div>
          <div className="filter-row" style={{ marginBottom:18 }}>
            <FilterSelect label="المجال" value={field} options={majors.map(m => ({ value: m, label: m }))}
              onChange={v => { setField(v); void load(search, v, status) }} />
            <FilterSelect label="المقاعد" value={status} options={[{ value: 'open', label: 'فيها مكان' }, { value: 'full', label: 'مكتملة' }]}
              onChange={v => { setStatus(v); void load(search, field, v) }} />
          </div>

          {isLoading ? (
            <div className="et-grid">
              {[1,2,3,4].map(i => (
                <div key={i} className="et-card">
                  <div className="skel-block" style={{width:'60%',height:16,borderRadius:5,marginBottom:8}}/>
                  <div className="skel-block" style={{width:'85%',height:12,borderRadius:4,marginBottom:14}}/>
                  <div className="skel-block" style={{width:'100%',height:4,borderRadius:999}}/>
                </div>
              ))}
            </div>
          ) : teams.length === 0 ? (
            <EmptyState card art={search || field || status ? 'search' : 'team'}
              title={search || field || status ? 'لا توجد فرق تطابق بحثك' : 'لا توجد فرق بعد'}
              text={search || field || status ? 'غيّر البحث أو الفلاتر لرؤية فرق أخرى.' : 'كن أول من يشكّل فريقاً: اختر فكرة معتمدة من بنك الأفكار وأنشئ فريقك عليها.'}
              action={{ label: 'بنك الأفكار', to: '/student/ideas' }} />
          ) : (
            <div className="et-grid">
              {teams.map(t => <TeamCard key={t.id} team={t} onJoin={setJoining} />)}
            </div>
          )}

        </div>
      </div>
    </div>
  )
}
