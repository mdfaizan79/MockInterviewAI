import { Sparkles } from 'lucide-react'
import { useDashboardData } from '../../context/DashboardContext'
import Tooltip from '../ui/Tooltip'
import { cx } from '../ui/cx'

const resetLabel = (iso) => {
  const date = iso ? new Date(iso) : null
  if (!date || Number.isNaN(date.getTime())) return 'Resets at midnight IST'
  return `Resets at ${date.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' })} IST`
}

/**
 * Daily AI quota pill. Green while healthy, amber under 20%, rose at zero.
 * Shows the Asia/Kolkata reset time in a tooltip.
 */
export default function AiCreditsPill({ className = '', compact = false }) {
  const dashboard = useDashboardData()
  const usage = dashboard?.data?.aiUsage
  const signedIn = dashboard?.signedIn

  if (!signedIn) return null

  if (!usage) {
    return (
      <span
        className={cx('inline-flex h-9 items-center gap-2 rounded-full border border-[var(--glass-border)] bg-white/[0.04] px-3 text-[11px] font-semibold text-ink-muted', className)}
      >
        <Sparkles className="h-3.5 w-3.5" aria-hidden />
        <span className="h-2 w-14 animate-pulse rounded-full bg-white/10" aria-hidden />
        <span className="sr-only">AI credits loading</span>
      </span>
    )
  }

  const remaining = Math.max(0, Number(usage.remaining) || 0)
  const limit = Math.max(1, Number(usage.limit) || 1)
  const ratio = remaining / limit
  const tone = remaining === 0
    ? 'border-rose-400/40 bg-rose-400/10 text-rose-200'
    : ratio < 0.2
      ? 'border-amber-400/40 bg-amber-400/10 text-amber-200'
      : 'border-lime-400/30 bg-lime-400/[0.08] text-lime-200'
  const dot = remaining === 0 ? 'bg-rose-400' : ratio < 0.2 ? 'bg-amber-400' : 'bg-lime-400'
  const text = `${remaining} of ${limit} AI actions left today`
  const tooltip = `${remaining} of ${limit} AI actions left today. ${resetLabel(usage.resetsAt)}.`

  return (
    <Tooltip content={tooltip} side="bottom">
      <span
        className={cx(
          'inline-flex h-9 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-bold transition sm:gap-2 sm:px-3',
          tone,
          className,
        )}
      >
        <span className={cx('h-1.5 w-1.5 shrink-0 rounded-full', dot)} aria-hidden />
        <Sparkles className="hidden h-3.5 w-3.5 shrink-0 md:block lg:hidden xl:block" aria-hidden />
        <span className="sr-only">{text}</span>
        {!compact && <span className="hidden whitespace-nowrap 2xl:inline" aria-hidden>{text}</span>}
        <span className={cx('inline whitespace-nowrap', !compact && '2xl:hidden')} aria-hidden>{remaining}/{limit}</span>
      </span>
    </Tooltip>
  )
}
