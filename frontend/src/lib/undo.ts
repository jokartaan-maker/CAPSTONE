import { useCallback, useSyncExternalStore } from 'react'
import { ApiError } from '../api/client'
import { toast } from '../components/ui/Toast'

/**
 * حذف مع إمكانية التراجع. الخادم لا يوفّر استرجاعاً، لذلك العنصر يختفي فوراً
 * ولا يُرسل طلب الحذف إلا بعد أن يختفي التنبيه بدون الضغط على «تراجع».
 */
const pending = new Map<string, () => Promise<void>>()
let hidden: ReadonlySet<string> = new Set()
const listeners = new Set<() => void>()

function setHidden(key: string, on: boolean) {
  const next = new Set(hidden)
  if (on) next.add(key); else next.delete(key)
  hidden = next
  listeners.forEach(l => l())
}

export function deleteWithUndo({ key, message, commit, onDone }: {
  /** مفتاح فريد للعنصر، مثل task-12 */
  key:     string
  message: string
  commit:  () => Promise<unknown>
  /** بعد تأكيد الخادم، لتحديث القائمة قبل إظهارها من جديد */
  onDone?: () => unknown
}) {
  if (pending.has(key)) return
  setHidden(key, true)
  pending.set(key, async () => {
    pending.delete(key)
    try {
      await commit()
      await onDone?.()
    } catch (e) {
      toast.error('لم يتم الحذف', { description: e instanceof ApiError ? e.message : 'تعذّر الاتصال بالخادم' })
    }
    setHidden(key, false)
  })
  toast.success(message, {
    duration: 6000,
    action:  { label: 'تراجع', onClick: () => { pending.delete(key); setHidden(key, false) } },
    onClose: () => { void pending.get(key)?.() },
  })
}

/** يرسل ما ينتظر الآن: قبل تسجيل الخروج، وعند إغلاق الصفحة */
export const flushDeletes = () => Promise.all([...pending.values()].map(run => run()))
window.addEventListener('pagehide', () => { void flushDeletes() })

/** هل العنصر محذوف بانتظار انتهاء مهلة التراجع؟ */
export function useHidden() {
  const set = useSyncExternalStore(cb => { listeners.add(cb); return () => { listeners.delete(cb) } }, () => hidden)
  return useCallback((key: string) => set.has(key), [set])
}
