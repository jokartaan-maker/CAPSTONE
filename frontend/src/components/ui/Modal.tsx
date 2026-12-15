import { useId, useRef, type FormEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useDialog } from '../../hooks/useDialog'
import { useFormDirty, useUnsaved } from '../../lib/unsaved'
import { Icon } from './icons'

/**
 * نافذة منبثقة بنفس تنسيق .modal-* الموجود في index.css.
 * مع onSubmit تصبح نموذجاً: Enter يرسل، والأزرار في footer.
 * علامة الإغلاق وEscape والضغط خارج النافذة تسأل أولاً إذا كُتب شيء، أما زر «إلغاء» فقرار صريح.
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
  const boxRef  = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const guard   = useUnsaved(useFormDirty(boxRef))
  const dismiss = () => guard(onClose)
  useDialog(boxRef, dismiss)

  const inner = <>
    <div className="modal-body">{children}</div>
    {footer && <div className="modal-footer st-modal-footer">{footer}</div>}
  </>

  return createPortal(
    <div className="modal-overlay" dir="rtl" onMouseDown={e => { if (e.target === e.currentTarget) dismiss() }}>
      <div className="modal-box" style={{ maxWidth: width, outline: 'none' }} ref={boxRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title" id={titleId}>{title}</h2>
            {sub && <p className="modal-sub">{sub}</p>}
          </div>
          <button type="button" className="modal-close" onClick={dismiss} aria-label="إغلاق">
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
