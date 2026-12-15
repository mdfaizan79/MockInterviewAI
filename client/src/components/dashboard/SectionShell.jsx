import { AlertTriangle } from 'lucide-react'
import { cx } from '../ui/cx'

/**
 * A titled dashboard section. When the aggregate payload flags this section as
 * failed, the section shows a compact retry notice instead of disappearing, so
 * the user knows the rest of the page is still valid.
 */
export default function SectionShell({
  id,
  title,
  subtitle,
  icon: Icon,
  action,
  section,
  errors = [],
  onRetry,
  children,
  className = '',
  bodyClassName = '',
}) {
  const failed = Boolean(section) && errors.some(error => error.section === section)
  return (
    <section
      id={id}
      className={cx('min-w-0 scroll-mt-28', className)}
      aria-labelledby={id && title ? `${id}-title` : undefined}
    >
      {(title || action) && (
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div className="flex min-w-0 items-start gap-2.5">
            {Icon && (
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--glass-border)] bg-white/[0.04] text-violet-300">
                <Icon className="h-4 w-4" aria-hidden />
              </span>
            )}
            <div className="min-w-0">
              {title && (
                <h2 id={id ? `${id}-title` : undefined} className="font-display text-base font-semibold tracking-tight text-ink sm:text-lg">
                  {title}
                </h2>
              )}
              {subtitle && <p className="mt-0.5 text-xs text-ink-muted sm:text-sm">{subtitle}</p>}
            </div>
          </div>
          {action}
        </div>
      )}
      <div className={bodyClassName}>
        {failed ? (
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-amber-400/25 bg-amber-400/[0.06] px-4 py-3.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" aria-hidden />
            <p className="min-w-0 flex-1 text-sm text-amber-100">
              This section could not load. The rest of your dashboard is up to date.
            </p>
            {onRetry && (
              <button type="button" onClick={onRetry} className="rounded-lg border border-amber-400/30 px-2.5 py-1 text-xs font-semibold text-amber-100 transition hover:bg-amber-400/10">
                Retry
              </button>
            )}
          </div>
        ) : children}
      </div>
    </section>
  )
}
