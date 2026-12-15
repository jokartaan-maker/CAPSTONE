import { useCallback, useEffect, useRef, useState, type DependencyList } from 'react'
import { ApiError } from '../api/client'

/**
 * يجلب بيانات الصفحة عند تغيّر deps، ويتجاهل رداً قديماً وصل بعد طلب أحدث
 * (مهم مع البحث الفوري والفلاتر). البيانات السابقة تبقى ظاهرة أثناء إعادة الجلب.
 */
export function useLoad<T>(fn: () => Promise<T>, deps: DependencyList) {
  const [data,    setData]    = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState('')
  const seq = useRef(0)
  const fnRef = useRef(fn)
  fnRef.current = fn

  const reload = useCallback(async () => {
    const mine = ++seq.current
    setLoading(true); setError('')
    try {
      const res = await fnRef.current()
      if (mine === seq.current) setData(res)
    } catch (e) {
      if (mine === seq.current) setError(e instanceof ApiError ? e.message : 'تعذّر الاتصال بالخادم')
    } finally {
      if (mine === seq.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    void reload()
    return () => { seq.current++ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  // صفحة فشل تحميلها بسبب الانقطاع تعيد المحاولة وحدها عند عودة الإنترنت
  useEffect(() => {
    if (!error) return
    const retry = () => { void reload() }
    window.addEventListener('online', retry)
    return () => window.removeEventListener('online', retry)
  }, [error, reload])

  return { data, setData, loading, error, reload }
}

/** القيمة بعد توقف الكتابة */
export function useDebounced<T>(value: T, ms = 350): T {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}
