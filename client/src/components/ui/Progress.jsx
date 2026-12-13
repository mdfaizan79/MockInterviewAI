import { motion, useReducedMotion } from 'framer-motion'
import { cx } from './cx'
import { scoreColor } from '../../lib/formatters'

export function ProgressRing({
  value = 0,
  size = 120,
  strokeWidth = 10,
  label,
  sublabel,
  color,
  trackClassName = '',
  className = '',
}) {
  const reduce = useReducedMotion()
  const pct = Math.max(0, Math.min(100, Number(value) || 0))
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const dash = (pct / 100) * circumference
  const stroke = color || scoreColor(pct)

  return (
    <div className={cx('relative inline-flex items-center justify-center', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={strokeWidth} className={cx('stroke-white/[0.07]', trackClassName)} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference}`}
          initial={reduce ? false : { strokeDasharray: `0 ${circumference}` }}
          animate={{ strokeDasharray: `${dash} ${circumference}` }}
          transition={{ duration: reduce ? 0 : 1.1, ease: [0.16, 1, 0.3, 1] }}
          style={{ filter: `drop-shadow(0 0 6px ${stroke}55)` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {label ?? <span className="font-display text-2xl font-bold text-ink" style={{ fontSize: Math.max(14, size / 5) }}>{Math.round(pct)}%</span>}
        {sublabel && <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">{sublabel}</span>}
      </div>
    </div>
  )
}

export function ProgressBar({
  value = 0,
  max = 100,
  tone = 'violet',
  label,
  showValue = false,
  size = 'md',
  className = '',
}) {
  const reduce = useReducedMotion()
  const pct = max ? Math.max(0, Math.min(100, (Number(value) / Number(max)) * 100)) : 0
  const tones = {
    violet: 'bg-[linear-gradient(90deg,#7c5cff,#a78bfa)]',
    cyan: 'bg-[linear-gradient(90deg,#22d3ee,#67e8f9)]',
    lime: 'bg-[linear-gradient(90deg,#a3e635,#d9f99d)]',
    amber: 'bg-[linear-gradient(90deg,#fbbf24,#fde68a)]',
    rose: 'bg-[linear-gradient(90deg,#fb7185,#fda4af)]',
  }
  return (
    <div className={className}>
      {(label || showValue) && (
        <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
          {label && <span className="font-medium text-ink-muted">{label}</span>}
          {showValue && <span className="font-mono font-semibold text-ink">{Math.round(pct)}%</span>}
        </div>
      )}
      <div
        className={cx('overflow-hidden rounded-full bg-white/[0.07]', size === 'sm' ? 'h-1.5' : size === 'lg' ? 'h-3' : 'h-2')}
        role="progressbar"
        aria-valuenow={Math.round(pct)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label || 'Progress'}
      >
        <motion.div
          className={cx('h-full rounded-full', tones[tone] || tones.violet)}
          initial={reduce ? false : { width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: reduce ? 0 : 0.9, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>
    </div>
  )
}

export function Meter({ label, value, max = 100, tone = 'violet', hint }) {
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
        <span className="font-medium capitalize text-ink">{label}</span>
        <span className="font-mono text-ink-muted">{Math.round((Number(value) / (max || 1)) * 100)}%</span>
      </div>
      <ProgressBar value={value} max={max} tone={tone} size="sm" />
      {hint && <p className="mt-1 text-[11px] leading-snug text-ink-muted">{hint}</p>}
    </div>
  )
}
