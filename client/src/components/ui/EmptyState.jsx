import { motion, useReducedMotion } from 'framer-motion'
import { cx } from './cx'

export default function EmptyState({
  icon: Icon,
  title = 'Nothing here yet',
  description,
  action,
  className = '',
  tone = 'violet',
}) {
  const reduce = useReducedMotion()
  const tones = {
    violet: 'from-violet-500/20 to-cyan-500/10 text-violet-300',
    lime: 'from-lime-500/20 to-emerald-500/10 text-lime-300',
    amber: 'from-amber-500/20 to-orange-500/10 text-amber-300',
    rose: 'from-rose-500/20 to-pink-500/10 text-rose-300',
  }
  return (
    <div className={cx('flex flex-col items-center justify-center rounded-3xl border border-dashed border-[var(--glass-border)] px-6 py-14 text-center', className)}>
      {Icon && (
        <motion.span
          animate={reduce ? undefined : { y: [0, -6, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
          className={cx('mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-[var(--glass-border)] bg-gradient-to-br', tones[tone] || tones.violet)}
        >
          <Icon className="h-7 w-7" aria-hidden />
        </motion.span>
      )}
      <h3 className="font-display text-lg font-semibold text-ink">{title}</h3>
      {description && <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink-muted">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
