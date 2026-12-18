import { cx } from './cx'

export default function Chip({
  children,
  selected = false,
  tone = 'neutral',
  onClick,
  onRemove,
  removeLabel = 'Remove',
  className = '',
  icon: Icon,
}) {
  const Tag = onClick ? 'button' : 'span'
  const tones = {
    neutral: 'border-white/10 bg-white/[0.05] text-ink-muted',
    accent: 'border-violet-400/25 bg-violet-400/10 text-violet-200',
    lime: 'border-lime-400/25 bg-lime-400/10 text-lime-300',
    cyan: 'border-cyan-400/25 bg-cyan-400/10 text-cyan-200',
    amber: 'border-amber-400/25 bg-amber-400/10 text-amber-300',
    rose: 'border-rose-400/25 bg-rose-400/10 text-rose-300',
    easy: 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300',
    medium: 'border-amber-400/25 bg-amber-400/10 text-amber-300',
    hard: 'border-rose-400/25 bg-rose-400/10 text-rose-300',
    gold: 'border-gold-400/30 bg-gold-400/10 text-gold-200',
  }
  return (
    <span className={cx('inline-flex max-w-full min-w-0 items-stretch', className)}>
      <Tag
        type={onClick ? 'button' : undefined}
        onClick={onClick}
        aria-pressed={onClick ? selected : undefined}
        className={cx(
          'inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold transition sm:text-xs',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
          tones[tone] || tones.neutral,
          selected && 'border-violet-400/60 bg-violet-400/15 text-violet-100 ring-1 ring-violet-400/40',
          onClick && 'cursor-pointer hover:border-violet-400/40 hover:text-ink',
          onRemove && 'rounded-r-none border-r-0 pr-3',
        )}
      >
        {Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden />}
        <span className="min-w-0 break-words">{children}</span>
      </Tag>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className={cx(
            'inline-flex min-h-11 min-w-11 items-center justify-center rounded-r-full border border-l-0 px-2.5 transition hover:text-rose-300',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
            tones[tone] || tones.neutral,
          )}
          aria-label={removeLabel}
        >
          <svg viewBox="0 0 12 12" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
            <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" strokeLinecap="round" />
          </svg>
        </button>
      )}
    </span>
  )
}
