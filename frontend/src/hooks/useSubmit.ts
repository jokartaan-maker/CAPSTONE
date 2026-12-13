import { useCallback, useState } from 'react'
import { ApiError, toFieldErrors } from '../api/client'

/**
 * إرسال نموذج: حالة الحفظ + أخطاء الحقول + خطأ عام.
 * submit ترجع نتيجة الطلب، أو null إذا فشل (والخطأ صار معروضاً).
 */
export function useSubmit() {
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error,  setError]  = useState('')

  const submit = useCallback(async <T,>(fn: () => Promise<T>): Promise<T | null> => {
    setSaving(true); setErrors({}); setError('')
    try {
      return await fn()
    } catch (e) {
      const fields = e instanceof ApiError ? toFieldErrors(e.errors) : {}
      setErrors(fields)
      if (!Object.keys(fields).length) setError(e instanceof ApiError ? e.message : 'تعذّر الاتصال بالخادم')
      return null
    } finally { setSaving(false) }
  }, [])

  /** يخفي أخطاء الحقول التي بدأ المستخدم بتعديلها */
  const clearErrors = useCallback((keys: string[]) => {
    setErrors(e => Object.fromEntries(Object.entries(e).filter(([k]) => !keys.includes(k.split('.')[0]))))
  }, [])

  return { saving, errors, setErrors, clearErrors, error, submit }
}
