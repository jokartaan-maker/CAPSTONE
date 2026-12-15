import { useCallback, useEffect } from 'react'
import { useBlocker } from 'react-router-dom'
import { hasUnsaved, setLeavePrompt } from '../lib/unsaved'
import { useConfirm } from './ui/ConfirmDialog'

/** نافذة «تعديلات لم تُحفظ» الوحيدة في الموقع، وتوقف الانتقال وزر الرجوع حتى يقرر المستخدم */
export function UnsavedGuard() {
  const { dialog, confirm } = useConfirm()
  const ask = useCallback(() => confirm({
    title:        'لديك تعديلات لم تُحفظ',
    message:      'إذا خرجت الآن يضيع ما كتبته.',
    confirmLabel: 'الخروج بدون حفظ',
    cancelLabel:  'متابعة الكتابة',
    danger:       true,
    icon:         'alert',
  }), [confirm])

  useEffect(() => setLeavePrompt(ask), [ask])

  // الانتقال إلى صفحة الدخول يعني أن الجلسة انتهت، فلا فائدة من السؤال
  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    currentLocation.pathname !== nextLocation.pathname && !nextLocation.pathname.endsWith('/login') && hasUnsaved())

  useEffect(() => {
    if (blocker.state !== 'blocked') return
    let live = true
    void ask().then(ok => {
      if (!live) return
      if (ok) blocker.proceed(); else blocker.reset()
    })
    return () => { live = false }
  }, [blocker, ask])

  return dialog
}
