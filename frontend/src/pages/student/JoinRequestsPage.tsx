import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import './JoinRequestsPage.css'
import { joinRequestsApi } from '../../api/joinRequests'
import { ApiError } from '../../api/client'
import type { JoinRequest } from '../../types/api'
import { HeaderBrand } from '../../components/ui/HeaderBrand'
import { useToastMessage } from '../../components/ui/Toast'
import { Alert } from '../../components/ui/Alert'

import { EmptyState } from '../../components/ui/EmptyState'
import { formatDayMonth } from '../../lib/format'
type Tab = 'sent' | 'received' | 'team' | 'invited'

function StatusBadge({ status }: { status: JoinRequest['status'] }) {
  const map = {
    pending:   { label: 'قيد الانتظار', cls: 'jr-badge-pending'   },
    accepted:  { label: 'مقبول',         cls: 'jr-badge-accepted'  },
    rejected:  { label: 'مرفوض',         cls: 'jr-badge-rejected'  },
    cancelled: { label: 'ملغي',          cls: 'jr-badge-cancelled' },
  }
  const { label, cls } = map[status]
  return <span className={`jr-badge ${cls}`}>{label}</span>
}

function RequestCard({ req, onAccept, onReject, onCancel, showActions }: {
  req: JoinRequest
  onAccept?: (id:number) => void
  onReject?:  (id:number) => void
  onCancel?:  (id:number) => void
  showActions?: 'accept-reject' | 'cancel'
}) {
  return (
    <div className="jr-card">
      <div className="jr-card-head">
        <div>
          <div className="jr-card-team">{req.team.name}</div>
          {req.team.idea_title && (
            <div className="jr-card-idea">{req.team.idea_code} · {req.team.idea_title}</div>
          )}
        </div>
        <div className="jr-card-badges">
          <span className="jr-type-badge">{req.type_label}</span>
          <StatusBadge status={req.status} />
        </div>
      </div>

      <div className="jr-card-student">
        <div className="jr-student-avatar">
          {req.student.name.split(' ').slice(0,2).map(w=>w[0]).join('').toUpperCase()}
        </div>
        <div>
          <div className="jr-student-name">{req.student.name}</div>
          <div className="jr-student-meta">{req.student.major ?? '—'} · السنة {req.student.study_year ?? '—'}</div>
        </div>
      </div>

      {req.message && <div className="jr-message">"{req.message}"</div>}

      <div className="jr-card-footer">
        <span className="jr-date">
          {formatDayMonth(req.created_at)}
        </span>
        {req.status === 'pending' && showActions === 'accept-reject' && (
          <div className="jr-actions">
            <button className="btn btn-primary jr-btn" onClick={() => onAccept?.(req.id)}>قبول</button>
            <button className="btn btn-ghost jr-btn"   onClick={() => onReject?.(req.id)}>رفض</button>
          </div>
        )}
        {req.status === 'pending' && showActions === 'cancel' && (
          <button className="btn btn-ghost jr-btn" onClick={() => onCancel?.(req.id)}>إلغاء</button>
        )}
      </div>
    </div>
  )
}

function EmptyList({ msg, text, action }: {
  msg: string
  text?: string
  action?: { label: string; to: string }
}) {
  return <EmptyState card art="inbox" title={msg} text={text} action={action} />
}

