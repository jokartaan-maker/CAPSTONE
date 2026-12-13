import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { HeaderBrand } from '../ui/HeaderBrand'
import { EmptyState } from '../ui/EmptyState'
import { Alert } from '../ui/Alert'

interface Crumb { label: string; to?: string }

/** إطار موحّد لصفحات اللجنة والإدارة: شريط علوي + عنوان + محتوى */
export function StaffPage({ crumbs, title, sub, actions, children }: {
  crumbs:   Crumb[]
  title:    ReactNode
  sub?:     ReactNode
  actions?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="sl-wrap">
      <header className="sl-topbar">
        <div className="sl-topbar-breadcrumb">
          {crumbs.map((c, i) => (
            <span key={i} className="st-crumb">
              {i > 0 && <span className="sl-topbar-sep">/</span>}
              {c.to ? <Link to={c.to}>{c.label}</Link> : <span className="sl-topbar-current">{c.label}</span>}
            </span>
          ))}
        </div>
        <HeaderBrand />
      </header>
      <div className="sl-body">
        <div className="sl-body-inner">
          <div className="sl-page-head st-head">
            <div>
              <h1 className="sl-page-title">{title}</h1>
              {sub && <p className="sl-page-sub">{sub}</p>}
            </div>
            {actions && <div className="st-head-actions">{actions}</div>}
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}

/** يعرض هيكل تحميل أو خطأ أو المحتوى. عند إعادة الجلب تبقى البيانات السابقة ظاهرة. */
export function LoadState<T>({ data, loading, error, onRetry, rows = 4, children }: {
  data: T | null; loading: boolean; error: string; onRetry: () => void; rows?: number
  children: (data: T) => ReactNode
}) {
  if (data) {
    return (
      <div className={loading ? 'st-refreshing' : undefined} aria-busy={loading}>
        {error && <Alert variant="error">{error}</Alert>}
        {children(data)}
      </div>
    )
  }
  if (error) {
    return <EmptyState card art="error" title="تعذّر تحميل البيانات" text={error} action={{ label: 'إعادة المحاولة', onClick: onRetry }} />
  }
  return (
    <div className="sl-card" aria-busy="true">
      <div className="sl-card-body st-skel">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i}>
            <div className="skel-block" style={{ width: `${55 - (i % 3) * 10}%`, height: 14, borderRadius: 5 }} />
            <div className="skel-block" style={{ width: `${85 - (i % 3) * 8}%`, height: 11, borderRadius: 4, marginTop: 8 }} />
          </div>
        ))}
      </div>
    </div>
  )
}

export type StatTone = 'blue' | 'amber' | 'purple' | 'teal' | 'red'

export function StatCards({ items }: { items: { label: string; value: ReactNode; sub: string; tone: StatTone; to?: string }[] }) {
  return (
    <div className="st-stats">
      {items.map(s => {
        const body = <>
          <div className={`sup-stat-dot sup-stat-dot-${s.tone}`} />
          <div className="sup-stat-val">{s.value}</div>
          <div className="sup-stat-label">{s.label}</div>
          <div className="sup-stat-sub">{s.sub}</div>
        </>
        return s.to
          ? <Link key={s.label} to={s.to} className="sup-stat-card st-stat-link">{body}</Link>
          : <div key={s.label} className="sup-stat-card">{body}</div>
      })}
    </div>
  )
}

export type BadgeTone = 'success' | 'warning' | 'danger' | 'muted' | 'info'
const BADGE: Record<BadgeTone, string> = {
  success: 'sup-badge-active', warning: 'sup-badge-forming', danger: 'sup-badge-rejected',
  muted: 'sup-badge-closed', info: 'st-badge-info',
}
export function Badge({ tone, children }: { tone: BadgeTone; children: ReactNode }) {
  return <span className={`sup-badge ${BADGE[tone]}`}>{children}</span>
}

/** نفس الألوان لحالات الأفكار وطلبات التسجيل */
export const decisionTone = (s: 'pending' | 'approved' | 'rejected'): BadgeTone =>
  s === 'approved' ? 'success' : s === 'rejected' ? 'danger' : 'warning'

export function Tabs<K extends string>({ tabs, value, onChange }: {
  tabs: { key: K; label: string }[]; value: K; onChange: (k: K) => void
}) {
  return (
    <div className="ideas-tabs st-tabs">
      {tabs.map(t => (
        <button key={t.key} type="button" aria-pressed={value === t.key}
          className={`idea-tab${value === t.key ? ' idea-tab-active' : ''}`} onClick={() => onChange(t.key)}>
          {t.label}
        </button>
      ))}
    </div>
  )
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="ideas-search-wrap st-search">
      <svg className="ideas-search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
      <input className="ideas-search-input" type="search" maxLength={100} aria-label={placeholder}
        placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)} />
    </div>
  )
}

/** قائمة تصفية مختصرة في شريط الأدوات */
export function FilterSelect({ label, value, onChange, options }: {
  label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[]
}) {
  return (
    <select className="control no-icon st-filter" aria-label={label} value={value} onChange={e => onChange(e.target.value)}>
      <option value="">{label}: الكل</option>
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  )
}

export function InfoList({ rows }: { rows: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="st-info">
      {rows.map(r => (
        <div key={r.label}><dt>{r.label}</dt><dd>{r.value ?? '—'}</dd></div>
      ))}
    </dl>
  )
}
