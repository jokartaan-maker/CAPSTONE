/**
 * Toasts — small transient messages in the corner.
 *
 *   toast.success('تم الحفظ')            // from anywhere (no hook needed)
 *   toast.error('تعذّر الحفظ', { description: '...' })
 *   const [msg, setMsg] = useToastMessage()   // drop-in for useState('') success messages
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Icon, type IconName } from './icons'
import './Toast.css'

export type ToastVariant = 'success' | 'error' | 'info' | 'warning'

export interface ToastOptions {
  description?: ReactNode
  /** ms; 0 = stays until closed */
  duration?: number
  action?: { label: string; onClick: () => void }
  /** عند اختفائه لأي سبب: انتهاء الوقت أو الإغلاق أو امتلاء القائمة */
  onClose?: () => void
}

interface ToastItem extends ToastOptions {
  id: number
  variant: ToastVariant
  title: ReactNode
  leaving?: boolean
}

/* ── tiny global store so toast() works outside React components too ── */
type Listener = (items: ToastItem[]) => void
let items: ToastItem[] = []
let seq = 0
const listeners = new Set<Listener>()
const emit = () => listeners.forEach(l => l(items))
const MAX = 4

function push(variant: ToastVariant, title: ReactNode, opts: ToastOptions = {}) {
  const id = ++seq
  // collapse an identical toast that is still visible instead of stacking duplicates
  const all  = [...items.filter(t => !(t.title === title && t.variant === variant && !t.leaving && !t.onClose)), { id, variant, title, ...opts }]
  const gone = items.filter(t => !all.slice(-MAX).includes(t) && !t.leaving)
  items = all.slice(-MAX)
  gone.forEach(t => t.onClose?.())
  emit()
  return id
}

function dismiss(id: number) {
  const closing = items.find(t => t.id === id && !t.leaving)
  closing?.onClose?.()
  items = items.map(t => (t.id === id ? { ...t, leaving: true } : t))
  emit()
  window.setTimeout(() => { items = items.filter(t => t.id !== id); emit() }, 220)
}

export const toast = {
  success: (title: ReactNode, o?: ToastOptions) => push('success', title, o),
  error:   (title: ReactNode, o?: ToastOptions) => push('error', title, { duration: 6000, ...o }),
  info:    (title: ReactNode, o?: ToastOptions) => push('info', title, o),
  warning: (title: ReactNode, o?: ToastOptions) => push('warning', title, o),
  dismiss,
}

/**
 * Drop-in replacement for `useState('')` holding a success message:
 * every non-empty value set through the setter is shown as a toast.
 * The returned value stays '' so the old inline <Alert> never renders.
 */
export function useToastMessage(variant: ToastVariant = 'success'): [string, (m: string) => void] {
  const set = useCallback((m: string) => { if (m) push(variant, m) }, [variant])
  return ['', set]
}

/* ── UI ── */
const ICON: Record<ToastVariant, IconName> = {
  success: 'checkCircle', error: 'xCircle', info: 'info', warning: 'alert',
}

function ToastCard({ t }: { t: ToastItem }) {
  const duration = t.duration ?? 4000
  const [paused, setPaused] = useState(false)
  const remaining = useRef(duration)
  const startedAt = useRef(Date.now())

  useEffect(() => {
    if (!duration || paused || t.leaving) return
    startedAt.current = Date.now()
    const timer = window.setTimeout(() => dismiss(t.id), remaining.current)
    return () => {
      window.clearTimeout(timer)
      remaining.current -= Date.now() - startedAt.current
    }
  }, [paused, duration, t.id, t.leaving])

  return (
    <div
      className={`toast toast--${t.variant}${t.leaving ? ' is-leaving' : ''}`}
      role={t.variant === 'error' ? 'alert' : 'status'}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <span className="toast-icon"><Icon name={ICON[t.variant]} size={18} /></span>
      <div className="toast-body">
        <div className="toast-title">{t.title}</div>
        {t.description && <div className="toast-desc">{t.description}</div>}
      </div>
      {t.action && (
        <button type="button" className="toast-action" onClick={() => { t.action!.onClick(); dismiss(t.id) }}>
          {t.action.label}
        </button>
      )}
      <button type="button" className="toast-close" onClick={() => dismiss(t.id)} aria-label="إغلاق">
        <Icon name="x" size={14} />
      </button>
      {duration > 0 && (
        <span
          className="toast-timer"
          style={{ animationDuration: `${duration}ms`, animationPlayState: paused ? 'paused' : 'running' }}
        />
      )}
    </div>
  )
}

export function Toaster() {
  const [list, setList] = useState<ToastItem[]>(items)
  useEffect(() => {
    listeners.add(setList)
    return () => { listeners.delete(setList) }
  }, [])

  return createPortal(
    <div className="toaster" aria-live="polite">
      {list.map(t => <ToastCard key={t.id} t={t} />)}
    </div>,
    document.body,
  )
}
