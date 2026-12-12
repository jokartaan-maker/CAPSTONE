import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import './ReportsPage.css'
import { deadlinesApi } from '../../api/deadlines'
import { teamsApi } from '../../api/teams'
import { ApiError, downloadFile } from '../../api/client'
import type { Deadline, DeadlineStatus, Submission, TeamReviewStatus } from '../../types/api'
import { HeaderBrand } from '../../components/ui/HeaderBrand'
import { usePageLoader } from '../../hooks/usePageLoader'
import { useToastMessage } from '../../components/ui/Toast'
import { Alert } from '../../components/ui/Alert'

import { EmptyState } from '../../components/ui/EmptyState'
import { formatDateTime } from '../../lib/format'
/* ── Status badge ── */
function DeadlineBadge({ status, label }: { status: DeadlineStatus; label: string }) {
  const cls: Record<DeadlineStatus, string> = {
    not_submitted: 'rp-badge-open',
    missed:        'rp-badge-past',
    submitted:     'rp-badge-submitted',
    late:          'rp-badge-late',
    graded:        'rp-badge-graded',
    returned:      'rp-badge-returned',
  }
  return <span className={`rp-badge ${cls[status]}`}>{label}</span>
}

/* ── قيود الملف (مطابقة لإعدادات الخادم: config/students.php) ── */
const ALLOWED_EXT = ['pdf', 'docx', 'pptx', 'zip']
const MAX_MB      = 20

function validateFile(file: File): string | null {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  if (!ALLOWED_EXT.includes(ext)) return `نوع الملف غير مسموح. الأنواع المسموحة: ${ALLOWED_EXT.join('، ')}`
  if (file.size > MAX_MB * 1024 * 1024) return `حجم الملف يتجاوز ${MAX_MB} ميغابايت`
  return null
}

/* ── زر تحميل: يجلب الملف مع الـ token (رابط عادي يرجع 401) ── */
function DownloadButton({ submission }: { submission: Submission }) {
  const [busy, setBusy] = useState(false)
  const [err,  setErr]  = useState('')
  const onClick = async () => {
    setBusy(true); setErr('')
    try {
      await downloadFile(submission.download_url, submission.original_name)
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'تعذّر تحميل الملف')
    } finally { setBusy(false) }
  }
  return (
    <button type="button" className="rp-download-btn" onClick={onClick} disabled={busy} title={err || undefined}>
      {busy ? 'جارٍ التحميل...' : err ? 'إعادة المحاولة' : 'تحميل'}
    </button>
  )
}

/* ── Days left ── */
function DaysLeft({ deadline }: { deadline: Deadline }) {
  if (deadline.is_past) return null
  if (deadline.days_left === 0)  return <span className="rp-days urgent">اليوم</span>
  if (deadline.days_left <= 3)   return <span className="rp-days urgent">متبقٍ {deadline.days_left} أيام</span>
  return <span className="rp-days">متبقٍ {deadline.days_left} يوماً</span>
}

/* ── Deadline card ── */
function DeadlineCard({ deadline }: { deadline: Deadline }) {
  const navigate = useNavigate()
  return (
    <div className={`rp-card${deadline.is_past ? ' past' : ''}`}
      onClick={() => navigate(`/student/reports/${deadline.id}`)}>
      <div className="rp-card-head">
        <div>
          <div className="rp-card-title">{deadline.title}</div>
          {deadline.description && (
            <div className="rp-card-desc">{deadline.description.slice(0,80)}…</div>
          )}
        </div>
        <DeadlineBadge status={deadline.status} label={deadline.status_label} />
      </div>
      <div className="rp-card-meta">
        <span className="rp-due-date">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>
          </svg>
          {formatDateTime(deadline.due_at)}
        </span>
        <DaysLeft deadline={deadline} />
        {deadline.versions_count > 0 && (
          <span className="rp-versions">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
            </svg>
            {deadline.versions_count} نسخة مرفوعة
          </span>
        )}
      </div>
      {deadline.latest_submission && (
        <div className="rp-latest">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
          آخر تسليم: {deadline.latest_submission.original_name}
          {deadline.latest_submission.is_graded && deadline.latest_submission.grade !== null && (
            <span className="rp-grade"> · {deadline.latest_submission.grade} / {deadline.max_score}</span>
          )}
        </div>
      )}
    </div>
  )
}

