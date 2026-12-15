import { useEffect, useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import './SupervisorNotesPage.css'
import { notesApi } from '../../api/notes'
import { teamsApi } from '../../api/teams'
import { useUnsaved } from '../../lib/unsaved'
import { ApiError } from '../../api/client'
import type { SupervisorNote, NoteReply } from '../../types/api'
import { HeaderBrand } from '../../components/ui/HeaderBrand'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { useToastMessage } from '../../components/ui/Toast'
import { useConfirm } from '../../components/ui/ConfirmDialog'

import { CountUp } from '../../components/ui/CountUp'
import { EmptyState } from '../../components/ui/EmptyState'
import { formatDayMonth, formatDayMonthTime } from '../../lib/format'
/* ── Priority badge ── */
function PriorityBadge({ priority, label }: { priority: string; label: string }) {
  const cls = priority === 'urgent' ? 'sn-badge-urgent'
    : priority === 'important'      ? 'sn-badge-important'
    : 'sn-badge-normal'
  return <span className={`sn-badge ${cls}`}>{label}</span>
}

/* ── Status badge ── */
function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`sn-status ${status === 'open' ? 'sn-status-open' : 'sn-status-resolved'}`}>
      <span className="sn-status-dot" />
      {status === 'open' ? 'مفتوحة' : 'مُعالَجة'}
    </span>
  )
}

