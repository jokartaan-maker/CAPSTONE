import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import './NotesPage.css'
import { supNotesApi } from '../../api/supervisor/notes'
import { supTeamsApi } from '../../api/supervisor/teams'
import { supSubmissionsApi } from '../../api/supervisor/submissions'
import { supTasksApi } from '../../api/supervisor/tasks'
import { useUnsaved } from '../../lib/unsaved'
import { ApiError } from '../../api/client'
import type { SupNote, SupTeam } from '../../types/supervisor'
import { HeaderBrand } from '../../components/ui/HeaderBrand'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { useToastMessage } from '../../components/ui/Toast'
import { useConfirm } from '../../components/ui/ConfirmDialog'

import { CountUp } from '../../components/ui/CountUp'
import { EmptyState } from '../../components/ui/EmptyState'
import { deleteWithUndo, useHidden } from '../../lib/undo'
import { formatDayMonth } from '../../lib/format'
import { Dropdown, FilterSelect, type DropdownOption } from '../../components/ui/Dropdown'

const PRIORITIES = [
  { value: 'normal',    label: 'عادية' },
  { value: 'important', label: 'مهمة' },
  { value: 'urgent',    label: 'عاجلة' },
]
/* ── ربط الملاحظة بتسليم أو مهمة: القيمة "submission:3" أو "task:5" أو فارغة ── */
type Related = SupNote['related']
const linkValue = (r: Related) => r ? `${r.type}:${r.id}` : ''
const linkPayload = (v: string) => {
  const [type, id] = v.split(':')
  return { submission_id: type === 'submission' ? Number(id) : null, task_id: type === 'task' ? Number(id) : null }
}

function LinkField({ teamId, value, onChange, current }: {
  teamId: number | null; value: string; onChange: (v: string) => void
  /** الربط المحفوظ: قد يكون إصداراً أقدم لا تعيده قائمة التسليمات */
  current?: Related
}) {
  const [options, setOptions] = useState<DropdownOption[]>([])
  const [loading, setLoading] = useState(false)
  useEffect(() => {
    let alive = true
    setOptions([]); setLoading(!!teamId)
    if (teamId) void Promise.all([
      supSubmissionsApi.index({ team_id: teamId }).then(r => r.submissions).catch(() => []),
      supTasksApi.index(teamId).then(r => r.tasks).catch(() => []),
    ]).then(([subs, tasks]) => {
      if (!alive) return
      setLoading(false)
      setOptions([
        ...subs.map(s => ({ value: `submission:${s.id}`, label: `تسليم: ${s.deadline.title} (الإصدار ${s.version})` })),
        ...tasks.map(t => ({ value: `task:${t.id}`, label: `مهمة: ${t.title}` })),
      ])
    })
    return () => { alive = false }
  }, [teamId])
  const saved = current && !options.some(o => o.value === linkValue(current)) ? [{ value: linkValue(current), label: current.label }] : []
  return (
    <div className="field">
      <label className="field-label">مرتبطة بـ (اختياري)</label>
      <Dropdown label="مرتبطة بـ" value={value} onChange={onChange}
        options={[{ value: '', label: teamId ? 'ملاحظة عامة للفريق' : 'اختر الفريق أولاً' }, ...saved, ...options]} />
      {loading && <span className="field-hint">جارٍ تحميل تسليمات الفريق ومهامه…</span>}
    </div>
  )
}

function PBadge({ p, l }: { p: string; l: string }) {
  const cls = p === 'urgent' ? 'sn-badge-urgent' : p === 'important' ? 'sn-badge-important' : 'sn-badge-normal'
  return <span className={`sn-badge ${cls}`}>{l}</span>
}

