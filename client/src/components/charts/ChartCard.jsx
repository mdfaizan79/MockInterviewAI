import { cx } from '../ui/cx'

export function ChartTooltip({ active, payload, label, suffix = '' }) {
  if (!active || !payload?.length) return null
  return (
    <div className="glass-strong max-w-[min(16rem,calc(100vw-3rem))] rounded-xl px-3.5 py-2.5 text-sm shadow-xl sm:text-xs">
      {label != null && <p className="mb-1 break-words-safe font-semibold text-ink">{label}</p>}
      {payload.filter(item => item.value != null).map(item => (
        <p key={item.dataKey || item.name} className="flex items-center gap-2 text-ink-muted">
          <span className="h-2 w-2 shrink-0 rounded-full sm:h-1.5 sm:w-1.5" style={{ background: item.color || item.payload?.fill || '#7c5cff' }} />
          <span className="min-w-0 break-words-safe capitalize">{item.name || item.dataKey}</span>
          <span className="ml-auto shrink-0 font-mono font-semibold text-ink">{item.value}{suffix}</span>
        </p>
      ))}
    </div>
  )
}

export default function ChartCard({ title, subtitle, action, children, className = '', bodyClassName = '' }) {
  return (
    <div className={cx('card min-w-0', className)}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <h3 className="font-display text-sm font-semibold text-ink">{title}</h3>}
            {subtitle && <p className="mt-0.5 break-words-safe text-xs text-ink-muted">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={cx('w-full min-w-0', bodyClassName)}>{children}</div>
    </div>
  )
}
