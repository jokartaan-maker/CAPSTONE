import { useLayoutEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'

/** خلفية الصفحة الحالية في القائمة الجانبية: تنزلق من رابط إلى آخر. يوضع آخر ابن داخل <nav>. */
export function NavMarker() {
  const ref = useRef<HTMLSpanElement>(null)
  const { pathname } = useLocation()

  useLayoutEffect(() => {
    const el  = ref.current!
    const nav = el.parentElement!
    const place = () => {
      const link = nav.querySelector<HTMLElement>('a.active')
      el.style.opacity = link ? '1' : '0'
      if (!link) return
      el.style.transform = `translateY(${link.offsetTop}px)`
      el.style.height = `${link.offsetHeight}px`
    }
    place()
    void el.offsetHeight            // يثبّت المكان الأول قبل تفعيل الحركة، فلا ينزلق من أعلى القائمة
    el.classList.add('ready')
    const ro = new ResizeObserver(place)
    for (const section of nav.children) if (section !== el) ro.observe(section)
    return () => ro.disconnect()
  }, [pathname])

  return <span ref={ref} className="nav-marker" aria-hidden="true" />
}
