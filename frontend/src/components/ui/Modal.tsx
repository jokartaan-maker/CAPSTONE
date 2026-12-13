import { useEffect, useRef, type FormEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './icons'

/**
 * نافذة منبثقة بنفس تنسيق .modal-* الموجود في index.css.
 * مع onSubmit تصبح نموذجاً: Enter يرسل، والأزرار في footer.
 */
export function Modal({ title, sub, onClose, onSubmit, footer, width = 540, children }: {
  title:     ReactNode
  sub?:      ReactNode
  onClose:   () => void
  onSubmit?: () => void
  footer?:   ReactNode
  width?:    number
  children:  ReactNode
}) {
  const boxRef   = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeRef.current() }
    document.addEventListener('keydown', onKey)
    boxRef.current?.focus()
    return () => { document.removeEventListener('keydown', onKey); previous?.focus?.() }
  }, [])

  const inner = <>
    <div className="modal-body">{children}</div>
    {footer && <div className="modal-footer st-modal-footer">{footer}</div>}
  </>

  return createPortal(
    <div className="modal-overlay" dir="rtl" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="modal-box" style={{ maxWidth: width, outline: 'none' }} ref={boxRef} tabIndex={-1} role="dialog" aria-modal="true">
        <div className="modal-header">
          <div>
            <h2 className="modal-title">{title}</h2>
            {sub && <p className="modal-sub">{sub}</p>}
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="إغلاق">
            <Icon name="x" size={16} strokeWidth={2.5} />
          </button>
        </div>
        {onSubmit
          ? <form className="st-modal-form" noValidate onSubmit={(e: FormEvent) => { e.preventDefault(); onSubmit() }}>{inner}</form>
          : inner}
      </div>
    </div>,
    document.body,
  )
}
