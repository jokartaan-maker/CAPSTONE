import { useEffect, useRef, useState, type RefObject } from 'react'

/** النوافذ المفتوحة، الأحدث آخراً: لوحة المفاتيح للنافذة العليا فقط */
const stack: symbol[] = []
const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'

/**
 * سلوك موحّد لكل نافذة: Escape يغلق، Tab يبقى داخلها، الصفحة خلفها لا تتحرك،
 * والتركيز يعود إلى الزر الذي فتحها.
 */
export function useDialog(ref: RefObject<HTMLElement>, onClose: () => void) {
  const close = useRef(onClose)
  close.current = onClose
  // وقت أول رندر: بعده يكون autoFocus قد نقل التركيز إلى داخل النافذة
  const [previous] = useState(() => document.activeElement as HTMLElement | null)

  useEffect(() => {
    const me = Symbol()
    const box = ref.current
    stack.push(me)
    // لا ننقل التركيز إذا وضعه autoFocus على حقل داخل النافذة
    if (!ref.current?.contains(document.activeElement)) ref.current?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== me) return
      if (e.key === 'Escape') { close.current(); return }
      if (e.key !== 'Tab' || !ref.current) return
      const items = [...ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(x => x.offsetParent)
      if (!items.length) { e.preventDefault(); return }
      const first = items[0], last = items[items.length - 1], at = document.activeElement
      const outside = !ref.current.contains(at) || at === ref.current
      if (e.shiftKey ? at === first || outside : at === last || (outside && at !== ref.current)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus()
      }
    }
    document.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      stack.splice(stack.indexOf(me), 1)
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      if (!box?.isConnected) previous?.focus?.()
    }
  }, [ref, previous])
}
