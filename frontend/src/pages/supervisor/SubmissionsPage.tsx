import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import './SubmissionsPage.css'
import { supSubmissionsApi } from '../../api/supervisor/submissions'
import { useUnsaved } from '../../lib/unsaved'
import { ApiError, downloadFile } from '../../api/client'
import type { SupSubmission } from '../../types/supervisor'
import { HeaderBrand } from '../../components/ui/HeaderBrand'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { FilterSelect } from '../../components/ui/Dropdown'
import { useToastMessage } from '../../components/ui/Toast'
import { useConfirm } from '../../components/ui/ConfirmDialog'

import { EmptyState } from '../../components/ui/EmptyState'
import { formatDayMonthTime } from '../../lib/format'
/* زر تحميل: يجلب الملف مع الـ token (رابط <a href> عادي يرجع 401) */
function DownloadButton({ url, filename }: { url: string; filename: string }) {
  const [busy, setBusy] = useState(false)
  const [err,  setErr]  = useState('')
  const onClick = async () => {
    setBusy(true); setErr('')
    try {
      await downloadFile(url, filename)
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'تعذّر تحميل الملف')
    } finally { setBusy(false) }
  }
  return (
    <button type="button" className="sup-action-link sup-download-btn" onClick={onClick} disabled={busy} title={err || undefined}>
      {busy ? 'جارٍ التحميل...' : err ? 'إعادة المحاولة' : 'تحميل'}
    </button>
  )
}


/* سجل إصدارات نفس الفريق في نفس المرحلة (يُجلب عند الفتح فقط) */
function VersionHistory({ submissionId }: { submissionId: number }) {
  const [versions, setVersions] = useState<SupSubmission[] | null>(null)
  const [error,    setError]    = useState('')

  useEffect(() => {
    let active = true
    void (async () => {
      try {
        const res = await supSubmissionsApi.show(submissionId)
        if (active) setVersions(res.versions)
      } catch (err) {
        if (active) setError(err instanceof ApiError ? err.message : 'تعذّر تحميل الإصدارات')
      }
    })()
    return () => { active = false }
  }, [submissionId])

  if (error) return <div className="sup-versions"><Alert variant="error">{error}</Alert></div>
  if (!versions) return (
    <div className="sup-versions">
      {[1,2].map(i => <div key={i} className="skel-block" style={{ width:'100%', height:44, borderRadius:8, marginBottom:6 }}/>)}
    </div>
  )

  return (
    <div className="sup-versions">
      {versions.map((v, i) => (
        <div key={v.id} className={`sup-version${i === 0 ? ' latest' : ''}`}>
          <div className="sup-version-head">
            <span className="sup-version-num">v{v.version}</span>
            {i === 0 && <span className="sup-version-latest">الأحدث</span>}
            <span className="sup-version-name" title={v.original_name}>{v.original_name}</span>
            <span className="sup-version-size">{v.size_label}</span>
            {v.is_late && <span className="rp-late-badge">متأخر</span>}
            <StatusBadge status={v.status} label={v.status_label} />
            <DownloadButton url={v.download_url} filename={v.original_name} />
          </div>
          <div className="sup-version-meta">
            {formatDayMonthTime(v.submitted_at)}{v.uploaded_by ? ` · رفعه ${v.uploaded_by}` : ''}
            {v.grade !== null && ` · العلامة ${v.grade} / ${v.deadline.max_score ?? 100}`}
          </div>
          {v.notes && <div className="sup-version-note">ملاحظة الفريق: {v.notes}</div>}
          {v.return_reason && <div className="sup-version-note returned">سبب الإعادة: {v.return_reason}</div>}
        </div>
      ))}
    </div>
  )
}

function StatusBadge({ status, label }: { status: string; label: string }) {
  const cls = status === 'graded' ? 'sup-badge-active' : status === 'returned' ? 'sup-badge-forming' : 'sup-badge-closed'
  return <span className={`sup-badge ${cls}`}>{label}</span>
}

