import {
  type InputHTMLAttributes,
  type ReactNode,
  useState,
} from 'react'
import { Dropdown } from './Dropdown'

// ── helpers ──────────────────────────────────────────────────

export function FieldError({ children }: { children?: ReactNode }) {
  if (!children) return null
  return <span className="field-error">{children}</span>
}

function FieldLabel({
  id,
  label,
  required,
}: {
  id?: string
  label: ReactNode
  required?: boolean
}) {
  return (
    <label htmlFor={id} className="field-label">
      {required && <span className="req">* </span>}
      {label}
    </label>
  )
}

// ── Input (with optional left-side icon) ─────────────────────

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
  hint?: string
  /** أيقونة PNG تظهر على اليمين داخل الحقل */
  icon?: string
}

export function Input({
  label,
  error,
  hint,
  icon,
  id,
  required,
  className = '',
  ...rest
}: InputProps) {
  return (
    <div className={`field ${className}`.trim()}>
      <FieldLabel id={id} label={label} required={required} />
      <div className="input-wrap">
        {icon && <img src={icon} alt="" className="input-icon" aria-hidden />}
        <input
          id={id}
          className={`control${!icon ? ' no-icon' : ''}${error ? ' has-error' : ''}`}
          aria-invalid={!!error}
          required={required}
          {...rest}
        />
      </div>
      {hint && !error && <span className="field-hint">{hint}</span>}
      <FieldError>{error}</FieldError>
    </div>
  )
}

// ── PasswordInput ─────────────────────────────────────────────

interface PasswordProps extends Omit<InputProps, 'type'> {}

export function PasswordInput({
  label,
  error,
  hint,
  icon,
  id,
  required,
  className = '',
  ...rest
}: PasswordProps) {
  const [show, setShow] = useState(false)
  return (
    <div className={`field ${className}`.trim()}>
      <FieldLabel id={id} label={label} required={required} />
      <div className="input-wrap">
        {icon && <img src={icon} alt="" className="input-icon" aria-hidden />}
        <input
          id={id}
          type={show ? 'text' : 'password'}
          className={`control${!icon ? ' no-icon' : ''}${error ? ' has-error' : ''}`}
          aria-invalid={!!error}
          required={required}
          {...rest}
        />
        <button
          type="button"
          className="input-eye"
          onClick={() => setShow(s => !s)}
          tabIndex={-1}
          aria-label={show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
        >
          {show ? 'إخفاء' : 'إظهار'}
        </button>
      </div>
      {hint && !error && <span className="field-hint">{hint}</span>}
      <FieldError>{error}</FieldError>
    </div>
  )
}

// ── Select ────────────────────────────────────────────────────

interface SelectOption {
  value: string | number
  label: string
}

interface SelectProps {
  id: string
  label: string
  value: string | number
  onChange: (value: string) => void
  options: SelectOption[]
  placeholder?: string
  required?: boolean
  error?: string
}

/** حقل اختيار داخل النماذج: عنوان + Dropdown + خطأ */
export function Select({ id, label, value, onChange, options, placeholder, required, error }: SelectProps) {
  return (
    <div className="field">
      <FieldLabel id={id} label={label} required={required} />
      <Dropdown id={id} value={String(value)} options={options} onChange={onChange} placeholder={placeholder} error={!!error} />
      <FieldError>{error}</FieldError>
    </div>
  )
}

// ── CustomSelect — dropdown مخصص بدل <select> الافتراضي ──────
interface CustomSelectProps {
  id?: string
  label: string
  /** اسم الحقل لقارئ الشاشة عندما لا يظهر label */
  ariaLabel?: string
  required?: boolean
  placeholder?: string
  value: string
  onChange: (value: string) => void
  options: SelectOption[]
  error?: string
  className?: string
}

export function CustomSelect({
  id, label, ariaLabel, required, placeholder, value, onChange, options, error, className = '',
}: CustomSelectProps) {
  return (
    <div className={`field ${className}`.trim()}>
      {label && <FieldLabel id={id} label={label} required={required} />}
      <Dropdown id={id} label={label || ariaLabel} value={value} options={options} onChange={onChange}
        placeholder={placeholder} error={!!error} />
      {error && <span className="field-error">{error}</span>}
    </div>
  )
}

// ── Checkbox ──────────────────────────────────────────────────

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode
  error?: string
}

export function Checkbox({ label, error, id, className = '', ...rest }: CheckboxProps) {
  return (
    <div className={`checkbox-wrap ${className}`.trim()}>
      <label className="checkbox-label" htmlFor={id}>
        <input id={id} type="checkbox" {...rest} />
        <span>{label}</span>
      </label>
      <FieldError>{error}</FieldError>
    </div>
  )
}
