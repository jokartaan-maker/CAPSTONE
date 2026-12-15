import { useEffect, useState } from 'react'
import { Icon } from './icons'
import './OfflineBar.css'

const BACK_MS = 5000

/** شريط أسفل الشاشة عند انقطاع الإنترنت، ثم تأكيد قصير عند عودته */
export function OfflineBar() {
  const [state, setState] = useState<'ok' | 'off' | 'back'>(() => (navigator.onLine ? 'ok' : 'off'))

  useEffect(() => {
    const off = () => setState('off')
    const on  = () => setState(s => (s === 'off' ? 'back' : s))
    window.addEventListener('offline', off)
    window.addEventListener('online', on)
    return () => { window.removeEventListener('offline', off); window.removeEventListener('online', on) }
  }, [])

  useEffect(() => {
    if (state !== 'back') return
    const t = setTimeout(() => setState('ok'), BACK_MS)
    return () => clearTimeout(t)
  }, [state])

  return (
    <div className="net-wrap" dir="rtl" role="status">
      {state !== 'ok' && (
        <div key={state} className={`net-bar net-bar--${state}`}>
          <Icon name={state === 'off' ? 'alert' : 'checkCircle'} size={17} />
          {state === 'off'
            ? <span><strong>لا يوجد اتصال بالإنترنت.</strong> لن يُحفظ أي تعديل حتى يعود.</span>
            : <><strong>عاد الاتصال</strong>
                <button type="button" onClick={() => window.location.reload()}>تحديث الصفحة</button></>}
        </div>
      )}
    </div>
  )
}
