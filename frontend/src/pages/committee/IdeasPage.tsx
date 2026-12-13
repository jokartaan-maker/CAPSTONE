import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { committeeApi } from '../../api/committee'
import { authApi } from '../../api/auth'
import { useDebounced, useLoad } from '../../hooks/useLoad'
import { formatDate } from '../../lib/format'
import { StaffPage, LoadState, Tabs, SearchBox, FilterSelect, Badge, decisionTone } from '../../components/layout/StaffPage'
import { EmptyState } from '../../components/ui/EmptyState'

/** awaiting = قيد المراجعة ولم أصوّت عليها بعد */
const TABS = ['awaiting', 'pending', 'approved', 'rejected', 'all'] as const
type Tab = typeof TABS[number]

export function CommitteeIdeasPage() {
  const [params, setParams] = useSearchParams()
  const raw = params.get('status') as Tab
  const tab: Tab = TABS.includes(raw) ? raw : 'pending'
  const [search, setSearch] = useState('')
  const q = useDebounced(search.trim())
  const [field, setField] = useState('')
  const majors = useLoad(() => authApi.registerOptions(), []).data?.majors ?? []   // مجالات الأفكار = التخصصات

  const state = useLoad(() => committeeApi.ideas({
    status:  tab === 'all' ? undefined : tab === 'awaiting' ? 'pending' : tab,
    my_vote: tab === 'awaiting' ? 'not_voted' : undefined,
    search:  q,
    field,
  }), [tab, q, field])

  return (
    <StaffPage crumbs={[{ label: 'نظرة عامة', to: '/committee/dashboard' }, { label: 'مراجعة الأفكار' }]}
      title="مراجعة الأفكار"
      sub={state.data ? `تُحسم الفكرة عند ${state.data.summary.votes_required} أصوات متطابقة، ويمكنك تغيير صوتك لاحقاً.` : 'صوّت على الأفكار المقترحة في الفصل الحالي.'}>
      <div className="st-toolbar">
        <SearchBox value={search} onChange={setSearch} placeholder="ابحث بعنوان الفكرة أو رمزها" />
        <FilterSelect label="المجال" value={field} onChange={setField} options={majors.map(m => ({ value: m, label: m }))} />
      </div>
      <LoadState {...state} onRetry={state.reload}>
        {({ ideas, summary: s }) => (
          <>
            <Tabs value={tab} onChange={k => setParams({ status: k }, { replace: true })} tabs={[
              { key: 'awaiting', label: `تنتظر صوتي (${s.awaiting_my_vote})` },
              { key: 'pending',  label: `قيد المراجعة (${s.pending})` },
              { key: 'approved', label: `معتمدة (${s.approved})` },
              { key: 'rejected', label: `مرفوضة (${s.rejected})` },
              { key: 'all',      label: 'الكل' },
            ]} />
            {ideas.length === 0 ? (
              <EmptyState card art={q || field ? 'search' : 'ideas'}
                title={q || field ? 'لا توجد أفكار تطابق البحث' : 'لا توجد أفكار هنا'}
                text={q || field ? 'جرّب كلمة أخرى أو تبويباً آخر.' : tab === 'awaiting' ? 'صوّتَّ على كل الأفكار قيد المراجعة.' : undefined} />
            ) : (
              <div className="st-list">
                {ideas.map(i => (
                  <Link key={i.id} to={`/committee/ideas/${i.id}`} className="st-item">
                    <div className="st-item-head">
                      <div>
                        <div className="st-item-title">{i.title}</div>
                        <div className="st-item-meta">
                          <span>{i.code}</span><span>{i.field}</span>
                          <span>{i.proposed_by ? `اقترحها ${i.proposed_by}` : 'من بنك الأفكار'}</span>
                          {i.supervisor && <span>المشرف: {i.supervisor}</span>}
                          <span>{formatDate(i.created_at)}</span>
                        </div>
                      </div>
                      <Badge tone={decisionTone(i.status)}>{i.status_label}</Badge>
                    </div>
                    <div className="st-item-foot">
                      <span className="st-votes">
                        <span className="yes">{i.votes.approve} موافق</span>
                        <span className="no">{i.votes.reject} رافض</span>
                      </span>
                      {i.my_vote
                        ? <Badge tone={i.my_vote === 'approve' ? 'success' : 'danger'}>صوتك: {i.my_vote === 'approve' ? 'موافق' : 'رافض'}</Badge>
                        : <Badge tone="muted">لم تصوّت</Badge>}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
      </LoadState>
    </StaffPage>
  )
}
