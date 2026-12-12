import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { dayKey, formatDate, parseDate, todayKey } from '../../lib/format'
import { WEEKDAYS, WEEKDAYS_SHORT, buildMonth, satIndex } from '../../lib/calendar'
import './DateField.css'

/**
 * حقل اختيار تاريخ بالعربي، بديل <input type="date"> (الذي يرسمه المتصفح بلغته وبصيغة yyyy-mm-dd).
 * القيمة نفسها كما يتوقعها الخادم: "YYYY-MM-DD" أو "" (فارغ).
 * كل النصوص والتنسيق من lib/format، والأسبوع يبدأ بالسبت مثل صفحة التقويم.
 *
 *   <DateField label="تاريخ الاستحقاق" value={dueDate} onChange={setDueDate} min={todayKey()} />
 */
interface Props {
  value:        string
  onChange:     (value: string) => void
  label?:       string
  id?:          string
  /** أقدم تاريخ مسموح "YYYY-MM-DD" */
  min?:         string
  /** أحدث تاريخ مسموح "YYYY-MM-DD" */
  max?:         string
  placeholder?: string
  error?:       string
  required?:    boolean
  /** إظهار زر "مسح" (الافتراضي نعم) */
  clearable?:   boolean
}

const addDays   = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }
const monthOf   = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1)

