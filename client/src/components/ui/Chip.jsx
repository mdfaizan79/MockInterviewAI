import { X } from 'lucide-react'
import { cx } from './cx'

const tones = {
  neutral: 'bg-ink/5 text-ink border-ink/10 dark:bg-white/5 dark:text-ink-dark dark:border-white/10',
  accent: 'bg-primary-50 text-primary-800 border-primary-200 dark:bg-accent-violet/15 dark:text-primary-100 dark:border-accent-violet/30',
  gold: 'bg-gold-50 text-ink border-gold-300 dark:bg-gold-400/15 dark:text-gold-200 dark:border-gold-400/30',
  easy: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-200 dark:border-emerald-400/30',
  medium: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/10 dark:text-amber-200 dark:border-amber-400/30',
  hard: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-500/10 dark:text-rose-200 dark:border-rose-400/30',
}

export default function Chip({
  children,
  selected = false,
  tone = 'neutral',
  onClick,
  onRemove,
  removeLabel = 'Remove',
  className = '',
}) {
  const Tag = onClick ? 'button' : 'span'
  return (
    <span className={cx('inline-flex items-center', className)}>
      <Tag
        type={onClick ? 'button' : undefined}
        onClick={onClick}
        aria-pressed={onClick ? selected : undefined}
        className={cx(
          'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-violet',
          tones[tone] || tones.neutral,
          selected && 'ring-2 ring-accent-violet',
          onClick && 'cursor-pointer',
          onRemove && 'rounded-r-none border-r-0 pr-2',
        )}
      >
        {children}
      </Tag>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className={cx(
            'inline-flex items-center rounded-r-full border border-l-0 py-1 pl-1 pr-2',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-violet',
            tones[tone] || tones.neutral,
          )}
          aria-label={removeLabel}
        >
          <X className="h-3 w-3" />
        </button>
      )}
    </span>
  )
}
