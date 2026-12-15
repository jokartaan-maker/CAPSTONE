import { useEffect, type RefObject } from 'react'
import { reducedMotion } from '../../lib/motion'

/** أشكال هادئة خلف محتوى لوحة الدور. زخرفية فقط. */
export const RoleBackdrop = () => (
  <div className="rb" aria-hidden="true"><i /><i /><i /><i /></div>
)

/** يكتب موضع الماوس (من ‎-1 إلى 1) على العنصر، وتتحرّك الأشكال بحسبه */
export function usePointerDrift(ref: RefObject<HTMLElement>) {
  useEffect(() => {
    if (reducedMotion() || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    let frame = 0
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        ref.current?.style.setProperty('--px', (e.clientX / window.innerWidth * 2 - 1).toFixed(3))
        ref.current?.style.setProperty('--py', (e.clientY / window.innerHeight * 2 - 1).toFixed(3))
      })
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => { cancelAnimationFrame(frame); window.removeEventListener('pointermove', onMove) }
  }, [ref])
}