export function DateField({
  value, onChange, label, id, min, max, placeholder = 'اختر تاريخاً', error, required, clearable = true,
}: Props) {
  const autoId  = useId()
  const fieldId = id ?? `date-${autoId}`
  const wrapRef = useRef<HTMLDivElement>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const btnRef  = useRef<HTMLButtonElement>(null)
  const popRef  = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<CSSProperties>({})

  const selected = value ? parseDate(value) : null
  const today    = parseDate(todayKey())

  const [open,   setOpen]   = useState(false)
  const [cursor, setCursor] = useState(() => monthOf(selected ?? today))   // الشهر المعروض
  const [focus,  setFocus]  = useState<Date>(() => selected ?? today)      // اليوم الذي عليه تركيز لوحة المفاتيح

  const days = useMemo(() => buildMonth(cursor), [cursor])

  const disabled = (d: Date) => (!!min && dayKey(d) < min) || (!!max && dayKey(d) > max)

  const openPicker = () => {
    const start = selected ?? (min && dayKey(today) < min ? parseDate(min) : today)
    setCursor(monthOf(start)); setFocus(start); setOpen(true)
  }
  const close = (restoreFocus = true) => { setOpen(false); if (restoreFocus) btnRef.current?.focus() }

  const pick = (d: Date) => {
    if (disabled(d)) return
    onChange(dayKey(d)); close()
  }

  // إغلاق عند الضغط خارج الحقل والنافذة
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node
      if (!wrapRef.current?.contains(t) && !popRef.current?.contains(t)) close(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  // النافذة تُرسم في body (portal) حتى لا تقصّها النوافذ المنبثقة ذات التمرير؛
  // موضعها يُحسب من الحقل، وتنقلب للأعلى إذا لم يبقَ مكان تحته
  useLayoutEffect(() => {
    if (!open) return
    const place = () => {
      const r = btnRef.current?.getBoundingClientRect()
      const h = popRef.current?.offsetHeight ?? 340
      const w = popRef.current?.offsetWidth ?? 296
      if (!r) return
      const below = window.innerHeight - r.bottom
      const top = below < h + 12 && r.top > h + 12 ? r.top - h - 6 : r.bottom + 6
      // RTL: محاذاة الحافة اليمنى للنافذة مع الحافة اليمنى للحقل، ضمن حدود الشاشة
      const left = Math.min(Math.max(8, r.right - w), window.innerWidth - w - 8)
      setPos({ top, left })
    }
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => { window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true) }
  }, [open, cursor])

  // نقل التركيز لليوم الحالي في الشبكة
  useEffect(() => {
    if (!open) return
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-day="${dayKey(focus)}"]`)?.focus()
  }, [open, focus, cursor])

  const moveFocus = (d: Date) => {
    setFocus(d)
    if (d.getMonth() !== cursor.getMonth() || d.getFullYear() !== cursor.getFullYear()) setCursor(monthOf(d))
  }

  // لوحة المفاتيح (الاتجاه من اليمين لليسار: السهم الأيسر = اليوم التالي)
  const onGridKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const map: Record<string, number> = { ArrowLeft: 1, ArrowRight: -1, ArrowDown: 7, ArrowUp: -7 }
    if (e.key in map) { e.preventDefault(); moveFocus(addDays(focus, map[e.key])); return }
    if (e.key === 'PageDown') { e.preventDefault(); moveFocus(new Date(focus.getFullYear(), focus.getMonth() + 1, Math.min(focus.getDate(), 28))) }
    if (e.key === 'PageUp')   { e.preventDefault(); moveFocus(new Date(focus.getFullYear(), focus.getMonth() - 1, Math.min(focus.getDate(), 28))) }
    if (e.key === 'Home')     { e.preventDefault(); moveFocus(addDays(focus, -satIndex(focus))) }
    if (e.key === 'End')      { e.preventDefault(); moveFocus(addDays(focus, 6 - satIndex(focus))) }
  }

  const shiftMonth = (delta: number) => {
    const c = new Date(cursor.getFullYear(), cursor.getMonth() + delta, 1)
    setCursor(c); setFocus(c)
  }

  return (
    <div className="df" ref={wrapRef} onKeyDown={e => { if (e.key === 'Escape' && open) { e.stopPropagation(); close() } }}>
      {label && (
        <label htmlFor={fieldId} className="field-label">
          {required && <span className="req">* </span>}{label}
        </label>
      )}

      <div className="df-input-wrap">
        <button
          ref={btnRef} id={fieldId} type="button"
          className={`control df-trigger${error ? ' has-error' : ''}${open ? ' is-open' : ''}`}
          aria-haspopup="dialog" aria-expanded={open}
          onClick={() => (open ? close() : openPicker())}
        >
          <svg className="df-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>
          </svg>
          <span className={selected ? 'df-value' : 'df-placeholder'}>
            {selected ? formatDate(selected, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : placeholder}
          </span>
        </button>
        {clearable && selected && !open && (
          <button type="button" className="df-clear" onClick={() => onChange('')} aria-label="مسح التاريخ">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden>
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>
        )}
      </div>

      {open && createPortal(
        <div className="df-pop" role="dialog" aria-label={label ?? 'اختيار تاريخ'} ref={popRef} style={pos} dir="rtl"
          onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); close() } }}>
          <div className="df-head">
            <button type="button" className="df-nav" onClick={() => shiftMonth(-1)} aria-label="الشهر السابق">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 6l6 6-6 6"/></svg>
            </button>
            <div className="df-month" aria-live="polite">{formatDate(cursor, { month: 'long', year: 'numeric' })}</div>
            <button type="button" className="df-nav" onClick={() => shiftMonth(1)} aria-label="الشهر التالي">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 6l-6 6 6 6"/></svg>
            </button>
          </div>

          <div className="df-weekdays" aria-hidden>
            {WEEKDAYS_SHORT.map((w, i) => <span key={w} className={i === 6 ? 'is-weekend' : ''} title={WEEKDAYS[i]}>{w}</span>)}
          </div>

          <div className="df-grid" role="grid" ref={gridRef} onKeyDown={onGridKey}>
            {days.map(d => {
              const key = dayKey(d)
              const out = d.getMonth() !== cursor.getMonth()
              const isSel = !!selected && key === dayKey(selected)
              const isToday = key === dayKey(today)
              const off = disabled(d)
              return (
                <button key={key} type="button" data-day={key}
                  className={['df-day', out && 'is-out', isSel && 'is-selected', isToday && 'is-today', satIndex(d) === 6 && 'is-weekend'].filter(Boolean).join(' ')}
                  disabled={off}
                  tabIndex={key === dayKey(focus) ? 0 : -1}
                  aria-pressed={isSel}
                  aria-label={formatDate(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + (isToday ? ' (اليوم)' : '')}
                  onClick={() => pick(d)}
                >
                  {formatDate(d, { day: 'numeric' })}
                </button>
              )
            })}
          </div>

          <div className="df-foot">
            <button type="button" className="df-link" disabled={disabled(today)} onClick={() => pick(today)}>اليوم</button>
            {clearable && <button type="button" className="df-link df-link-muted" onClick={() => { onChange(''); close() }}>مسح</button>}
          </div>
        </div>,
        document.body,
      )}

      {error && <span className="field-error">{error}</span>}
    </div>
  )
}
