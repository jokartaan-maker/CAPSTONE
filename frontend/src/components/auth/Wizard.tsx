import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Button } from '../ui/Button'
import { Alert } from '../ui/Alert'
import { Icon } from '../ui/icons'
import { useAuthForm } from './useAuthForm'

export interface WizardStep {
  label:    string
  /** أسماء الحقول كما يعيدها الخادم: خطأ في أحدها يفتح خطوته */
  fields:   string[]
  validate: () => Record<string, string>
  content:  (errors: Record<string, string>) => ReactNode
}

/** نموذج على خطوات: تُفحص كل خطوة قبل الانتقال، والإرسال من الخطوة الأخيرة */
export function Wizard({ steps, submitLabel, onSubmit }: {
  steps:       WizardStep[]
  submitLabel: string
  onSubmit:    () => Promise<void>
}) {
  const { formRef, errors, setErrors, formError, submitting, reset, run } = useAuthForm()
  const [current, setCurrent] = useState(0)
  const moved = useRef(false)
  const last  = current === steps.length - 1

  // بعد الانتقال بين الخطوات ابدأ من أول حقل
  useEffect(() => {
    if (!moved.current) return
    moved.current = false
    const el = formRef.current?.querySelector<HTMLElement>('.wz-body input, .wz-body button')
    el?.focus({ preventScroll: true })
    formRef.current?.scrollIntoView({ block: 'nearest' })
  }, [current, formRef])

  const go = (i: number) => { moved.current = true; reset(); setCurrent(i) }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const invalid = steps[current].validate()
    if (Object.keys(invalid).length) { reset(); setErrors(invalid); return }
    if (!last) { go(current + 1); return }

    const failed = Object.keys(await run(onSubmit)).map(k => k.split('.')[0])
    const at = steps.findIndex(s => s.fields.some(f => failed.includes(f)))
    if (at >= 0) setCurrent(at)
  }

  return (
    <form ref={formRef} onSubmit={submit} noValidate>
      <ol className="wz-steps">
        {steps.map((s, i) => (
          <li key={s.label} className={i < current ? 'done' : i === current ? 'now' : ''} aria-current={i === current ? 'step' : undefined}>
            <button type="button" disabled={i >= current || submitting} onClick={() => go(i)}>
              <span className="wz-num">{i < current ? <Icon name="check" size={13} strokeWidth={3} /> : i + 1}</span>
              <span className="wz-label">{s.label}</span>
            </button>
          </li>
        ))}
      </ol>

      {formError && <Alert variant="error">{formError}</Alert>}

      <div className="wz-body" key={current}>{steps[current].content(errors)}</div>

      <div className="wz-actions">
        {current > 0 && <Button type="button" variant="ghost" disabled={submitting} onClick={() => go(current - 1)}>السابق</Button>}
        <Button type="submit" loading={submitting}>
          {last ? submitLabel : <>التالي <Icon name="arrowL" size={16} /></>}
        </Button>
      </div>
    </form>
  )
}
