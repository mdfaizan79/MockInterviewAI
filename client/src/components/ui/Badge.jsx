import { cx } from './cx'

const tones = {
  neutral: 'border-white/10 bg-white/[0.05] text-ink-muted',
  violet: 'border-violet-400/25 bg-violet-400/10 text-violet-200',
  cyan: 'border-cyan-400/25 bg-cyan-400/10 text-cyan-200',
  lime: 'border-lime-400/25 bg-lime-400/10 text-lime-300',
  amber: 'border-amber-400/25 bg-amber-400/10 text-amber-300',
  rose: 'border-rose-400/25 bg-rose-400/10 text-rose-300',
  magenta: 'border-pink-400/25 bg-pink-400/10 text-pink-300',
  easy: 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300',
  medium: 'border-amber-400/25 bg-amber-400/10 text-amber-300',
  hard: 'border-rose-400/25 bg-rose-400/10 text-rose-300',
}

export default function Badge({
  children,
  tone = 'neutral',
  dot = false,
  icon: Icon,
  className = '',
  ...props
}) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em]',
        tones[tone] || tones.neutral,
        className,
      )}
      {...props}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />}
      {Icon && <Icon className="h-3 w-3" aria-hidden />}
      {children}
    </span>
  )
}

export function LiveDot({ tone = 'lime', label }) {
  return (
    <span className="inline-flex items-center gap-2 text-[11px] font-semibold text-ink-muted">
      <span className="relative flex h-2 w-2">
        <span className={cx('absolute inline-flex h-full w-full animate-ping rounded-full opacity-60', tone === 'lime' ? 'bg-lime-400' : 'bg-violet-400')} />
        <span className={cx('relative inline-flex h-2 w-2 rounded-full', tone === 'lime' ? 'bg-lime-400' : 'bg-violet-400')} />
      </span>
      {label}
    </span>
  )
}
