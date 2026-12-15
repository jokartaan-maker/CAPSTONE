import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Icon, type IconName } from '../ui/icons'
import { AR, countAr, daysUntil, formatDate, formatDayMonth, formatTime } from '../../lib/format'
import { CountUp } from '../ui/CountUp'
import './Dash.css'

/* ════════════════════════════════════════════════════════════
   قطع لوحات التحكم الأربع. كل لوحة ترتّبها حسب عمل الدور:
   WorkQueue ما يحتاج قراراً الآن — NextUp الموعد القادم (العنصر الملوّن الوحيد)
   StageRail مراحل التسليم — Panel إطار موحّد — Split شريط مقسوم — MeterRow صف بنسبة
════════════════════════════════════════════════════════════ */

export type Tone = 'good' | 'warn' | 'bad' | 'info' | 'muted'

export function Tag({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`dx-tag dx-${tone}`}>{children}</span>
}

/** سطر التاريخ تحت التحية */
export const todayLine = (...extra: (string | null | undefined)[]) =>
  [formatDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' }), ...extra].filter(Boolean).join(' · ')

export function Panel({ title, sub, link, className = '', children }: {
  title: string; sub?: ReactNode; link?: { to: string; label: string }; className?: string; children: ReactNode
}) {
  return (
    <section className={`dx-panel ${className}`}>
      <header className="dx-panel-head">
        <div>
          <h2>{title}</h2>
          {sub && <p>{sub}</p>}
        </div>
        {link && <Link to={link.to} className="dx-link">{link.label}<Icon name="chevronL" size={14} /></Link>}
      </header>
      {children}
    </section>
  )
}

/** رسالة قصيرة داخل لوحة لا بيانات فيها */
export function Quiet({ icon = 'checkCircle', title, children }: { icon?: IconName; title: string; children?: ReactNode }) {
  return (
    <div className="dx-quiet">
      <Icon name={icon} size={22} strokeWidth={1.7} />
      <div><strong>{title}</strong>{children && <p>{children}</p>}</div>
    </div>
  )
}

/* ════════ قائمة العمل ════════ */
export interface QueueItem {
  id:     string
  kind:   string
  icon:   IconName
  tone:   Exclude<Tone, 'good'>
  title:  string
  meta?:  ReactNode
  tag?:   string
  to:     string
  action: string
}
export interface QueueKind { key: string; label: string; count: number; to: string }

const RANK = { bad: 0, warn: 1, info: 2, muted: 3 }
const QUEUE_MAX = 6

export function WorkQueue({ items, kinds, empty }: { items: QueueItem[]; kinds: QueueKind[]; empty: string }) {
  const [kind, setKind] = useState('')
  const [open, setOpen] = useState(false)
  const used   = kinds.filter(k => k.count > 0)
  const active = used.length === 1 ? used[0] : used.find(k => k.key === kind)
  const total  = used.reduce((n, k) => n + k.count, 0)
  const sorted = items.filter(i => !active || i.kind === active.key).sort((a, b) => RANK[a.tone] - RANK[b.tone])
  const shown  = open ? sorted : sorted.slice(0, QUEUE_MAX)
  // الخادم يرسل أول العناصر فقط من بعض الأنواع
  const partial = active && active.count > sorted.length

  return (
    <section className="dx-panel dx-queue">
      <header className="dx-panel-head">
        <div><h2>يحتاجك الآن{total > 0 && <span className="dx-count">{total}</span>}</h2></div>
      </header>
      {total === 0 ? <Quiet title="لا شيء ينتظرك">{empty}</Quiet> : <>
        {used.length > 1 && (
          <div className="dx-chips" role="group" aria-label="تصفية القائمة">
            <button type="button" aria-pressed={!active} onClick={() => setKind('')}>الكل</button>
            {used.map(k => (
              <button key={k.key} type="button" aria-pressed={active?.key === k.key} onClick={() => setKind(k.key)}>
                {k.label}<span>{k.count}</span>
              </button>
            ))}
          </div>
        )}
        <ul className="dx-rows">
          {shown.map(i => (
            <li key={i.id}>
              <Link to={i.to} className="dx-row">
                <span className={`dx-row-icon dx-${i.tone}`}><Icon name={i.icon} size={17} /></span>
                <span className="dx-row-text">
                  <span className="dx-row-title">{i.title}</span>
                  {i.meta && <span className="dx-row-meta">{i.meta}</span>}
                </span>
                {i.tag && <Tag tone={i.tone}>{i.tag}</Tag>}
                <span className="dx-row-go">{i.action}<Icon name="chevronL" size={14} /></span>
              </Link>
            </li>
          ))}
        </ul>
        {!open && sorted.length > QUEUE_MAX
          ? <button type="button" className="dx-more" onClick={() => setOpen(true)}>عرض {sorted.length - QUEUE_MAX} إضافية</button>
          : partial && <Link to={active.to} className="dx-more">عرض الكل ({active.count})</Link>}
      </>}
    </section>
  )
}

/* ════════ الموعد القادم ════════ */
export function NextUp({ label = 'الموعد القادم', title, due, children, action, empty }: {
  label?: string; title?: string; due?: string | null; children?: ReactNode
  action?: { to: string; label: string }; empty?: string
}) {
  const days = due ? daysUntil(due) : null
  // "10 أيام" ← الرقم كبير والوحدة بجانبه
  const [big, unit] = days === null ? ['', ''] : days <= 0 ? ['اليوم', ''] : days === 1 ? ['غداً', ''] : days === 2 ? ['يومان', ''] : countAr(days, AR.day).split(' ')
  return (
    <section className="dx-next">
      <div className="dx-next-label">{label}</div>
      {due && title ? <>
        <div className="dx-next-big"><strong>{days !== null && days > 2 ? <CountUp value={days} /> : big}</strong>{unit && <span>{unit}</span>}</div>
        <h2>{title}</h2>
        <p>{formatDate(due, { weekday: 'long', day: 'numeric', month: 'long' })}{due.length > 10 && `، ${formatTime(due)}`}</p>
        {children}
      </> : <p className="dx-next-empty">{empty}</p>}
      {action && <Link to={action.to} className="dx-next-btn">{action.label}<Icon name="arrowL" size={15} /></Link>}
    </section>
  )
}

/** كم فريقاً سلّم، داخل NextUp */
export function NextUpTeams({ done, total }: { done: number; total: number }) {
  if (total === 0) return null
  return (
    <div className="dx-next-teams">
      <div className="dx-next-bar" aria-hidden="true"><span style={{ width: `${(done / total) * 100}%` }} /></div>
      <span>سلّم {done} من {total}</span>
    </div>
  )
}

/* ════════ مراحل التسليم ════════ */
export interface Stage {
  id:     number
  title:  string
  due_at: string
  state:  'done' | 'wait' | 'part' | 'bad' | 'next' | 'later'
  note:   string
  to?:    string
  /** نسبة الفرق التي سلّمت، للوحات الإدارة */
  percent?: number
}

export function StageRail({ stages }: { stages: Stage[] }) {
  return (
    <ol className="dx-rail">
      {stages.map((s, i) => {
        const body = <>
          <span className="dx-rail-node" aria-hidden="true">
            {s.state === 'done' ? <Icon name="check" size={14} strokeWidth={3} />
              : s.state === 'bad' ? <Icon name="x" size={13} strokeWidth={3} />
              : s.state === 'wait' ? <Icon name="clock" size={14} /> : i + 1}
          </span>
          <span className="dx-rail-text">
            <span className="dx-rail-title">{s.title}</span>
            <span className="dx-rail-date">{formatDayMonth(s.due_at)}</span>
            <span className="dx-rail-note">{s.note}</span>
            {s.percent !== undefined && <span className="dx-bar" aria-hidden="true"><span style={{ width: `${s.percent}%` }} /></span>}
          </span>
        </>
        return (
          <li key={s.id} className={`is-${s.state}`} aria-current={s.state === 'next' ? 'step' : undefined}>
            {s.to ? <Link to={s.to}>{body}</Link> : <div>{body}</div>}
          </li>
        )
      })}
    </ol>
  )
}

/** مراحل اللجنة والإدارة: كم فريقاً سلّم في كل مرحلة */
export function teamStages(list: { id: number; title: string; due_at: string; is_past: boolean; submitted: number; total: number; pending: number }[], to?: string): Stage[] {
  const next = list.find(d => !d.is_past)?.id
  return list.map(d => ({
    id: d.id, title: d.title, due_at: d.due_at, to,
    state: d.is_past ? (d.pending > 0 ? 'wait' : d.submitted === d.total ? 'done' : d.submitted === 0 ? 'bad' : 'part') : d.id === next ? 'next' : 'later',
    note:  d.is_past && d.pending > 0 ? `سلّم ${d.submitted} من ${d.total}، ${d.pending} بلا تقييم` : `سلّم ${d.submitted} من ${d.total}`,
    percent: d.total ? (d.submitted / d.total) * 100 : 0,
  }))
}

/* ════════ أشرطة ════════ */
export function Split({ parts, label }: { parts: { label: string; value: number; tone: 'good' | 'main' | 'warn' | 'none' }[]; label: string }) {
  const total = parts.reduce((n, p) => n + p.value, 0)
  return (
    <div className="dx-split">
      <div className="dx-split-bar" role="img" aria-label={`${label}: ${parts.map(p => `${p.label} ${p.value}`).join('، ')}`}>
        {total > 0 && parts.filter(p => p.value > 0).map(p => (
          <span key={p.label} className={`m-${p.tone}`} style={{ flexGrow: p.value }} title={`${p.label}: ${p.value} من ${total}`} />
        ))}
      </div>
      <ul>{parts.map(p => <li key={p.label}><i className={`m-${p.tone}`} />{p.label}<strong>{p.value}</strong></li>)}</ul>
    </div>
  )
}

export function MeterRow({ title, meta, value, percent, to, end }: {
  title: string; meta?: ReactNode; value: ReactNode; percent: number; to?: string; end?: ReactNode
}) {
  const body = <>
    <span className="dx-meter-top">
      <span className="dx-meter-title">{title}</span>
      <span className="dx-meter-value">{value}</span>
    </span>
    <span className="dx-bar" aria-hidden="true"><span style={{ width: `${Math.min(percent, 100)}%` }} /></span>
    {(meta || end) && <span className="dx-meter-meta"><span>{meta}</span>{end}</span>}
  </>
  return <li>{to ? <Link to={to} className="dx-meter">{body}</Link> : <div className="dx-meter">{body}</div>}</li>
}

/** أرقام للاطلاع في سطح واحد مقسوم */
export function Figures({ items }: { items: { label: string; value: ReactNode; sub: string; to: string }[] }) {
  return (
    <nav className="dx-figures" aria-label="أرقام المنصة">
      {items.map(f => (
        <Link key={f.label} to={f.to}>
          <span className="dx-fig-label">{f.label}</span>
          <strong>{typeof f.value === 'number' ? <CountUp value={f.value} /> : f.value}</strong>
          <span className="dx-fig-sub">{f.sub}</span>
        </Link>
      ))}
    </nav>
  )
}

export function DashSkeleton() {
  const bar = (w: string, h = 12) => <div className="skel-block" style={{ width: w, height: h, borderRadius: 6 }} />
  return (
    <div className="dx" aria-busy="true" aria-label="جارٍ التحميل">
      <div className="dx-cols">
        <div className="dx-panel dx-skel">{bar('30%', 18)}{[70, 60, 75, 55].map(w => <div key={w}>{bar(`${w}%`)}</div>)}</div>
        <div className="dx-panel dx-skel">{bar('40%')}{bar('55%', 40)}{bar('70%')}</div>
      </div>
      <div className="dx-panel dx-skel">{bar('20%', 18)}{bar('100%', 64)}</div>
    </div>
  )
}

/** مكان لوحة لم تصل بياناتها بعد */
export function PanelSkeleton() {
  return (
    <div className="dx-panel dx-skel" aria-busy="true" aria-label="جارٍ التحميل">
      {['25%', '80%', '60%'].map(w => <div key={w} className="skel-block" style={{ width: w, height: 14, borderRadius: 6 }} />)}
    </div>
  )
}
