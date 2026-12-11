import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './MyIdeasPage.css'
import { ideasApi } from '../../api/ideas'
import { ApiError } from '../../api/client'
import type { Idea } from '../../types/api'
import { CapstoneLogotype } from '../../components/ui/CapstoneLogotype'
import { usePageLoader } from '../../hooks/usePageLoader'
import { Alert } from '../../components/ui/Alert'

/* ── Status badge ── */
function StatusBadge({ status }: { status: Idea['status'] }) {
  if (status === 'approved')
    return <span className="mi-badge mi-badge-approved"><span className="mi-badge-dot"/>معتمدة</span>
  if (status === 'pending')
    return <span className="mi-badge mi-badge-pending"><span className="mi-badge-dot"/>قيد المراجعة</span>
  return <span className="mi-badge mi-badge-rejected"><span className="mi-badge-dot"/>مرفوضة</span>
}

/* ── Idea row card ── */
function IdeaRow({ idea }: { idea: Idea }) {
  return (
    <div className="mi-row">
      <div className="mi-row-head">
        <div className="mi-row-meta">
          <span className="mi-row-code">{idea.code}</span>
          <span className="mi-row-field">{idea.field}</span>
        </div>
        <StatusBadge status={idea.status} />
      </div>
      <h3 className="mi-row-title">{idea.title}</h3>
      <p className="mi-row-desc">{idea.description.slice(0, 120)}…</p>
      <div className="mi-row-footer">
        <span className="mi-row-date">
          {idea.approved_at
            ? `اعتُمدت ${new Date(idea.approved_at).toLocaleDateString('ar-SY', { year:'numeric', month:'long', day:'numeric' })}`
            : 'في انتظار قرار اللجنة'}
        </span>
        {idea.status === 'approved' && (
          <Link to={`/student/ideas/${idea.id}`} className="mi-row-link">
            عرض في بنك الأفكار ←
          </Link>
        )}
      </div>
    </div>
  )
}

export function MyIdeasPage() {
  const pageLoading = usePageLoader(350)
  const [ideas,   setIdeas]   = useState<Idea[]>([])
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState('')

  useEffect(() => {
    void (async () => {
      try {
        const res = await ideasApi.myIdeas()
        setIdeas(res.ideas)
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'تعذّر تحميل أفكارك')
      } finally { setLoading(false) }
    })()
  }, [])

  const isLoading = loading || pageLoading

  return (
    <div className="db-wrap">
      <header className="db-topbar">
        <div className="db-topbar-breadcrumb">
          <Link to="/student/dashboard">مساحة الطالب</Link>
          <span className="db-topbar-sep">/</span>
          <span className="db-topbar-current">أفكاري</span>
        </div>
        <CapstoneLogotype height={36} />
      </header>

      <div className="db-body">
        <div className="db-body-inner">

          <div className="db-page-head">
            <div className="db-page-eyebrow">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
              </svg>
              أفكاري المقترحة
            </div>
            <h1 className="db-page-title">أفكاري</h1>
            <p className="db-page-sub">الأفكار التي اقترحتها — يمكنك متابعة حالتها هنا.</p>
          </div>

          {error && <Alert variant="error">{error}</Alert>}

          {isLoading ? (
            <div className="mi-skeleton-list">
              {[1,2,3].map(i => (
                <div key={i} className="mi-skeleton-row">
                  <div className="skel-block" style={{width:60,height:10,borderRadius:4}}/>
                  <div className="skel-block" style={{width:'60%',height:16,borderRadius:5,marginTop:8}}/>
                  <div className="skel-block" style={{width:'85%',height:11,borderRadius:4,marginTop:8}}/>
                </div>
              ))}
            </div>
          ) : ideas.length === 0 ? (
            <div className="db-card">
              <div className="db-empty" style={{padding:'52px 16px'}}>
                <div className="db-empty-emoji">💡</div>
                <div className="db-empty-text">لم تقترح أي فكرة بعد</div>
                <Link to="/student/ideas" className="btn btn-primary" style={{marginTop:14}}>
                  استعراض بنك الأفكار
                </Link>
              </div>
            </div>
          ) : (
            <div className="mi-list">
              {ideas.map(idea => <IdeaRow key={idea.id} idea={idea} />)}
            </div>
          )}

        </div>
      </div>
    </div>
  )
}