/* ════════════════════════════════════════
   Note Detail View
════════════════════════════════════════ */
function NoteDetail({ id }: { id: number }) {
  const navigate  = useNavigate()
  const { dialog, confirm } = useConfirm()
  const [note,     setNote]     = useState<SupervisorNote | null>(null)
  const [loading,  setLoading]  = useState(true)
  const [error,    setError]    = useState('')
  const [reply,    setReply]    = useState('')
  const [sending,  setSending]  = useState(false)
  useUnsaved(!!reply.trim())
  const [,      setMsg]      = useToastMessage()
  const [resolving,setResolving]= useState(false)
  /* تعليم الملاحظة كمُعالَجة متاح لقائد الفريق فقط (الخادم يرد 403 لغيره) */
  const [isLeader, setIsLeader] = useState(false)

  useEffect(() => {
    let active = true
    teamsApi.myTeam()
      .then(r => { if (active) setIsLeader(r.team?.is_leader ?? false) })
      .catch(() => null)
    return () => { active = false }
  }, [])

  const load = async () => {
    setLoading(true)
    try {
      const res = await notesApi.show(id)
      setNote(res.note)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر التحميل')
    } finally { setLoading(false) }
  }

  useEffect(() => { void load() }, [id])

  const handleReply = async () => {
    if (!reply.trim()) return
    setSending(true); setError('')
    try {
      await notesApi.reply(id, reply.trim())
      setReply('')
      setMsg('تم إرسال الرد')
      void load()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر إرسال الرد')
    } finally { setSending(false) }
  }

  const handleResolve = async () => {
    const ok = await confirm({
      title:        'تعليم الملاحظة كمُعالَجة',
      message:      'هل تأكدت من معالجة هذه الملاحظة؟ لن تتمكن من إعادة فتحها.',
      confirmLabel: 'تعليم كمُعالَجة',
    })
    if (!ok) return
    setResolving(true)
    try {
      const res = await notesApi.resolve(id)
      setNote(res.note)
      setMsg('تم تعليم الملاحظة كمُعالَجة')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر التعليم')
    } finally { setResolving(false) }
  }

  if (loading) return (
    <div className="db-card">
      <div className="db-card-body">
        {[1,2,3].map(i => (
          <div key={i} className="skel-block" style={{ width:`${[60,90,75][i-1]}%`, height:12, borderRadius:4, marginBottom:12 }}/>
        ))}
      </div>
    </div>
  )

  if (!note) return <Alert variant="error">{error || 'الملاحظة غير موجودة'}</Alert>

  return (
    <div>
      {dialog}

      <button className="idd-back-btn" onClick={() => navigate('/student/supervisor-notes')}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 12H5M12 5l-7 7 7 7"/>
        </svg>
        العودة لملاحظات المشرف
      </button>

      {error && <Alert variant="error">{error}</Alert>}

      <div className="sn-detail-layout">

        {/* Main card */}
        <div className="db-card sn-detail-main">
          <div className="db-card-header">
            <div>
              <div className="db-card-title">{note.title}</div>
              {note.supervisor && <div className="db-card-sub">من: {note.supervisor}</div>}
            </div>
            <div style={{ display:'flex', gap:8, alignItems:'center' }}>
              <PriorityBadge priority={note.priority} label={note.priority_label} />
              <StatusBadge status={note.status} />
            </div>
          </div>
          <div className="db-card-body">

            {/* Body */}
            <div className="sn-body">{note.body}</div>

            {/* Related */}
            {note.related && (
              <div className="sn-related">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
                </svg>
                {note.related.label}
              </div>
            )}

            {/* Resolved banner */}
            {note.status === 'resolved' && (
              <div className="sn-resolved-banner">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
                مُعالَجة بواسطة {note.resolved_by ?? '—'}
                {note.resolved_at && ` · ${formatDayMonth(note.resolved_at)}`}
              </div>
            )}

            {/* Replies */}
            {(note.replies?.length ?? 0) > 0 && (
              <div className="sn-replies">
                <div className="sn-replies-title">المحادثة ({note.replies!.length})</div>
                {note.replies!.map((r: NoteReply) => (
                  <div key={r.id} className={`sn-reply ${r.author.type === 'supervisor' ? 'sn-reply-sup' : 'sn-reply-stu'}`}>
                    <div className="sn-reply-author">{r.is_mine ? 'أنت' : r.author.name ?? r.author.label}</div>
                    <div className="sn-reply-body">{r.body}</div>
                    <div className="sn-reply-time">
                      {formatDayMonthTime(r.created_at)}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Reply box */}
            {note.status === 'open' && (
              <div className="sn-reply-box">
                <div className="sn-reply-box-title">ردّ على الملاحظة</div>
                <textarea
                  className="control no-icon"
                  rows={3}
                  placeholder="اكتب ردك هنا..."
                  value={reply}
                  onChange={e => setReply(e.target.value)}
                />
                <div className="sn-reply-actions">
                  <Button loading={sending} disabled={!reply.trim()} onClick={handleReply}>
                    إرسال الرد
                  </Button>
                  {isLeader && (
                    <Button variant="ghost" loading={resolving} onClick={handleResolve}>
                      تعليم كمُعالَجة
                    </Button>
                  )}
                </div>
              </div>
            )}

          </div>
        </div>

      </div>
    </div>
  )
}

/* ════════════════════════════════════════
   Notes List View
════════════════════════════════════════ */
function NoteCard({ note }: { note: SupervisorNote }) {
  const navigate = useNavigate()
  return (
    <div
      className={`sn-card${note.priority === 'urgent' ? ' sn-card-urgent' : ''}`}
      onClick={() => navigate(`/student/supervisor-notes/${note.id}`)}
    >
      <div className="sn-card-head">
        <div>
          <div className="sn-card-title">{note.title}</div>
          {note.supervisor && <div className="sn-card-sup">من: {note.supervisor}</div>}
        </div>
        <div className="sn-card-badges">
          <PriorityBadge priority={note.priority} label={note.priority_label} />
          <StatusBadge status={note.status} />
        </div>
      </div>

      <p className="sn-card-body">{note.body.slice(0, 120)}{note.body.length > 120 ? '…' : ''}</p>

      {note.related && (
        <div className="sn-related">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
          </svg>
          {note.related.label}
        </div>
      )}

      <div className="sn-card-footer">
        <span className="sn-card-date">
          {formatDayMonth(note.created_at)}
        </span>
        {note.replies_count > 0 && (
          <span className="sn-card-replies">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
            {note.replies_count} رد
          </span>
        )}
      </div>
    </div>
  )
}

/* ════════════════════════════════════════
   Main Page
════════════════════════════════════════ */
export function SupervisorNotesPage() {
  const { id } = useParams<{ id?: string }>()
  const [notes,   setNotes]   = useState<SupervisorNote[]>([])
  const [summary, setSummary] = useState({ open:0, urgent_open:0, resolved:0 })
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState('')
  const [filter,  setFilter]  = useState<'open' | 'resolved' | 'all'>('open')

  useEffect(() => {
    if (id) return
    void (async () => {
      setLoading(true); setError('')
      try {
        const params = filter === 'all' ? {} : { status: filter as 'open' | 'resolved' }
        const res = await notesApi.index(params)
        setNotes(res.notes)
        setSummary(res.summary)
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'تعذّر تحميل الملاحظات')
      } finally { setLoading(false) }
    })()
  }, [id, filter])

  const isLoading = loading && !id

  return (
    <div className="db-wrap">
      <header className="db-topbar">
        <div className="db-topbar-breadcrumb">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ opacity:.5, flexShrink:0 }}>
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
            <polyline points="9 22 9 12 15 12 15 22"/>
          </svg>
          <Link to="/student/dashboard">مساحة الطالب</Link>
          <span className="db-topbar-sep">/</span>
          <Link to="/student/supervisor-notes">ملاحظات المشرف</Link>
          {id && <><span className="db-topbar-sep">/</span><span className="db-topbar-current">تفاصيل الملاحظة</span></>}
        </div>
        <HeaderBrand />
      </header>

      <div className="db-body">
        <div className="db-body-inner">

          {!id && (
            <>
              <div className="db-page-head">
                <h1 className="db-page-title">ملاحظات المشرف</h1>
                <p className="db-page-sub">تابع ملاحظات المشرف الأكاديمي وردّ عليها من هنا.</p>
              </div>

              {/* Summary stats */}
              <div className="sn-summary">
                <div className={`sn-summary-card${summary.urgent_open > 0 ? ' urgent' : ''}`}>
                  <div className="sn-summary-val"><CountUp value={summary.open} /></div>
                  <div className="sn-summary-label">مفتوحة</div>
                </div>
                <div className={`sn-summary-card${summary.urgent_open > 0 ? ' urgent' : ''}`}>
                  <div className="sn-summary-val"><CountUp value={summary.urgent_open} /></div>
                  <div className="sn-summary-label">عاجلة</div>
                </div>
                <div className="sn-summary-card">
                  <div className="sn-summary-val"><CountUp value={summary.resolved} /></div>
                  <div className="sn-summary-label">مُعالَجة</div>
                </div>
              </div>
            </>
          )}

          {error && <Alert variant="error">{error}</Alert>}

          {id ? (
            <NoteDetail id={Number(id)} />
          ) : (
            <>
              {/* Filter tabs */}
              <div className="ideas-tabs" style={{ marginBottom:14 }}>
                {([
                  { key:'open'     as const, label:`مفتوحة (${summary.open})` },
                  { key:'resolved' as const, label:`مُعالَجة (${summary.resolved})` },
                  { key:'all'      as const, label:'الكل' },
                ]).map(f => (
                  <button key={f.key}
                    className={`idea-tab${filter===f.key?' idea-tab-active':''}`}
                    onClick={() => setFilter(f.key)}>
                    {f.label}
                  </button>
                ))}
              </div>

              {isLoading ? (
                <div className="sn-list">
                  {[1,2,3].map(i => (
                    <div key={i} className="sn-card">
                      <div className="skel-block" style={{ width:'55%', height:14, borderRadius:5, marginBottom:10 }}/>
                      <div className="skel-block" style={{ width:'85%', height:11, borderRadius:4, marginBottom:7 }}/>
                      <div className="skel-block" style={{ width:'65%', height:11, borderRadius:4 }}/>
                    </div>
                  ))}
                </div>
              ) : notes.length === 0 ? (
                <EmptyState card art={filter === 'open' ? 'done' : 'notes'}
                  title={filter === 'open' ? 'لا توجد ملاحظات مفتوحة' : 'لا توجد ملاحظات'}
                  text={filter === 'open' ? 'أحسنتم! كل ملاحظات المشرف تم حلّها.' : 'عندما يكتب المشرف ملاحظة لفريقك ستظهر هنا.'}
                  action={filter === 'open' ? { label: 'عرض كل الملاحظات', onClick: () => setFilter('all') } : undefined} />
              ) : (
                <div className="sn-list">
                  {notes.map(n => <NoteCard key={n.id} note={n} />)}
                </div>
              )}
            </>
          )}

        </div>
      </div>
    </div>
  )
}
