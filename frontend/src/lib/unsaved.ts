import { useCallback, useEffect, useRef, type RefObject } from 'react'
import { flushDeletes } from './undo'

/**
 * تنبيه «لديك تعديلات لم تُحفظ». كل نموذج مفتوح يسجّل دالة تقول هل فيه تعديل،
 * ومكان واحد (UnsavedGuard) يسأل المستخدم قبل الانتقال أو الخروج أو إغلاق النافذة.
 */
type Check = () => boolean
const checks = new Set<Check>()

export const hasUnsaved = () => [...checks].some(c => c())

/** إغلاق التبويب أو إعادة التحميل: المتصفح يعرض رسالته الخاصة */
window.addEventListener('beforeunload', e => {
  if (!hasUnsaved()) return
  e.preventDefault()
  e.returnValue = ''
})

let ask: () => Promise<boolean> = () => Promise.resolve(true)
export function setLeavePrompt(fn: () => Promise<boolean>) { ask = fn }

/** يعيد true إذا لا يوجد ما يضيع، أو وافق المستخدم على الخروج بدون حفظ */
export const confirmLeave = () => (hasUnsaved() ? ask() : Promise.resolve(true))

/** تسجيل الخروج من أي مكان: يسأل عن الكتابة غير المحفوظة، ثم يرسل ما ينتظر الحذف، ثم يخرج */
export async function safeLogout(logout: () => unknown) {
  if (!await confirmLeave()) return
  await flushDeletes()
  await logout()
}

/**
 * يسجّل نموذجاً. يعيد guard: يلفّ دالة الإغلاق فتسأل أولاً إذا كان في هذا النموذج تعديل.
 * dirty قيمة جاهزة، أو دالة تُحسب وقت السؤال.
 */
export function useUnsaved(dirty: boolean | Check) {
  const now = useRef(dirty)
  now.current = dirty
  const check = useCallback(() => (typeof now.current === 'function' ? now.current() : now.current), [])

  useEffect(() => {
    checks.add(check)
    return () => { checks.delete(check) }
  }, [check])

  return useCallback((close: () => void) => {
    if (!check()) { close(); return }
    void ask().then(ok => { if (ok) close() })
  }, [check])
}

/* ── كشف التعديل داخل نافذة بدون ربط كل حقل ── */
const FIELDS = 'input:not([type=search]):not([type=hidden]):not(.ideas-search-input), textarea, select, .cselect-btn, .df-trigger'

function valueOf(el: Element): string {
  if (el instanceof HTMLInputElement && (el.type === 'checkbox' || el.type === 'radio')) return String(el.checked)
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) return el.value
  return el.textContent ?? ''      // القوائم وحقول التاريخ أزرار تعرض القيمة المختارة
}

/**
 * يحفظ قيمة كل حقل قبل أول لمسة له، ثم يقارن عند السؤال.
 * حقل داخل عنصر عليه data-unsaved="off" لا يُحسب (فلاتر البحث مثلاً).
 */
export function useFormDirty(ref: RefObject<HTMLElement>): Check {
  const first = useRef(new Map<Element, string>())

  useEffect(() => {
    const box = ref.current
    if (!box) return
    const record = () => {
      for (const el of box.querySelectorAll(FIELDS)) if (!first.current.has(el)) first.current.set(el, valueOf(el))
    }
    const events = ['focusin', 'pointerdown', 'keydown', 'dragenter'] as const
    if (box.contains(document.activeElement)) record()
    events.forEach(e => box.addEventListener(e, record, true))
    return () => events.forEach(e => box.removeEventListener(e, record, true))
  }, [ref])

  return useCallback(() => [...first.current].some(([el, was]) =>
    el.isConnected && !el.closest('[data-unsaved="off"]') && valueOf(el) !== was), [])
}
