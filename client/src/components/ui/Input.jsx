import { forwardRef, useId } from 'react'
import { AlertCircle } from 'lucide-react'
import { cx } from './cx'

const Field = ({ label, hint, error, fieldId, children, required }) => (
  <>
    {label && (
      <label htmlFor={fieldId} className="mb-1.5 flex flex-wrap items-center gap-1 break-words-safe text-sm font-semibold text-ink">
        {label}
        {required && <span className="text-rose-400" aria-hidden>*</span>}
      </label>
    )}
    {children}
    {error ? (
      <span id={`${fieldId}-error`} role="alert" className="mt-1.5 flex items-start gap-1.5 break-words-safe text-xs font-medium text-rose-300">
        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> <span className="min-w-0">{error}</span>
      </span>
    ) : hint ? (
      <span id={`${fieldId}-hint`} className="mt-1.5 block break-words-safe text-xs text-ink-muted">{hint}</span>
    ) : null}
  </>
)

export const Input = forwardRef(function Input({
  label,
  hint,
  error,
  id,
  className = '',
  leftIcon: LeftIcon,
  rightSlot,
  required,
  ...props
}, ref) {
  const autoId = useId()
  const fieldId = id || autoId
  return (
    <div className="w-full min-w-0">
      <Field label={label} hint={hint} error={error} fieldId={fieldId} required={required}>
        <div className="relative">
          {LeftIcon && (
            <LeftIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden />
          )}
          <input
            ref={ref}
            id={fieldId}
            required={required}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined}
            className={cx('input', LeftIcon && 'pl-10', rightSlot && 'pr-24', error && 'ring-2 ring-rose-500/70', className)}
            {...props}
          />
          {rightSlot && <div className="absolute right-2 top-1/2 -translate-y-1/2">{rightSlot}</div>}
        </div>
      </Field>
    </div>
  )
})

export const Textarea = forwardRef(function Textarea({
  label,
  hint,
  error,
  id,
  className = '',
  required,
  ...props
}, ref) {
  const autoId = useId()
  const fieldId = id || autoId
  return (
    <div className="w-full min-w-0">
      <Field label={label} hint={hint} error={error} fieldId={fieldId} required={required}>
        <textarea
          ref={ref}
          id={fieldId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined}
          className={cx('input min-h-[7rem] resize-y leading-relaxed', error && 'ring-2 ring-rose-500/70', className)}
          {...props}
        />
      </Field>
    </div>
  )
})

export function Fieldset({ legend, hint, children, className = '' }) {
  return (
    <fieldset className={cx('min-w-0', className)}>
      {legend && <legend className="mb-3 text-sm font-semibold text-ink">{legend}</legend>}
      {hint && <p className="-mt-2 mb-3 text-xs text-ink-muted">{hint}</p>}
      {children}
    </fieldset>
  )
}

export default Input
