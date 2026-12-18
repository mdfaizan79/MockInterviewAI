import { useId } from 'react'
import { ChevronDown, AlertCircle } from 'lucide-react'
import { cx } from './cx'

export default function Select({
  label,
  hint,
  error,
  id,
  options = [],
  className = '',
  placeholder,
  required,
  ...props
}) {
  const autoId = useId()
  const fieldId = id || autoId
  return (
    <div className="w-full min-w-0">
      {label && (
        <label htmlFor={fieldId} className="mb-1.5 block break-words-safe text-sm font-semibold text-ink">
          {label}{required && <span className="ml-0.5 text-rose-400">*</span>}
        </label>
      )}
      <div className="relative">
        <select
          id={fieldId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined}
          className={cx(
            'input appearance-none pr-10',
            !props.value && 'text-ink-muted',
            error && 'ring-2 ring-rose-500/70',
            className,
          )}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map(option => (
            <option key={option.value ?? option} value={option.value ?? option} className="bg-[#0e1524] text-white">
              {option.label ?? option}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden />
      </div>
      {error ? (
        <span id={`${fieldId}-error`} role="alert" className="mt-1.5 flex items-start gap-1.5 break-words-safe text-xs text-rose-300"><AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> <span className="min-w-0">{error}</span></span>
      ) : hint ? (
        <span id={`${fieldId}-hint`} className="mt-1.5 block break-words-safe text-xs text-ink-muted">{hint}</span>
      ) : null}
    </div>
  )
}
