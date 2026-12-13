import { cx } from '../ui/cx'

export function ChartTooltip({ active, payload, label, suffix = '' }) {
  if (!active || !payload?.length) return null
  return (
    <div className="glass-strong rounded-xl px-3 py-2 text-xs shadow-xl">
      {label != null && <p className="mb-1 font-semibold text-ink">{label}</p>}
      {payload.filter(item => item.value != null).map(item => (
        <p key={item.dataKey || item.name} className="flex items-center gap-2 text-ink-muted">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: item.color || item.payload?.fill || '#7c5cff' }} />
          <span className="capitalize">{item.name || item.dataKey}</span>
          <span className="ml-auto font-mono font-semibold text-ink">{item.value}{suffix}</span>
        </p>
      ))}
    </div>
  )
}

export default function ChartCard({ title, subtitle, action, children, className = '', bodyClassName = '' }) {
  return (
    <div className={cx('card', className)}>
      {(title || action) && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            {title && <h3 className="font-display text-sm font-semibold text-ink">{title}</h3>}
            {subtitle && <p className="mt-0.5 text-xs text-ink-muted">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={cx('w-full', bodyClassName)}>{children}</div>
    </div>
  )
}
