import { motion, useReducedMotion } from 'framer-motion'
import { cx } from './cx'

/**
 * SegmentedControl — compact single-choice. Uses radio semantics.
 * options: [{ id, label, icon?, description? }]
 */
export default function SegmentedControl({
  options = [],
  value,
  onChange,
  label = 'Options',
  size = 'md',
  className = '',
}) {
  const reduce = useReducedMotion()
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cx(
        'inline-flex w-full items-center gap-1 rounded-2xl border border-[var(--glass-border)] bg-white/[0.03] p-1',
        className,
      )}
    >
      {options.map(option => {
        const selected = option.id === value
        const Icon = option.icon
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange?.(option.id)}
            className={cx(
              'relative flex flex-1 items-center justify-center gap-2 rounded-xl font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
              size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2.5 text-sm',
              selected ? 'text-white' : 'text-ink-muted hover:text-ink',
            )}
          >
            {selected && (
              <motion.span
                layoutId={`seg-${label}`}
                transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 34 }}
                className="absolute inset-0 rounded-xl border border-violet-400/35 bg-[linear-gradient(135deg,rgba(124,92,255,.32),rgba(34,211,238,.14))] shadow-[0_8px_20px_-12px_rgba(124,92,255,.7)]"
                aria-hidden
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-2 whitespace-nowrap">
              {Icon && <Icon className="h-4 w-4" aria-hidden />}
              {option.label}
            </span>
          </button>
        )
      })}
    </div>
  )
}
