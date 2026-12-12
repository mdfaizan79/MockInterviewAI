import { forwardRef, useId } from 'react'
import { cx } from './cx'

const fieldClass = 'w-full rounded-xl border border-ink/10 bg-panel px-4 py-3 text-ink placeholder:text-ink-muted/70 shadow-[inset_0_1px_0_rgba(255,255,255,.6)] transition focus:border-transparent focus:outline-none focus:ring-2 focus:ring-accent-violet disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/10 dark:bg-canvas-dark dark:text-ink-dark dark:placeholder:text-ink-muted-dark/70 dark:shadow-none'

export const Input = forwardRef(function Input({
  label,
  hint,
  error,
  id,
  className = '',
  ...props
}, ref) {
  const autoId = useId()
  const fieldId = id || autoId
  const hintId = hint ? `${fieldId}-hint` : undefined
  const errorId = error ? `${fieldId}-error` : undefined
  return (
    <label className="block" htmlFor={fieldId}>
      {label && <span className="mb-1.5 block text-sm font-semibold text-ink dark:text-ink-dark">{label}</span>}
      <input
        ref={ref}
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={cx(hintId, errorId) || undefined}
        className={cx(fieldClass, error && 'ring-2 ring-rose-500', className)}
        {...props}
      />
      {hint && !error && <span id={hintId} className="mt-1.5 block text-xs text-ink-muted dark:text-ink-muted-dark">{hint}</span>}
      {error && <span id={errorId} className="mt-1.5 block text-xs font-medium text-rose-600 dark:text-rose-300">{error}</span>}
    </label>
  )
})

export const Textarea = forwardRef(function Textarea({
  label,
  hint,
  error,
  id,
  className = '',
  ...props
}, ref) {
  const autoId = useId()
  const fieldId = id || autoId
  const hintId = hint ? `${fieldId}-hint` : undefined
  const errorId = error ? `${fieldId}-error` : undefined
  return (
    <label className="block" htmlFor={fieldId}>
      {label && <span className="mb-1.5 block text-sm font-semibold text-ink dark:text-ink-dark">{label}</span>}
      <textarea
        ref={ref}
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={cx(hintId, errorId) || undefined}
        className={cx(fieldClass, 'min-h-[7rem] resize-y', error && 'ring-2 ring-rose-500', className)}
        {...props}
      />
      {hint && !error && <span id={hintId} className="mt-1.5 block text-xs text-ink-muted dark:text-ink-muted-dark">{hint}</span>}
      {error && <span id={errorId} className="mt-1.5 block text-xs font-medium text-rose-600 dark:text-rose-300">{error}</span>}
    </label>
  )
})
