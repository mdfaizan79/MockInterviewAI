import { forwardRef } from 'react'
import { cx } from './cx'

/**
 * GlassCard — the primary surface of the studio.
 * variant: glass | solid | outline | gradient
 */
const Card = forwardRef(function Card({
  as: Tag = 'div',
  children,
  className = '',
  padding = true,
  variant = 'glass',
  hover = false,
  glow = false,
  ...props
}, ref) {
  return (
    <Tag
      ref={ref}
      className={cx(
        'relative rounded-3xl border text-ink',
        padding && 'p-5 sm:p-6',
        variant === 'glass' && 'card',
        variant === 'solid' && 'border-[var(--glass-border)] bg-panel shadow-[var(--shadow-md)]',
        variant === 'outline' && 'border-[var(--glass-border)] bg-transparent',
        variant === 'gradient' && 'gradient-border border-transparent bg-[rgba(13,20,36,.5)]',
        hover && 'card-hover',
        glow && 'shadow-[var(--glass-inner),0_24px_80px_-38px_rgba(124,92,255,.65)]',
        className,
      )}
      {...props}
    >
      {children}
    </Tag>
  )
})

export default Card

export function CardHeader({ icon: Icon, title, subtitle, action, className = '' }) {
  return (
    <div className={cx('mb-5 flex items-start justify-between gap-4', className)}>
      <div className="flex min-w-0 items-start gap-3">
        {Icon && (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--glass-border)] bg-white/[0.04] text-violet-300">
            <Icon className="h-5 w-5" aria-hidden />
          </span>
        )}
        <div className="min-w-0">
          {title && <h2 className="font-display text-lg font-semibold tracking-tight text-ink">{title}</h2>}
          {subtitle && <p className="mt-0.5 text-sm text-ink-muted">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  )
}
