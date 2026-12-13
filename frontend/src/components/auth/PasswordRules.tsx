import { Icon } from '../ui/icons'

/** شروط كلمة المرور كما يفرضها الخادم (كل الأدوار) */
const RULES = [
  { label: '8 أحرف على الأقل', test: (p: string) => p.length >= 8 },
  { label: 'حرف كبير A-Z',     test: (p: string) => /[A-Z]/.test(p) },
  { label: 'حرف صغير a-z',     test: (p: string) => /[a-z]/.test(p) },
  { label: 'رقم',              test: (p: string) => /\d/.test(p) },
  { label: 'رمز مثل @ # !',    test: (p: string) => /[^A-Za-z\d]/.test(p) },
]

export function passwordErrors(password: string, confirm: string) {
  const e: Record<string, string> = {}
  if (!password) e.password = 'كلمة المرور مطلوبة'
  else if (!RULES.every(r => r.test(password))) e.password = 'كلمة المرور لا تحقق كل الشروط'
  if (!confirm) e.password_confirmation = 'تأكيد كلمة المرور مطلوب'
  else if (password !== confirm) e.password_confirmation = 'كلمتا المرور غير متطابقتين'
  return e
}

export function PasswordRules({ password }: { password: string }) {
  return (
    <ul className="pw-rules" aria-label="شروط كلمة المرور">
      {RULES.map(r => {
        const ok = r.test(password)
        return (
          <li key={r.label} className={ok ? 'ok' : ''}>
            <span className="pw-tick">{ok && <Icon name="check" size={9} strokeWidth={4} />}</span>
            {r.label}
            {ok && <span className="sr-only"> (محقَّق)</span>}
          </li>
        )
      })}
    </ul>
  )
}
