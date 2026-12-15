import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { reducedMotion } from '../../lib/motion'

/** رقم يعدّ من الصفر عند ظهوره، ومن قيمته السابقة عندما يتغيّر */
export function CountUp({ value, duration = 500, decimals = 0 }: { value: number; duration?: number; decimals?: number }) {
  const [shown, setShown] = useState(() => (reducedMotion() ? value : 0))
  const current = useRef(shown)

  useEffect(() => {
    const from = current.current
    const put = (n: number) => { current.current = n; setShown(n) }
    if (from === value) return
    if (reducedMotion()) { put(value); return }

    let frame = 0
    let start = 0
    const tick = (now: number) => {
      start ||= now
      const t = Math.min((now - start) / duration, 1)
      put(t === 1 ? value : from + (value - from) * (1 - (1 - t) ** 3))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    // الورقة المطبوعة تأخذ الرقم النهائي حتى لو طُبعت أثناء العدّ
    const finish = () => { cancelAnimationFrame(frame); flushSync(() => put(value)) }
    window.addEventListener('beforeprint', finish)
    return () => { cancelAnimationFrame(frame); window.removeEventListener('beforeprint', finish) }
  }, [value, duration])

  const k = shown === value ? 10 ** decimals : 1   // الكسور تظهر عند الوصول فقط، حتى لا يهتزّ الرقم
  return <>{Math.round(shown * k) / k}</>
}
