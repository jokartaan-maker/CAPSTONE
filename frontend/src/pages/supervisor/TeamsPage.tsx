import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import './TeamsPage.css'
import { supTeamsApi } from '../../api/supervisor/teams'
import { ApiError } from '../../api/client'
import type { SupTeam } from '../../types/supervisor'
import { HeaderBrand } from '../../components/ui/HeaderBrand'
import { Alert } from '../../components/ui/Alert'
import { useToastMessage } from '../../components/ui/Toast'
import { useConfirm } from '../../components/ui/ConfirmDialog'

import { EmptyState } from '../../components/ui/EmptyState'
function StatusBadge({ status, label }: { status: string; label: string }) {
  const cls = status === 'active' ? 'sup-badge-active'
    : status === 'forming'        ? 'sup-badge-forming'
    : status === 'rejected'       ? 'sup-badge-rejected'
    : 'sup-badge-closed'
  return <span className={`sup-badge ${cls}`}>{label}</span>
}

export function SupervisorTeamsPage() {
  const { dialog, confirm } = useConfirm()
  const [params] = useSearchParams()   // ?status= من لوحة المشرف
  const [teams,   setTeams]   = useState<SupTeam[]>([])
  const [summary, setSummary] = useState({ total:0, forming:0, active:0, rejected:0, max_teams:5 })
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState('')
  const [,     setMsg]     = useToastMessage()
  const [filter,  setFilter]  = useState(() => {
    const s = params.get('status')
    return s && ['forming', 'active', 'rejected'].includes(s) ? s : 'all'
  })
  const [search,  setSearch]  = useState('')

  const load = async (s = filter, q = search) => {
    setLoading(true); setError('')
    try {
      const res = await supTeamsApi.index({
        status: s === 'all' ? undefined : s,
        search: q || undefined,
      })
      setTeams(res.teams); setSummary(res.summary)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر التحميل')
    } finally { setLoading(false) }
  }

  useEffect(() => { void load() }, [])

  const handleApprove = async (team: SupTeam) => {
    const ok = await confirm({ title:`اعتماد فريق «${team.name}»`, message:'هل أنت متأكد من اعتماد هذا الفريق؟', confirmLabel:'اعتماد' })
    if (!ok) return
    try { await supTeamsApi.approve(team.id); setMsg('تم اعتماد الفريق!'); void load() }
    catch (err) { setError(err instanceof ApiError ? err.message : 'تعذّر الاعتماد') }
  }

  return (
    <div className="sl-wrap">
      {dialog}
      <header className="sl-topbar">
        <div className="sl-topbar-breadcrumb">
          <Link to="/supervisor/dashboard">نظرة عامة</Link>
          <span className="sl-topbar-sep">/</span>
          <span className="sl-topbar-current">فرقي</span>
        </div>
        <HeaderBrand />
      </header>

      <div className="sl-body">
        <div className="sl-body-inner">

          <div className="sl-page-head">
            <h1 className="sl-page-title">فرقي</h1>
            <p className="sl-page-sub">
              {summary.total} فريق في الفصل الحالي · طاقة {summary.max_teams} فريق
            </p>
          </div>

          {error && <Alert variant="error">{error}</Alert>}

          {/* Toolbar */}
          <div className="sup-toolbar">
            <div className="ideas-search-wrap" style={{ flex:1 }}>
              <svg className="ideas-search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              <input className="ideas-search-input" placeholder="ابحث باسم الفريق أو الفكرة"
                value={search} onChange={e => setSearch(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && void load(filter, search)} />
            </div>
            <button className="btn btn-secondary" onClick={() => void load(filter, search)}>بحث</button>
          </div>

          {/* Filter tabs */}
          <div className="ideas-tabs" style={{ marginBottom:14 }}>
            {[
              { key:'all',      label:`الكل (${summary.total})` },
              { key:'forming',  label:`تحتاج مراجعة (${summary.forming})` },
              { key:'active',   label:`نشطة (${summary.active})` },
              { key:'rejected', label:`مرفوضة (${summary.rejected})` },
            ].map(f => (
              <button key={f.key}
                className={`idea-tab${filter===f.key?' idea-tab-active':''}`}
                onClick={() => { setFilter(f.key); void load(f.key, search) }}>
                {f.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="sup-teams-grid">
              {[1,2,3].map(i => (
                <div key={i} className="sup-team-card">
                  <div className="skel-block" style={{width:'60%',height:16,borderRadius:5,marginBottom:10}}/>
                  <div className="skel-block" style={{width:'80%',height:11,borderRadius:4}}/>
                </div>
              ))}
            </div>
          ) : teams.length === 0 ? (
            <EmptyState card art={search || filter !== 'all' ? 'search' : 'team'}
              title={search || filter !== 'all' ? 'لا توجد فرق تطابق البحث' : 'لا توجد فرق بعد'}
              text={search || filter !== 'all' ? 'جرّب كلمة أخرى أو اختر «الكل».' : 'عندما ينشئ الطلاب فرقاً على أفكارك ستظهر هنا للمراجعة.'} />
          ) : (
            <div className="sup-teams-grid">
              {teams.map(t => (
                <div key={t.id} className="sup-team-card">
                  <div className="sup-team-head">
                    <div>
                      <div className="sup-team-name">{t.name}</div>
                      <div className="sup-team-idea">{t.idea.code} · {t.idea.title}</div>
                    </div>
                    <StatusBadge status={t.status} label={t.status_label} />
                  </div>

                  <div className="sup-team-field">{t.idea.field}</div>

                  <div className="sup-team-meta-row">
                    <span>{t.members}/{t.capacity} أعضاء{t.external_members > 0 && ` (${t.external_members} غير مسجّل)`}</span>
                    {t.open_notes > 0 && <span className="sup-notes-warn">{t.open_notes} ملاحظة مفتوحة</span>}
                  </div>

                  <div className="et-progress-track">
                    <div className="et-progress-fill" style={{ width:`${t.progress}%`, background: 'var(--primary)' }} />
                  </div>

                  <div className="sup-team-footer">
                    <Link to={`/supervisor/teams/${t.id}`} className="sup-action-link">عرض التفاصيل</Link>
                    {t.can_approve && (
                      <button className="btn btn-primary" style={{ fontSize: 'var(--fs-sm)', padding:'5px 14px' }}
                        onClick={() => void handleApprove(t)}>
                        اعتماد
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

        </div>
      </div>
    </div>
  )
}
