import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import './EmptyState.css'

/**
 * حالة فارغة موحّدة: رسمة صغيرة + عنوان + شرح + زر للخطوة التالية.
 * الرسومات SVG تأخذ ألوانها من متغيرات الثيم، فتعمل في الوضعين الفاتح والداكن.
 *
 *   <EmptyState art="team" title="ما عندك فريق بعد"
 *     text="انضم لفريق موجود أو أنشئ فريقك على فكرة معتمدة."
 *     action={{ label: 'استكشاف الفرق', to: '/student/teams/explore' }} />
 */

export type EmptyArt =
  | 'team' | 'tasks' | 'files' | 'notes' | 'ideas'
  | 'inbox' | 'search' | 'calendar' | 'done' | 'error' | 'user'

type Action =
  | { label: string; to: string;          onClick?: never }
  | { label: string; onClick: () => void; to?: never }

interface Props {
  art:        EmptyArt
  title:      string
  text?:      ReactNode
  action?:    Action
  secondary?: Action
  /** نسخة أصغر داخل البطاقات الجانبية والقوائم */
  compact?:   boolean
  /** يلفّ الحالة ببطاقة (للاستخدام مباشرة في الصفحة) */
  card?:      boolean
}

/* ── الرسومات: خطوط بلون الهوية فوق دائرة ناعمة ── */
const GLYPHS: Record<EmptyArt, ReactNode> = {
  team: <>
    <circle cx="38" cy="40" r="9" /><path d="M22 66c0-9 7-15 16-15s16 6 16 15" />
    <circle cx="61" cy="43" r="7" className="es-soft" /><path d="M56 53c9-1 16 4 17 13" className="es-soft" />
  </>,
  tasks: <>
    <rect x="27" y="22" width="42" height="52" rx="6" />
    <path d="M36 38l4 4 7-8" className="es-accent" /><path d="M52 39h9" />
    <path d="M36 54l4 4 7-8" className="es-soft" /><path d="M52 55h9" className="es-soft" />
  </>,
  files: <>
    <path d="M30 22h24l14 14v34a4 4 0 0 1-4 4H30a4 4 0 0 1-4-4V26a4 4 0 0 1 4-4z" />
    <path d="M54 22v14h14" /><path d="M48 46v16M41 55l7 7 7-7" className="es-accent" />
  </>,
  notes: <>
    <path d="M24 28a6 6 0 0 1 6-6h36a6 6 0 0 1 6 6v24a6 6 0 0 1-6 6H44l-12 10v-10h-2a6 6 0 0 1-6-6z" />
    <path d="M34 36h28" className="es-soft" /><path d="M34 45h18" className="es-soft" />
  </>,
  ideas: <>
    <path d="M48 20a18 18 0 0 0-10 33v7h20v-7a18 18 0 0 0-10-33z" />
    <path d="M40 68h16M43 75h10" /><path d="M48 32v10M43 37h10" className="es-accent" />
  </>,
  inbox: <>
    <path d="M22 50l9-24h34l9 24v18a4 4 0 0 1-4 4H26a4 4 0 0 1-4-4z" />
    <path d="M22 50h15l4 7h14l4-7h15" className="es-accent" />
  </>,
  search: <>
    <circle cx="44" cy="44" r="18" /><path d="M57 57l14 14" />
    <path d="M38 44h12" className="es-soft" />
  </>,
  calendar: <>
    <rect x="22" y="26" width="52" height="46" rx="6" /><path d="M22 40h52M36 20v12M60 20v12" />
    <circle cx="38" cy="54" r="2.5" className="es-dot" /><circle cx="48" cy="54" r="2.5" className="es-dot es-soft-fill" /><circle cx="58" cy="54" r="2.5" className="es-dot es-soft-fill" />
  </>,
  done: <>
    <circle cx="48" cy="48" r="24" /><path d="M37 49l8 8 15-17" className="es-accent" />
  </>,
  error: <>
    <path d="M48 22l27 48H21z" /><path d="M48 40v13" className="es-accent" /><circle cx="48" cy="61" r="2.5" className="es-dot" />
  </>,
  user: <>
    <circle cx="48" cy="38" r="12" /><path d="M26 72c0-12 10-20 22-20s22 8 22 20" />
    <path d="M68 26v10M63 31h10" className="es-accent" />
  </>,
}

function Art({ art }: { art: EmptyArt }) {
  return (
    <svg className="es-art" viewBox="0 0 96 96" aria-hidden focusable="false">
      <circle cx="48" cy="48" r="44" className="es-blob" />
      <circle cx="80" cy="18" r="3" className="es-spark" />
      <circle cx="14" cy="70" r="2" className="es-spark" />
      <g className="es-lines">{GLYPHS[art]}</g>
    </svg>
  )
}

function ActionButton({ action, variant }: { action: Action; variant: 'primary' | 'ghost' }) {
  const cls = `btn btn-${variant} es-btn`
  return action.to
    ? <Link to={action.to} className={cls}>{action.label}</Link>
    : <button type="button" className={cls} onClick={action.onClick}>{action.label}</button>
}

export function EmptyState({ art, title, text, action, secondary, compact, card }: Props) {
  const body = (
    <div className={`es${compact ? ' es-compact' : ''}`} role="status">
      <Art art={art} />
      <div className="es-title">{title}</div>
      {text && <div className="es-text">{text}</div>}
      {(action || secondary) && (
        <div className="es-actions">
          {action    && <ActionButton action={action}    variant="primary" />}
          {secondary && <ActionButton action={secondary} variant="ghost" />}
        </div>
      )}
    </div>
  )
  return card ? <div className="es-card">{body}</div> : body
}
