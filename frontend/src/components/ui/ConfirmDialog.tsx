/**
 * ConfirmDialog — بديل احترافي لـ window.confirm()
 * الاستخدام:
 *   const { dialog, confirm } = useConfirm()
 *   ...
 *   if (!await confirm({ title: '...', message: '...', danger: true })) return
 *   ...
 *   return <>{dialog}</>
 */
import { useState, useCallback } from 'react'
import './ConfirmDialog.css'

interface ConfirmOptions {
  title:        string
  message?:     string
  confirmLabel?: string
  cancelLabel?:  string
  danger?:       boolean
}

interface DialogState extends ConfirmOptions {
  resolve: (v: boolean) => void
}

export function useConfirm() {
  const [state, setState] = useState<DialogState | null>(null)

  const confirm = useCallback((opts: ConfirmOptions): Promise<boolean> => {
    return new Promise(resolve => {
      setState({ ...opts, resolve })
    })
  }, [])

  const handleConfirm = () => {
    state?.resolve(true)
    setState(null)
  }

  const handleCancel = () => {
    state?.resolve(false)
    setState(null)
  }

  const dialog = state ? (
    <div className="cd-overlay" onClick={handleCancel} role="dialog" aria-modal="true">
      <div className="cd-box" onClick={e => e.stopPropagation()}>

        {/* Icon */}
        <div className={`cd-icon-wrap ${state.danger ? 'danger' : 'info'}`}>
          {state.danger ? (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 6 5 6 21 6"/>
              <path d="M19 6l-1 14H6L5 6"/>
              <path d="M10 11v6M14 11v6M9 6V4h6v2"/>
            </svg>
          ) : (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
          )}
        </div>

        {/* Content */}
        <div className="cd-content">
          <h3 className="cd-title">{state.title}</h3>
          {state.message && <p className="cd-message">{state.message}</p>}
        </div>

        {/* Actions */}
        <div className="cd-actions">
          <button className="cd-cancel-btn" onClick={handleCancel}>
            {state.cancelLabel ?? 'إلغاء'}
          </button>
          <button
            className={`cd-confirm-btn ${state.danger ? 'danger' : 'primary'}`}
            onClick={handleConfirm}
            autoFocus
          >
            {state.confirmLabel ?? 'تأكيد'}
          </button>
        </div>

      </div>
    </div>
  ) : null

  return { dialog, confirm }
}