function NoteDetail({ id, onBack }: { id: number; onBack: () => void }) {
  const { dialog, confirm } = useConfirm()
  const [note,    setNote]    = useState<SupNote | null>(null)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState('')
  const [,     setMsg]     = useToastMessage()
  const [reply,   setReply]   = useState('')
  const [sending, setSending] = useState(false)
  useUnsaved(!!reply.trim())

  const load = async () => {
    try { const r = await supNotesApi.show(id); setNote(r.note) }
    catch (err) { setError(err instanceof ApiError ? err.message : 'خطأ') }
    finally { setLoading(false) }
  }
  useEffect(() => { void load() }, [id])

  const handleReply = async () => {
    if (!reply.trim()) return
    setSending(true)
    try { await supNotesApi.reply(id, reply.trim()); setReply(''); setMsg('تم إرسال الرد'); void load() }
    catch (err) { setError(err instanceof ApiError ? err.message : 'خطأ') }
    finally { setSending(false) }
  }

  const handleResolve = async () => {
    const ok = await confirm({ title:'إغلاق الملاحظة', confirmLabel:'إغلاق' })
    if (!ok) return
    try { await supNotesApi.resolve(id); setMsg('تم الإغلاق.'); void load() }
    catch (err) { setError(err instanceof ApiError ? err.message : 'خطأ') }
  }

  const handleReopen = async () => {
    try { await supNotesApi.reopen(id); setMsg('تمت إعادة الفتح.'); void load() }
    catch (err) { setError(err instanceof ApiError ? err.message : 'خطأ') }
  }

  if (loading) return <div className="sl-empty" style={{padding:'52px 16px'}}><div className="sl-empty-text">جارٍ التحميل...</div></div>

  return (
    <div>
      {dialog}
      <button className="idd-back-btn" onClick={onBack}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
        العودة
      </button>
      {error && <Alert variant="error">{error}</Alert>}
      {note && (
        <div className="sl-card">
          <div className="sl-card-header">
            <div>
              <div className="sl-card-title">{note.title}</div>
              <div className="sl-card-sub">{note.team.name}</div>
            </div>
            <div style={{ display:'flex', gap:8 }}>
              <PBadge p={note.priority} l={note.priority_label} />
              <span className={`sn-status ${note.status==='open'?'sn-status-open':'sn-status-resolved'}`}>
                <span className="sn-status-dot"/>{note.status_label}
              </span>
            </div>
          </div>
          <div className="sl-card-body">
            <div className="sn-body">{note.body}</div>
            {note.related && <div className="sn-related">{note.related.label}</div>}
            {note.replies && note.replies.length > 0 && (
              <div className="sn-replies">
                <div className="sn-replies-title">المحادثة</div>
                {note.replies.map(r => (
                  <div key={r.id} className={`sn-reply ${r.author.type==='supervisor'?'sn-reply-stu':'sn-reply-sup'}`}>
                    <div className="sn-reply-author">{r.is_mine ? 'أنت' : r.author.name ?? r.author.label}</div>
                    <div className="sn-reply-body">{r.body}</div>
                  </div>
                ))}
              </div>
            )}
            <div className="sn-reply-box">
              <textarea className="control no-icon" rows={3} placeholder="اكتب ردك..."
                value={reply} onChange={e => setReply(e.target.value)} />
              <div style={{ display:'flex', gap:8 }}>
                <Button loading={sending} disabled={!reply.trim()} onClick={handleReply}>إرسال الرد</Button>
                {note.status === 'open'
                  ? <Button variant="ghost" onClick={handleResolve}>إغلاق الملاحظة</Button>
                  : <Button variant="ghost" onClick={handleReopen}>إعادة فتح</Button>}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export function SupervisorNotesPage() {
  const { id } = useParams<{ id?: string }>()
  const navigate = useNavigate()
  /* ?team_id= يأتي من صفحة تفاصيل الفريق */
  const [params, setParams] = useSearchParams()
  const teamId = Number(params.get('team_id')) || undefined
  const isHidden = useHidden()
  const [allNotes, setNotes]  = useState<SupNote[]>([])
  const notes = allNotes.filter(n => !isHidden(`note-${n.id}`))
  const [summary, setSummary] = useState({ open:0, urgent_open:0, resolved:0 })
  const [teams,   setTeams]   = useState<SupTeam[]>([])
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState('')
  const [,     setMsg]     = useToastMessage()
  const [filter,  setFilter]  = useState('open')
  const [showNew,   setShowNew]   = useState(false)
  const [editing,   setEditing]   = useState<SupNote | null>(null)
  const [newTeamId, setNewTeamId] = useState<number | null>(null)
  const [newTitle,  setNewTitle]  = useState('')
  const [newBody,   setNewBody]   = useState('')
  const [newPrio,   setNewPrio]   = useState('normal')
  const [newLink,   setNewLink]   = useState('')
  const [editLink,  setEditLink]  = useState('')
  const [prio,      setPrio]      = useState('')
  const [saving,    setSaving]    = useState(false)
  const original = editing && allNotes.find(n => n.id === editing.id)
  useUnsaved((showNew && !!(newTitle.trim() || newBody.trim()))
    || (!!editing && !!original && (editing.title !== original.title || editing.body !== original.body || editing.priority !== original.priority)))

  const load = async (s = filter, p = prio) => {
    setLoading(true); setError('')
    try {
      const res = await supNotesApi.index({ status: s === 'all' ? undefined : s, team_id: teamId, priority: p || undefined })
      setNotes(res.notes); setSummary(res.summary)
    } catch (err) { setError(err instanceof ApiError ? err.message : 'خطأ') }
    finally { setLoading(false) }
  }

  useEffect(() => {
    if (!id) {
      void load()
      void supTeamsApi.index({ status: 'active' }).then(r => setTeams(r.teams)).catch(() => null)
    }
  }, [id, teamId])

  const handleDelete = (note: SupNote) => deleteWithUndo({
    key: `note-${note.id}`, message: `حُذفت «${note.title}»`,
    commit: () => supNotesApi.destroy(note.id),
    onDone: () => load(),
  })

  const handleSaveNew = async () => {
    if (!newTeamId || !newTitle.trim() || !newBody.trim()) return
    setSaving(true)
    try {
      await supNotesApi.store(newTeamId, { title: newTitle.trim(), body: newBody.trim(), priority: newPrio, ...linkPayload(newLink) })
      setMsg('تم إرسال الملاحظة!'); setShowNew(false); setNewTitle(''); setNewBody(''); setNewTeamId(null); setNewPrio('normal'); setNewLink('')
      void load()
    } catch (err) { setError(err instanceof ApiError ? err.message : 'خطأ') }
    finally { setSaving(false) }
  }

  const handleSaveEdit = async () => {
    if (!editing || !editing.title.trim() || !editing.body.trim()) return
    setSaving(true)
    try {
      await supNotesApi.update(editing.id, {
        title:    editing.title.trim(),
        body:     editing.body.trim(),
        priority: editing.priority,
        // فقط إذا تغيّر الربط
        ...(editLink !== linkValue(editing.related) && linkPayload(editLink)),
      })
      setMsg('تم تعديل الملاحظة!'); setEditing(null)
      void load()
    } catch (err) { setError(err instanceof ApiError ? err.message : 'خطأ') }
    finally { setSaving(false) }
  }

  return (
    <div className="sl-wrap">
      <header className="sl-topbar">
        <div className="sl-topbar-breadcrumb">
          <Link to="/supervisor/dashboard">نظرة عامة</Link>
          <span className="sl-topbar-sep">/</span>
          <Link to="/supervisor/notes">ملاحظاتي</Link>
          {id && <><span className="sl-topbar-sep">/</span><span className="sl-topbar-current">تفاصيل</span></>}
        </div>
        <HeaderBrand />
      </header>

      <div className="sl-body">
        <div className="sl-body-inner">

          {id ? (
            <NoteDetail id={Number(id)} onBack={() => navigate('/supervisor/notes')} />
          ) : (
            <>
              <div className="sl-page-head">
                <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:12 }}>
                  <div>
                    <h1 className="sl-page-title">ملاحظاتي</h1>
                    <p className="sl-page-sub">اكتب ملاحظات لفرقك وتابع محادثاتها.</p>
                  </div>
                  <button className="btn btn-primary" onClick={() => setShowNew(v => !v)}>
                    + ملاحظة جديدة
                  </button>
                </div>
              </div>

              {error && <Alert variant="error">{error}</Alert>}

              {/* Edit modal */}
              {editing && (
                <div className="sl-card" style={{ marginBottom:16, border:'1.5px solid var(--brand-fg)' }}>
                  <div className="sl-card-header">
                    <div className="sl-card-title">تعديل الملاحظة</div>
                    <button className="modal-close" onClick={() => setEditing(null)}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                      </svg>
                    </button>
                  </div>
                  <div className="sl-card-body" style={{ display:'flex', flexDirection:'column', gap:12 }}>
                    <div className="field">
                      <label className="field-label">العنوان <span className="req">*</span></label>
                      <input className="control no-icon" value={editing.title}
                        onChange={e => setEditing({ ...editing, title: e.target.value })}
                        placeholder="عنوان الملاحظة" />
                    </div>
                    <div className="field">
                      <label className="field-label">الأولوية</label>
                      <Dropdown label="الأولوية" value={editing.priority} options={PRIORITIES}
                        onChange={v => setEditing({ ...editing, priority: v as SupNote['priority'] })} />
                    </div>
                    <LinkField teamId={editing.team.id} value={editLink} onChange={setEditLink} current={editing.related} />
                    <div className="field">
                      <label className="field-label">المحتوى <span className="req">*</span></label>
                      <textarea className="control no-icon" rows={4} value={editing.body}
                        onChange={e => setEditing({ ...editing, body: e.target.value })}
                        placeholder="اكتب ملاحظتك..." />
                    </div>
                    <div style={{ display:'flex', gap:8 }}>
                      <Button loading={saving}
                        disabled={!editing.title.trim() || !editing.body.trim()}
                        onClick={handleSaveEdit}>
                        حفظ التعديلات
                      </Button>
                      <Button variant="ghost" onClick={() => setEditing(null)}>إلغاء</Button>
                    </div>
                  </div>
                </div>
              )}

              {showNew && (
                <div className="sl-card" style={{ marginBottom:16 }}>
                  <div className="sl-card-header"><div className="sl-card-title">ملاحظة جديدة</div></div>
                  <div className="sl-card-body" style={{ display:'flex', flexDirection:'column', gap:12 }}>
                    <div className="field">
                      <label className="field-label">الفريق <span className="req">*</span></label>
                      <Dropdown label="الفريق" placeholder="— اختر فريق —" emptyText="لا توجد فرق معتمدة" value={String(newTeamId ?? '')}
                        options={teams.map(t => ({ value: t.id, label: t.name }))} onChange={v => { setNewTeamId(Number(v)); setNewLink('') }} />
                    </div>
                    <LinkField teamId={newTeamId} value={newLink} onChange={setNewLink} />
                    <div className="field">
                      <label className="field-label">العنوان <span className="req">*</span></label>
                      <input className="control no-icon" value={newTitle} onChange={e => setNewTitle(e.target.value)} placeholder="عنوان الملاحظة" />
                    </div>
                    <div className="field">
                      <label className="field-label">الأولوية</label>
                      <Dropdown label="الأولوية" value={newPrio} options={PRIORITIES} onChange={setNewPrio} />
                    </div>
                    <div className="field">
                      <label className="field-label">المحتوى <span className="req">*</span></label>
                      <textarea className="control no-icon" rows={4} value={newBody} onChange={e => setNewBody(e.target.value)} placeholder="اكتب ملاحظتك..." />
                    </div>
                    <div style={{ display:'flex', gap:8 }}>
                      <Button loading={saving} disabled={!newTeamId||!newTitle.trim()||!newBody.trim()} onClick={handleSaveNew}>إرسال</Button>
                      <Button variant="ghost" onClick={() => setShowNew(false)}>إلغاء</Button>
                    </div>
                  </div>
                </div>
              )}

              <div className="sn-summary" style={{ marginBottom:14 }}>
                <div className="sn-summary-card"><div className="sn-summary-val"><CountUp value={summary.open} /></div><div className="sn-summary-label">مفتوحة</div></div>
                <div className={`sn-summary-card${summary.urgent_open>0?' urgent':''}`}><div className="sn-summary-val"><CountUp value={summary.urgent_open} /></div><div className="sn-summary-label">عاجلة</div></div>
                <div className="sn-summary-card"><div className="sn-summary-val"><CountUp value={summary.resolved} /></div><div className="sn-summary-label">مُغلقة</div></div>
              </div>

              <div className="filter-row" style={{ marginBottom:14 }}>
              <div className="ideas-tabs">
                {[{ key:'open', label:`مفتوحة (${summary.open})` }, { key:'resolved', label:`مُغلقة (${summary.resolved})` }, { key:'all', label:'الكل' }].map(f => (
                  <button key={f.key} className={`idea-tab${filter===f.key?' idea-tab-active':''}`}
                    onClick={() => { setFilter(f.key); void load(f.key) }}>{f.label}</button>
                ))}
              </div>
              <FilterSelect label="الأولوية" value={prio} options={PRIORITIES} onChange={v => { setPrio(v); void load(filter, v) }} />
              </div>

              {teamId && (
                <div className="sup-filter-note">
                  <span>ملاحظات فريق <strong>{teams.find(t => t.id === teamId)?.name ?? notes[0]?.team.name ?? `#${teamId}`}</strong> فقط</span>
                  <button type="button" className="sup-action-link" onClick={() => setParams({})}>عرض كل الفرق</button>
                </div>
              )}

              {loading ? (
                <div className="sn-list">{[1,2].map(i => <div key={i} className="sn-card"><div className="skel-block" style={{width:'55%',height:14,borderRadius:5,marginBottom:10}}/><div className="skel-block" style={{width:'80%',height:11,borderRadius:4}}/></div>)}</div>
              ) : notes.length === 0 ? (
                <EmptyState card art={filter === 'open' ? 'done' : 'notes'} title={filter === 'open' ? 'لا توجد ملاحظات مفتوحة' : 'لا توجد ملاحظات'} text="اكتب ملاحظة لأي فريق من صفحة تفاصيله لتظهر هنا." action={{ label: 'فرقي', to: '/supervisor/teams' }} />
              ) : (
                <div className="sn-list">
                  {notes.map(n => (
                    <div key={n.id} className={`sn-card${n.priority==='urgent'?' sn-card-urgent':''}`}
                      onClick={() => navigate(`/supervisor/notes/${n.id}`)}>
                      <div className="sn-card-head">
                        <div>
                          <div className="sn-card-title">{n.title}</div>
                          <div className="sn-card-sup">{n.team.name}</div>
                        </div>
                        <div className="sn-card-badges">
                          <PBadge p={n.priority} l={n.priority_label} />
                          <span className={`sn-status ${n.status==='open'?'sn-status-open':'sn-status-resolved'}`}><span className="sn-status-dot"/>{n.status_label}</span>
                        </div>
                      </div>
                      {n.related && <div className="sn-related">{n.related.label}</div>}
                      <p className="sn-card-body">{n.body.slice(0,120)}{n.body.length>120?'…':''}</p>
                      <div className="sn-card-footer">
                        <span className="sn-card-date">{formatDayMonth(n.created_at)}</span>
                        <div style={{ display:'flex', gap:6 }}>
                          {/* Edit button — always visible for supervisor's own notes */}
                          <button
                            className="sup-tt-edit-btn"
                            onClick={e => { e.stopPropagation(); setEditing(n); setEditLink(linkValue(n.related)); setShowNew(false) }}
                            title="تعديل"
                          >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                            </svg>
                            تعديل
                          </button>
                          {n.can_delete && (
                            <button className="mt-remove-btn" onClick={e => { e.stopPropagation(); void handleDelete(n) }}>
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6M9 6V4h6v2"/>
                              </svg>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

        </div>
      </div>
    </div>
  )
}
