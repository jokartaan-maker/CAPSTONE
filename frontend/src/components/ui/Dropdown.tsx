import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { normalizeAr } from '../../lib/format'
import { Icon } from './icons'
import './Dropdown.css'

export interface DropdownOption { value: string | number; label: string }

/** قائمة تصفية مختصرة في شريط الأدوات */
export function FilterSelect({ label, value, onChange, options }: {
  label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[]
}) {
  return (
    <Dropdown className="st-filter" label={label} value={value} onChange={onChange}
      options={[{ value: '', label: `${label}: الكل` }, ...options]} />
  )
}

/**
 * بديل <select> الذي يرسمه المتصفح بشكله. القائمة تُرسم في body (portal) حتى لا تقصّها
 * النوافذ المنبثقة والجداول، وتعمل بلوحة المفاتيح: الأسهم، Enter، Escape، وكتابة أول الاسم.
 */
export function Dropdown({ id, value, options, onChange, placeholder = '— اختر —', emptyText = 'لا توجد خيارات', label, error, className = '' }: {
  id?:          string
  value:        string
  options:      DropdownOption[]
  onChange:     (value: string) => void
  placeholder?: string
  /** يظهر داخل القائمة عندما لا توجد خيارات */
  emptyText?:   string
  /** اسم الحقل لقارئ الشاشة عندما لا يوجد <label> */
  label?:       string
  error?:       boolean
  className?:   string
}) {
  const listId  = useId()
  const btnRef  = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const typed   = useRef({ text: '', at: 0 })
  const [open,  setOpen]  = useState(false)
  const [focus, setFocus] = useState(0)
  const [pos,   setPos]   = useState<CSSProperties>({ visibility: 'hidden' })

  const index = options.findIndex(o => String(o.value) === value)

  const show = () => { btnRef.current?.focus(); setFocus(Math.max(index, 0)); setPos({ visibility: 'hidden' }); setOpen(true) }
  const pick = (i: number) => {
    const o = options[i]
    if (o && String(o.value) !== value) onChange(String(o.value))
    setOpen(false)
  }

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node
      if (!btnRef.current?.contains(t) && !menuRef.current?.contains(t)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  // تحت الزر، أو فوقه إذا لم يبقَ مكان
  useLayoutEffect(() => {
    if (!open) return
    const place = () => {
      const r = btnRef.current?.getBoundingClientRect()
      const menu = menuRef.current
      if (!r || !menu) return
      const h = menu.offsetHeight
      const up = window.innerHeight - r.bottom < h + 12 && r.top > h + 12
      const width = Math.max(r.width, Math.min(menu.scrollWidth, window.innerWidth - 16))
      setPos({
        top: up ? r.top - h - 4 : r.bottom + 4,
        left: Math.min(Math.max(8, r.right - width), window.innerWidth - width - 8),
        minWidth: r.width,
      })
    }
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => { window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true) }
  }, [open])

  useLayoutEffect(() => {
    if (open) menuRef.current?.children[focus]?.scrollIntoView({ block: 'nearest' })
  }, [open, focus])

  const onKeyDown = (e: KeyboardEvent) => {
    const last = options.length - 1
    const move = (i: number) => { e.preventDefault(); if (open) setFocus(Math.min(Math.max(i, 0), last)); else show() }
    switch (e.key) {
      case 'ArrowDown': return move(focus + 1)
      case 'ArrowUp':   return move(focus - 1)
      case 'Home':      return open ? move(0) : undefined
      case 'End':       return open ? move(last) : undefined
      case 'Enter':
      case ' ':         e.preventDefault(); return open ? pick(focus) : show()
      case 'Tab':       return setOpen(false)
      case 'Escape':    if (open) { e.stopPropagation(); setOpen(false) } return   // لا تغلق النافذة المنبثقة معها
    }
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return
    const now = Date.now()
    typed.current = { text: (now - typed.current.at < 700 ? typed.current.text : '') + e.key, at: now }
    const i = options.findIndex(o => normalizeAr(o.label).startsWith(normalizeAr(typed.current.text)))
    if (i >= 0) { if (!open) show(); setFocus(i) }
  }

  return (
    <div className={`dd ${className}`.trim()}>
      <button ref={btnRef} id={id} type="button" role="combobox"
        className={`cselect-btn${open ? ' open' : ''}${index < 0 ? ' placeholder' : ''}${error ? ' has-error' : ''}`}
        aria-label={label} aria-haspopup="listbox" aria-expanded={open} aria-invalid={error || undefined}
        aria-controls={open ? listId : undefined} aria-activedescendant={open ? `${listId}-${focus}` : undefined}
        onClick={() => (open ? setOpen(false) : show())} onKeyDown={onKeyDown}>
        <span>{options[index]?.label ?? placeholder}</span>
        <svg className={`cselect-chevron${open ? ' rotated' : ''}`} width="13" height="13" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m6 9 6 6 6-6" /></svg>
      </button>

      {open && createPortal(
        <div ref={menuRef} id={listId} role="listbox" aria-label={label} dir="rtl" className="cselect-menu dd-menu" style={pos}>
          {options.length === 0 && <div className="dd-empty">{emptyText}</div>}
          {options.map((o, i) => (
            <div key={String(o.value)} id={`${listId}-${i}`} role="option" aria-selected={i === index}
              className={`cselect-item${i === index ? ' active' : ''}${i === focus ? ' is-focus' : ''}`}
              onMouseDown={e => e.preventDefault()} onMouseMove={() => { if (i !== focus) setFocus(i) }} onClick={() => pick(i)}>
              {o.label}
              {i === index && <span className="dd-check"><Icon name="check" size={13} strokeWidth={2.6} /></span>}
            </div>
          ))}
        </div>,
        document.body,
      )}
    </div>
  )
}

const pad = (n: number) => String(n).padStart(2, '0')
const HOURS   = Array.from({ length: 24 }, (_, h) => ({ value: pad(h), label: `${h % 12 || 12} ${h < 12 ? 'ص' : 'م'}` }))
const MINUTES = Array.from({ length: 60 }, (_, m) => ({ value: pad(m), label: pad(m) }))

/** حقل وقت بالعربي، بديل <input type="time">. القيمة "HH:MM" بنظام 24 ساعة. */
export function TimeField({ id, label, value, onChange, required }: {
  id: string; label: string; value: string; onChange: (value: string) => void; required?: boolean
}) {
  const [h = '', m = ''] = value.split(':')
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>{required && <span className="req">* </span>}{label}</label>
      <div className="tf-row">
        <Dropdown id={id} label={`${label}: الساعة`} value={h} options={HOURS} onChange={v => onChange(`${v}:${m || '00'}`)} placeholder="الساعة" />
        <span aria-hidden>:</span>
        <Dropdown label={`${label}: الدقيقة`} value={m} options={MINUTES} onChange={v => onChange(`${h || '00'}:${v}`)} placeholder="الدقيقة" />
      </div>
    </div>
  )
}
