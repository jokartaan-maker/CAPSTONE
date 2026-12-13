import { useEffect, useRef, useState } from 'react'
import { ApiError, toFieldErrors } from '../../api/client'

/** حالة نموذج واحدة لصفحات الحساب: أخطاء الحقول تحت حقولها، وغيرها رسالة أعلى النموذج */
export function useAuthForm() {
  const formRef = useRef<HTMLFormElement>(null)
  const [errors,     setErrors]     = useState<Record<string, string>>({})
  const [formError,  setFormError]  = useState('')
  const [submitting, setSubmitting] = useState(false)

  // المؤشر ينتقل إلى أول حقل فيه خطأ
  useEffect(() => {
    if (!Object.keys(errors).length) return
    formRef.current?.querySelector<HTMLElement>('input.has-error, button.has-error, .has-error input, input[aria-invalid="true"]')?.focus()
  }, [errors])

  const reset = () => { setErrors({}); setFormError('') }

  /** ينفّذ الطلب، ويعيد أخطاء الحقول إن وُجدت */
  const run = async (fn: () => Promise<void>): Promise<Record<string, string>> => {
    reset()
    setSubmitting(true)
    try {
      await fn()
      return {}
    } catch (err) {
      if (!(err instanceof ApiError)) { setFormError('تعذّر الاتصال بالخادم، حاول مرة أخرى'); return {} }
      const fe = toFieldErrors(err.errors)
      setErrors(fe)
      if (!Object.keys(fe).length) setFormError(err.message)
      return fe
    } finally {
      setSubmitting(false)
    }
  }

  return { formRef, errors, setErrors, formError, submitting, reset, run }
}
