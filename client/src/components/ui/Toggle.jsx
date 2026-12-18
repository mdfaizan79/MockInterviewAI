import { cx } from './cx'

export default function Toggle({
  checked = false,
  onChange,
  label,
  description,
  disabled = false,
  size = 'md',
  className = '',
  id,
}) {
  const dimensions = size === 'sm'
    ? { track: 'h-5 w-9', knob: 'h-3.5 w-3.5', shift: checked ? 'translate-x-4' : 'translate-x-1' }
    : { track: 'h-7 w-12', knob: 'h-5 w-5', shift: checked ? 'translate-x-[1.4rem]' : 'translate-x-1' }

  return (
    <label
      htmlFor={id}
      className={cx('flex min-h-11 cursor-pointer items-center justify-between gap-4 py-1', disabled && 'cursor-not-allowed opacity-60', className)}
    >
      {(label || description) && (
        <span className="min-w-0 flex-1 break-words-safe">
          {label && <span className="block text-sm font-semibold text-ink">{label}</span>}
          {description && <span className="mt-0.5 block text-xs text-ink-muted">{description}</span>}
        </span>
      )}
      <span className="relative inline-flex shrink-0">
        <input
          id={id}
          type="checkbox"
          className="peer sr-only"
          checked={checked}
          disabled={disabled}
          onChange={event => onChange?.(event.target.checked)}
        />
        <span
          aria-hidden
          className={cx(
            'flex items-center rounded-full border transition-colors duration-200',
            dimensions.track,
            checked
              ? 'border-violet-400/50 bg-[linear-gradient(135deg,#7c5cff,#22d3ee)] shadow-[0_0_18px_rgba(124,92,255,.5)]'
              : 'border-white/12 bg-white/[0.07]',
            'peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--violet)] peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-canvas',
          )}
        >
          <span className={cx('rounded-full bg-white shadow transition-transform duration-200', dimensions.knob, dimensions.shift)} />
        </span>
      </span>
    </label>
  )
}