/* ── Detail view ── */
function DeadlineDetail({ id }: { id: number }) {
  const navigate = useNavigate()
  const [deadline, setDeadline] = useState<Deadline | null>(null)
  const [loading,  setLoading]  = useState(true)
  const [error,    setError]    = useState('')
  const [file,     setFile]     = useState<File | null>(null)
  const [notes,    setNotes]    = useState('')
  const [uploading,setUploading]= useState(false)
  const [,      setMsg]      = useToastMessage()
  const [teamStatus, setTeamStatus] = useState<TeamReviewStatus | null>(null)

  useEffect(() => {
    void (async () => {
      try {
        const [res, teamRes] = await Promise.all([deadlinesApi.show(id), teamsApi.myTeam()])
        setDeadline(res.deadline)
        setTeamStatus(teamRes.team?.status ?? null)
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'تعذّر التحميل')
      } finally { setLoading(false) }
    })()
  }, [id])

  const pickFile = (f: File | null) => {
    setMsg('')
    if (f) {
      const problem = validateFile(f)
      if (problem) { setError(problem); setFile(null); return }
    }
    setError(''); setFile(f)
  }

  const handleUpload = async () => {
    if (!file) return
    setUploading(true); setError(''); setMsg('')
    try {
      await deadlinesApi.submit(id, file, notes || undefined)
      setMsg('تم رفع الملف بنجاح!')
      setFile(null); setNotes('')
      const res = await deadlinesApi.show(id)
      setDeadline(res.deadline)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر رفع الملف')
    } finally { setUploading(false) }
  }

  if (loading) return (
    <div className="db-card">
      <div className="db-card-body">
        <div className="skel-block" style={{width:'60%',height:20,borderRadius:5,marginBottom:14}}/>
        <div className="skel-block" style={{width:'100%',height:12,borderRadius:4,marginBottom:8}}/>
        <div className="skel-block" style={{width:'80%',height:12,borderRadius:4}}/>
      </div>
    </div>
  )

  if (!deadline) return <Alert variant="error">{error || 'الموعد غير موجود'}</Alert>

  return (
    <div>
      <button className="idd-back-btn" onClick={() => navigate('/student/reports')}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 12H5M12 5l-7 7 7 7"/>
        </svg>
        العودة للتقارير
      </button>

      {error && <Alert variant="error">{error}</Alert>}

      <div className="rp-detail-layout">
        <div className="db-card rp-detail-main">
          <div className="db-card-header">
            <div>
              <div className="db-card-title">{deadline.title}</div>
              {deadline.description && <div className="db-card-sub">{deadline.description}</div>}
            </div>
            <DeadlineBadge status={deadline.status} label={deadline.status_label} />
          </div>
          <div className="db-card-body">
            <div className="rp-detail-meta">
              <div className="rp-detail-meta-row">
                <span className="rp-detail-label">الموعد النهائي</span>
                <span className="rp-detail-val">
                  {formatDateTime(deadline.due_at)}
                </span>
              </div>
              {deadline.max_score && (
                <div className="rp-detail-meta-row">
                  <span className="rp-detail-label">الدرجة القصوى</span>
                  <span className="rp-detail-val">{deadline.max_score}</span>
                </div>
              )}
              <div className="rp-detail-meta-row">
                <span className="rp-detail-label">التسليم المتأخر</span>
                <span className="rp-detail-val">{deadline.allow_late ? 'مسموح' : 'غير مسموح'}</span>
              </div>
            </div>

            {/* آخر تسليم أُعيد للتعديل: سبب المشرف */}
            {deadline.latest_submission?.is_returned && (
              <div className="rp-review-box returned">
                <div className="rp-review-title">أعاد المشرف التسليم للتعديل</div>
                {deadline.latest_submission.return_reason && (
                  <div className="rp-review-text">{deadline.latest_submission.return_reason}</div>
                )}
                <div className="rp-review-hint">ارفع إصداراً جديداً بعد التعديل.</div>
              </div>
            )}

            {/* ملاحظات التقييم */}
            {deadline.latest_submission?.is_graded && deadline.latest_submission.feedback && (
              <div className="rp-review-box graded">
                <div className="rp-review-title">
                  ملاحظات المشرف{deadline.latest_submission.graded_by ? ` · ${deadline.latest_submission.graded_by}` : ''}
                </div>
                <div className="rp-review-text">{deadline.latest_submission.feedback}</div>
              </div>
            )}

            {/* Upload: متاح فقط لفريق معتمد من المشرف */}
            {deadline.accepts_submissions && teamStatus !== 'active' && (
              <div className="rp-review-box returned">
                <div className="rp-review-title">رفع التسليمات غير متاح بعد</div>
                <div className="rp-review-text">
                  {teamStatus === 'rejected'
                    ? 'رفض المشرف اعتماد فريقك. راجع صفحة «فريقي» لمعرفة السبب.'
                    : teamStatus === 'forming'
                      ? 'فريقك بانتظار اعتماد المشرف، ويمكنك رفع الملفات بعد الاعتماد.'
                      : 'يجب أن تكون عضواً في فريق معتمد لرفع التسليمات.'}
                </div>
              </div>
            )}
            {deadline.accepts_submissions && teamStatus === 'active' && (
              <div className="rp-upload-box">
                <div className="rp-upload-title">رفع ملف جديد</div>
                <label className="rp-file-label">
                  <input type="file" className="rp-file-input"
                    accept={ALLOWED_EXT.map(e => '.' + e).join(',')}
                    onChange={e => { pickFile(e.target.files?.[0] ?? null); e.target.value = '' }} />
                  <div className="rp-file-drop">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                      <polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
                    </svg>
                    {file ? file.name : 'اضغط لاختيار ملف أو اسحب وأفلت'}
                  </div>
                  <div className="rp-file-hint">
                    الأنواع المسموحة: {ALLOWED_EXT.join('، ')} · الحد الأقصى {MAX_MB} ميغابايت
                  </div>
                </label>
                <textarea className="control no-icon" rows={2}
                  placeholder="ملاحظات (اختياري)"
                  value={notes} onChange={e => setNotes(e.target.value)} />
                <button className="btn btn-primary" disabled={!file || uploading} onClick={handleUpload}>
                  {uploading ? 'جارٍ الرفع...' : 'رفع الملف'}
                </button>
              </div>
            )}

            {/* Versions */}
            {(deadline.versions?.length ?? 0) > 0 && (
              <div className="rp-versions-list">
                <div className="rp-versions-title">نسخ التسليم</div>
                {deadline.versions!.map(v => (
                  <div key={v.id} className="rp-version-row">
                    <div className="rp-version-info">
                      <span className="rp-version-num">v{v.version}</span>
                      <span className="rp-version-name">{v.original_name}</span>
                      <span className="rp-version-size">{v.size_label}</span>
                      {v.is_late && <span className="rp-late-badge">متأخر</span>}
                      {v.is_returned && <span className="rp-late-badge">مُعاد للتعديل</span>}
                    </div>
                    <div className="rp-version-right">
                      {v.is_graded && v.grade !== null && (
                        <span className="rp-grade-badge">{v.grade} / {deadline.max_score}</span>
                      )}
                      <DownloadButton submission={v} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ── Main Page ── */
export function ReportsPage() {
  const { id } = useParams<{ id?: string }>()
  const pageLoading = usePageLoader(350)
  const [deadlines, setDeadlines] = useState<Deadline[]>([])
  const [hasTeam,   setHasTeam]   = useState(true)
  const [loading,   setLoading]   = useState(true)
  const [error,     setError]     = useState('')

  useEffect(() => {
    if (id) return
    void (async () => {
      try {
        const res = await deadlinesApi.index()
        setDeadlines(res.deadlines)
        setHasTeam(res.has_team)
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'تعذّر تحميل التقارير')
      } finally { setLoading(false) }
    })()
  }, [id])

  const isLoading = (loading || pageLoading) && !id

  return (
    <div className="db-wrap">
      <header className="db-topbar">
        <div className="db-topbar-breadcrumb">
          <Link to="/student/dashboard">مساحة الطالب</Link>
          <span className="db-topbar-sep">/</span>
          <Link to="/student/reports">التقارير والملفات</Link>
          {id && <><span className="db-topbar-sep">/</span><span className="db-topbar-current">تفاصيل التسليم</span></>}
        </div>
        <HeaderBrand />
      </header>

      <div className="db-body">
        <div className="db-body-inner">

          {!id && (
            <div className="db-page-head">
              <h1 className="db-page-title">التقارير والملفات</h1>
              <p className="db-page-sub">مواعيد التسليم ورفع ملفات مشروعك.</p>
            </div>
          )}

          {error && <Alert variant="error">{error}</Alert>}

          {id ? (
            <DeadlineDetail id={Number(id)} />
          ) : isLoading ? (
            <div className="rp-list">
              {[1,2,3].map(i => (
                <div key={i} className="rp-card">
                  <div className="skel-block" style={{width:'55%',height:16,borderRadius:5,marginBottom:10}}/>
                  <div className="skel-block" style={{width:'80%',height:11,borderRadius:4}}/>
                </div>
              ))}
            </div>
          ) : !hasTeam ? (
            <EmptyState card art="team" title="انضم لفريق أولاً"
              text="مواعيد التسليم ورفع الملفات متاحة لأعضاء الفرق فقط."
              action={{ label: 'استكشاف الفرق', to: '/student/teams/explore' }} />
          ) : deadlines.length === 0 ? (
            <EmptyState card art="files" title="لا توجد مواعيد تسليم بعد"
              text="ستظهر هنا مراحل التسليم عندما تضيفها إدارة المشاريع لهذا الفصل." />
          ) : (
            <div className="rp-list">
              {deadlines.map(d => <DeadlineCard key={d.id} deadline={d} />)}
            </div>
          )}

        </div>
      </div>
    </div>
  )
}