export function SupervisorSubmissionsPage() {
  const { dialog, confirm } = useConfirm()
  const [params] = useSearchParams()   // ?status= من لوحة المشرف
  const [subs,    setSubs]    = useState<SupSubmission[]>([])
  const [summary, setSummary] = useState({ pending:0, graded:0, returned:0 })
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState('')
  const [,     setMsg]     = useToastMessage()
  const [filter,  setFilter]  = useState(() => {
    const s = params.get('status')
    return s && ['pending', 'graded', 'returned', 'all'].includes(s) ? s : 'pending'
  })
  const [grading, setGrading] = useState<number | null>(null)
  const [grade,   setGrade]   = useState('')
  const [feedback,setFeedback]= useState('')
  const [returning,setReturning] = useState<number | null>(null)
  const [reason,  setReason]  = useState('')
  const [history, setHistory] = useState<number | null>(null)
  useUnsaved((grading !== null && !!feedback.trim()) || (returning !== null && !!reason.trim()))

  const [team,     setTeam]     = useState('')
  const [deadline, setDeadline] = useState('')
  /* خيارات الفلاتر من كل التسليمات */
  const [choices,  setChoices]  = useState<SupSubmission[]>([])
  const optionsOf = (key: 'team' | 'deadline') =>
    [...new Map(choices.map(s => [s[key].id, 'name' in s[key] ? s.team.name : s.deadline.title]))].map(([id, label]) => ({ value: String(id), label }))

  const load = async (s = filter, t = team, d = deadline) => {
    setLoading(true); setError('')
    try {
      const res = await supSubmissionsApi.index({
        status: s === 'all' ? undefined : s as never,
        team_id: Number(t) || undefined, deadline_id: Number(d) || undefined,
      })
      setSubs(res.submissions); setSummary(res.summary)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر التحميل')
    } finally { setLoading(false) }
  }

  useEffect(() => {
    void load()
    void supSubmissionsApi.index().then(r => setChoices(r.submissions)).catch(() => null)
  }, [])

  const handleGrade = async (id: number, maxScore: number | null) => {
    const g = Number(grade)
    if (!grade || isNaN(g) || g < 0 || (maxScore !== null && g > maxScore)) {
      setError(`العلامة يجب أن تكون بين 0 و ${maxScore ?? 100}`)
      return
    }
    if (feedback.trim().length < 5) {
      setError('اكتب ملاحظة توضّح سبب العلامة (5 أحرف على الأقل)')
      return
    }
    setError('')
    try {
      await supSubmissionsApi.grade(id, g, feedback.trim())
      setMsg('تم التقييم!'); setGrading(null); setGrade(''); setFeedback('')
      void load()
    } catch (err) { setError(err instanceof ApiError ? err.message : 'تعذّر التقييم') }
  }

  const handleReturn = async (id: number) => {
    if (reason.trim().length < 10) {
      setError('اكتب سبب الإعادة (10 أحرف على الأقل)')
      return
    }
    setError('')
    const ok = await confirm({ title:'إعادة للتعديل', message:'ستُلغى العلامة ويرفع الفريق إصداراً جديداً.', confirmLabel:'إعادة', danger: true })
    if (!ok) return
    try {
      await supSubmissionsApi.returnForRevision(id, reason.trim())
      setMsg('تمت الإعادة.'); setReturning(null); setReason('')
      void load()
    } catch (err) { setError(err instanceof ApiError ? err.message : 'خطأ') }
  }

  return (
    <div className="sl-wrap">
      {dialog}
      <header className="sl-topbar">
        <div className="sl-topbar-breadcrumb">
          <Link to="/supervisor/dashboard">نظرة عامة</Link>
          <span className="sl-topbar-sep">/</span>
          <span className="sl-topbar-current">التسليمات</span>
        </div>
        <HeaderBrand />
      </header>

      <div className="sl-body">
        <div className="sl-body-inner">

          <div className="sl-page-head">
            <h1 className="sl-page-title">التسليمات</h1>
            <p className="sl-page-sub">راجع تسليمات فرقك وقيّمها.</p>
          </div>

          {error && <Alert variant="error">{error}</Alert>}

          <div className="ideas-tabs" style={{ marginBottom:14 }}>
            {[
              { key:'pending',  label:`تنتظر التقييم (${summary.pending})` },
              { key:'graded',   label:`مقيَّمة (${summary.graded})` },
              { key:'returned', label:`مُعادة (${summary.returned})` },
              { key:'all',      label:'الكل' },
            ].map(f => (
              <button key={f.key}
                className={`idea-tab${filter===f.key?' idea-tab-active':''}`}
                onClick={() => { setFilter(f.key); void load(f.key) }}>
                {f.label}
              </button>
            ))}
          </div>
          <div className="filter-row" style={{ marginBottom:14 }}>
            <FilterSelect label="الفريق" value={team} options={optionsOf('team')} onChange={v => { setTeam(v); void load(filter, v, deadline) }} />
            <FilterSelect label="المرحلة" value={deadline} options={optionsOf('deadline')} onChange={v => { setDeadline(v); void load(filter, team, v) }} />
          </div>

          {loading ? (
            <div className="sup-subs-list">
              {[1,2,3].map(i => <div key={i} className="sup-sub-card"><div className="skel-block" style={{width:'60%',height:14,borderRadius:5,marginBottom:10}}/><div className="skel-block" style={{width:'80%',height:11,borderRadius:4}}/></div>)}
            </div>
          ) : subs.length === 0 ? (
            <EmptyState card art={filter === 'pending' ? 'done' : 'inbox'}
              title={team || deadline ? 'لا توجد تسليمات مطابقة' : filter === 'pending' ? 'لا توجد تسليمات تنتظر التقييم' : 'لا توجد تسليمات'}
              text={team || deadline ? 'غيّر الفريق أو المرحلة.' : filter === 'pending' ? 'أنهيت كل التقييمات. ستظهر هنا التسليمات الجديدة فور رفعها.' : 'عندما ترفع فرقك ملفات ستظهر هنا.'}
              action={filter !== 'all' ? { label: 'عرض الكل', onClick: () => { setFilter('all'); void load('all') } } : undefined} />
          ) : (
            <div className="sup-subs-list">
              {subs.map(s => (
                <div key={s.id} className={`sup-sub-card${s.is_late?' sup-sub-late':''}`}>
                  <div className="sup-sub-head">
                    <div>
                      <div className="sup-sub-team">{s.team.name}</div>
                      <div className="sup-sub-deadline">{s.deadline.title} · v{s.version}</div>
                    </div>
                    <div className="sup-sub-badges">
                      {s.is_late && <span className="rp-late-badge">متأخر</span>}
                      <StatusBadge status={s.status} label={s.status_label} />
                    </div>
                  </div>

                  <div className="sup-sub-meta">
                    <span>📎 {s.original_name} · {s.size_label}</span>
                    <span>{formatDayMonthTime(s.submitted_at)}{s.uploaded_by ? ` · ${s.uploaded_by}` : ''}</span>
                  </div>

                  {s.notes && <div className="sup-sub-student-note">ملاحظة الفريق: {s.notes}</div>}

                  {s.grade !== null && (
                    <div className="sup-sub-grade">العلامة: {s.grade} / {s.deadline.max_score}</div>
                  )}
                  {s.feedback && <div className="sup-sub-feedback">"{s.feedback}"</div>}
                  {s.return_reason && <div className="sup-sub-return-reason">سبب الإعادة: {s.return_reason}</div>}

                  <div className="sup-sub-actions">
                    <DownloadButton url={s.download_url} filename={s.original_name} />

                    {s.version > 1 && (
                      <button type="button" className="btn btn-ghost" style={{ fontSize: 'var(--fs-sm)', padding:'5px 14px' }}
                        aria-expanded={history === s.id}
                        onClick={() => setHistory(history === s.id ? null : s.id)}>
                        {history === s.id ? 'إخفاء الإصدارات' : `كل الإصدارات (${s.version})`}
                      </button>
                    )}

                    {s.status !== 'returned' && (
                      <>
                        {grading === s.id ? (
                          <div className="sup-grade-form">
                            <input type="number" className="control no-icon" style={{ width:80 }}
                              placeholder={`0-${s.deadline.max_score ?? 100}`}
                              value={grade} onChange={e => setGrade(e.target.value)} />
                            <input className="control no-icon" style={{ flex:1 }}
                              placeholder="ملاحظات التقييم * (5 أحرف على الأقل)"
                              value={feedback} onChange={e => setFeedback(e.target.value)} />
                            <Button onClick={() => void handleGrade(s.id, s.deadline.max_score)}>حفظ</Button>
                            <Button variant="ghost" onClick={() => setGrading(null)}>إلغاء</Button>
                          </div>
                        ) : (
                          <button className="btn btn-primary" style={{ fontSize: 'var(--fs-sm)', padding:'5px 14px' }}
                            onClick={() => { setGrading(s.id); setGrade(String(s.grade ?? '')); setFeedback(s.feedback ?? '') }}>
                            {s.status === 'graded' ? 'تعديل التقييم' : 'تقييم'}
                          </button>
                        )}

                        {returning === s.id ? (
                          <div className="sup-grade-form">
                            <input className="control no-icon" style={{ flex:1 }}
                              placeholder="سبب الإعادة * (10 أحرف على الأقل)"
                              value={reason} onChange={e => setReason(e.target.value)} />
                            <Button variant="ghost" onClick={() => void handleReturn(s.id)}>إعادة</Button>
                            <Button variant="ghost" onClick={() => setReturning(null)}>إلغاء</Button>
                          </div>
                        ) : (
                          <button className="btn btn-ghost" style={{ fontSize: 'var(--fs-sm)', padding:'5px 14px' }}
                            onClick={() => setReturning(s.id)}>
                            إعادة للتعديل
                          </button>
                        )}
                      </>
                    )}
                  </div>

                  {history === s.id && <VersionHistory submissionId={s.id} />}
                </div>
              ))}
            </div>
          )}

        </div>
      </div>
    </div>
  )
}
