import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate } from 'react-router-dom'
import type { AuthRole } from '../../api/client'
import { useDialog } from '../../hooks/useDialog'
import { Icon } from '../ui/icons'
import { onStartTour } from './events'
import { placeCard, spotlight, type Box } from './place'
import { tourSteps, type TourStep } from './steps'
import './Tour.css'

const WAIT_MS = 15000

const visible = (el: Element | null): el is HTMLElement => {
  if (!el) return false
  const r = el.getBoundingClientRect()
  // القائمة على الجوال موجودة لكنها خارج الشاشة
  return r.width > 0 && r.height > 0 && r.right > 0 && r.left < window.innerWidth
}
const find = (s: TourStep) => s.target.map(q => document.querySelector(q)).find(visible)

/** يرفع الهدف إلى أعلى منطقة التمرير. لا نستعمل scrollIntoView لأنه يزيح هيكل البوابة المقصوص أيضاً. */
function scrollToTop(el: HTMLElement) {
  for (let p = el.parentElement; p; p = p.parentElement) {
    if (!/auto|scroll/.test(getComputedStyle(p).overflowY) || p.scrollHeight <= p.clientHeight) continue
    p.scrollTop += el.getBoundingClientRect().top - p.getBoundingClientRect().top - 16
    return
  }
}

const seenKey = (role: AuthRole, userId: number) => `capstone_tour_${role}_${userId}`
function wasSeen(key: string) { try { return localStorage.getItem(key) !== null } catch { return true } }
function markSeen(key: string) { try { localStorage.setItem(key, '1') } catch { /* التخزين مغلق */ } }

/**
 * جولة أول دخول لكل حساب، في لوحة التحكم، بعد أن تصل بياناتها.
 * تعود عند الطلب من قائمة الحساب أو من البحث السريع.
 */
export function Tour({ role, userId }: { role: AuthRole; userId?: number }) {
  const [steps, setSteps]   = useState<TourStep[] | null>(null)
  const [wanted, setWanted] = useState(false)
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const home = `/${role}/dashboard`
  const key  = userId === undefined ? null : seenKey(role, userId)

  useEffect(() => onStartTour(() => { setWanted(true); navigate(home) }), [navigate, home])

  // ننتظر ظهور اللوحة، ولا نفتح فوق نافذة أخرى
  useEffect(() => {
    if (steps || pathname !== home || !key || (!wanted && wasSeen(key))) return
    const until = Date.now() + WAIT_MS
    const t = setInterval(() => {
      if (Date.now() > until) { clearInterval(t); setWanted(false); return }
      if (!document.querySelector('.dx-queue') || document.querySelector('[aria-modal="true"]')) return
      clearInterval(t)
      setWanted(false)
      setSteps(tourSteps(role).filter(find))
    }, 300)
    return () => clearInterval(t)
  }, [steps, pathname, home, key, wanted, role])

  const close = useCallback(() => { if (key) markSeen(key); setSteps(null) }, [key])

  return steps?.length ? <TourCard steps={steps} onClose={close} /> : null
}

function TourCard({ steps, onClose }: { steps: TourStep[]; onClose: () => void }) {
  const [i, setI] = useState(0)
  const [at, setAt] = useState<{ hole: Box; card: { top: number; left: number } } | null>(null)
  const box  = useRef<HTMLDivElement>(null)
  const next = useRef<HTMLButtonElement>(null)
  const id   = useId()
  const step = steps[i]
  const last = i === steps.length - 1
  useDialog(box, onClose)

  useLayoutEffect(() => {
    const place = () => {
      const el = find(step)
      if (!el || !box.current) return
      const { innerWidth: vw, innerHeight: vh } = window
      const hole = spotlight(el.getBoundingClientRect(), vw, vh)
      setAt({ hole, card: placeCard(hole, { width: box.current.offsetWidth, height: box.current.offsetHeight }, vw, vh) })
    }
    const el = find(step)
    if (el?.closest('.dx')) scrollToTop(el)      // يتسع المكان تحته للبطاقة. القائمة والشريط العلوي ثابتان
    place()
    // بيانات اللوحة قد تصل متأخرة وتغيّر الأماكن
    const ro = new ResizeObserver(place)
    if (el) ro.observe(el)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => { ro.disconnect(); window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true) }
  }, [step])

  useEffect(() => { next.current?.focus({ preventScroll: true }) }, [i])

  const go = (d: 1 | -1) => { if (d > 0 && last) onClose(); else setI(n => Math.max(0, n + d)) }
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') go(1)
    if (e.key === 'ArrowRight') go(-1)
  }

  return createPortal(
    <div className="tour" dir="rtl" onKeyDown={onKey}>
      {at && <div className="tour-hole" style={at.hole} />}
      <div className="tour-card" ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={`${id}-t`} aria-describedby={`${id}-d`}
        style={at ? at.card : { opacity: 0 }}>
        <div aria-live="polite">
          <h2 id={`${id}-t`}>{step.title}</h2>
          <p id={`${id}-d`}>{step.text}</p>
        </div>
        <div className="tour-foot">
          <span className="tour-count">{i + 1} من {steps.length}</span>
          {!last && <button type="button" className="tour-skip" onClick={onClose}>تخطّي</button>}
          {i > 0 && <button type="button" className="tour-btn" onClick={() => go(-1)}>السابق</button>}
          <button ref={next} type="button" className="tour-btn tour-btn--main" onClick={() => go(1)}>
            {last ? 'إنهاء الجولة' : <>التالي<Icon name="chevronL" size={14} /></>}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
