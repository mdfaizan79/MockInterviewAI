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
    <div className="w-full">
      {label && (
        <label htmlFor={fieldId} className="mb-1.5 block text-sm font-semibold text-ink">
          {label}{required && <span className="ml-0.5 text-rose-400">*</span>}
        </label>
      )}
      <div className="relative">
        <select
          id={fieldId}
          required={required}
          aria-invalid={error ? true : undefined}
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
        <span className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-300"><AlertCircle className="h-3.5 w-3.5" /> {error}</span>
      ) : hint ? (
        <span className="mt-1.5 block text-xs text-ink-muted">{hint}</span>
      ) : null}
    </div>
  )
}