export function JoinRequestsPage() {
  const [params] = useSearchParams()   // ?tab= من لوحة الطالب
  const [tab,         setTab]        = useState<Tab>(() => {
    const t = params.get('tab') as Tab
    return ['sent', 'received', 'team', 'invited'].includes(t) ? t : 'sent'
  })
  const [myRequests,  setMyRequests] = useState<{ sent: JoinRequest[]; received: JoinRequest[] }>({ sent:[], received:[] })
  const [teamData,    setTeamData]   = useState<{ isLeader: boolean; received: JoinRequest[]; sent: JoinRequest[] }>({ isLeader:false, received:[], sent:[] })
  const [loading,     setLoading]    = useState(true)
  const [error,       setError]      = useState('')
  const [,         setMsg]        = useToastMessage()

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 3500) }

  const load = async () => {
    setLoading(true); setError('')
    try {
      const [mine, team] = await Promise.all([
        joinRequestsApi.mine(),
        // 403 = ليس قائد فريق
        joinRequestsApi.teamRequests().catch(() => null),
      ])
      setMyRequests({ sent: mine.sent_requests, received: mine.received_invitations })
      setTeamData({ isLeader: !!team, received: team?.received_requests ?? [], sent: team?.sent_invitations ?? [] })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر التحميل')
    } finally { setLoading(false) }
  }

  useEffect(() => { void load() }, [])

  const handleAccept = async (id: number) => {
    try { await joinRequestsApi.accept(id); flash('تم قبول الطلب!'); void load() }
    catch (err) { setError(err instanceof ApiError ? err.message : 'تعذّر القبول') }
  }
  const handleReject = async (id: number) => {
    try { await joinRequestsApi.reject(id); flash('تم رفض الطلب.'); void load() }
    catch (err) { setError(err instanceof ApiError ? err.message : 'تعذّر الرفض') }
  }
  const handleCancel = async (id: number) => {
    try { const res = await joinRequestsApi.cancel(id); flash(res.message); void load() }
    catch (err) { setError(err instanceof ApiError ? err.message : 'تعذّر الإلغاء') }
  }

  const isLoading = loading

  const TABS = [
    { key: 'sent'     as Tab, label: `طلباتي المرسلة (${myRequests.sent.length})` },
    { key: 'received' as Tab, label: `دعوات وصلتني (${myRequests.received.length})` },
    { key: 'team'     as Tab, label: `طلبات فريقي (${teamData.received.length})` },
    ...(teamData.isLeader ? [{ key: 'invited' as Tab, label: `دعوات أرسلتها (${teamData.sent.length})` }] : []),
  ]

  return (
    <div className="db-wrap">
      <header className="db-topbar">
        <div className="db-topbar-breadcrumb">
          <Link to="/student/dashboard">مساحة الطالب</Link>
          <span className="db-topbar-sep">/</span>
          <span className="db-topbar-current">طلبات الانضمام</span>
        </div>
        <HeaderBrand />
      </header>

      <div className="db-body">
        <div className="db-body-inner">

          <div className="db-page-head">
            <h1 className="db-page-title">طلبات الانضمام</h1>
            <p className="db-page-sub">متابعة طلباتك المرسلة والدعوات الواردة وطلبات فريقك.</p>
          </div>

          {error && <Alert variant="error">{error}</Alert>}

          <div className="jr-tabs">
            {TABS.map(t => (
              <button key={t.key}
                className={`idea-tab${tab===t.key?' idea-tab-active':''}`}
                onClick={() => setTab(t.key)}>
                {t.label}
              </button>
            ))}
          </div>

          {isLoading ? (
            <div className="jr-skeleton-list">
              {[1,2].map(i => (
                <div key={i} className="jr-card">
                  <div className="skel-block" style={{width:'50%',height:14,borderRadius:5,marginBottom:10}}/>
                  <div className="skel-block" style={{width:'80%',height:11,borderRadius:4}}/>
                </div>
              ))}
            </div>
          ) : (
            <>
              {tab === 'sent' && (
                myRequests.sent.length === 0
                  ? <EmptyList msg="لم ترسل أي طلب انضمام بعد" text="تصفّح الفرق المفتوحة وأرسل طلب انضمام للفريق المناسب." action={{ label: 'استكشاف الفرق', to: '/student/teams/explore' }} />
                  : <div className="jr-list">
                      {myRequests.sent.map(r =>
                        <RequestCard key={r.id} req={r} showActions="cancel" onCancel={handleCancel} />
                      )}
                    </div>
              )}
              {tab === 'received' && (
                myRequests.received.length === 0
                  ? <EmptyList msg="لا توجد دعوات واردة" text="عندما يدعوك قائد فريق ستظهر الدعوة هنا لتقبلها أو ترفضها." />
                  : <div className="jr-list">
                      {myRequests.received.map(r =>
                        <RequestCard key={r.id} req={r} showActions="accept-reject"
                          onAccept={handleAccept} onReject={handleReject} />
                      )}
                    </div>
              )}
              {tab === 'team' && (
                teamData.received.length === 0
                  ? <EmptyList msg="لا توجد طلبات انضمام لفريقك" text="يمكنك دعوة الطلاب مباشرة من صفحة فريقي." action={{ label: 'إضافة عضو', to: '/student/my-team' }} />
                  : <div className="jr-list">
                      {teamData.received.map(r =>
                        <RequestCard key={r.id} req={r} showActions="accept-reject"
                          onAccept={handleAccept} onReject={handleReject} />
                      )}
                    </div>
              )}
              {tab === 'invited' && (
                teamData.sent.length === 0
                  ? <EmptyList msg="لم ترسل أي دعوة بعد" text="ادعُ طلاباً لفريقك من صفحة فريقي." action={{ label: 'إضافة عضو', to: '/student/my-team' }} />
                  : <div className="jr-list">
                      {teamData.sent.map(r =>
                        <RequestCard key={r.id} req={r} showActions="cancel" onCancel={handleCancel} />
                      )}
                    </div>
              )}
            </>
          )}

        </div>
      </div>
    </div>
  )
}
