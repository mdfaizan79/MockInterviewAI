import { Sparkles, Timer } from 'lucide-react'
import { ProgressBar } from '../ui/Progress'
import { cx } from '../ui/cx'

const resetLabel = (iso) => {
  const date = iso ? new Date(iso) : null
  if (!date || Number.isNaN(date.getTime())) return 'midnight IST'
  return date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export default function AiUsageCard({ usage }) {
  const data = usage || { used: 0, limit: 50, remaining: 50, percent: 0, breakdown: [] }
  const ratio = data.limit ? data.remaining / data.limit : 0
  const tone = data.remaining === 0 ? 'rose' : ratio < 0.2 ? 'amber' : 'lime'
  const message = data.remaining === 0
    ? 'Daily limit reached. Saved reports and objective practice still work.'
    : ratio < 0.2
      ? 'Running low. Spend the rest on the round that matters most.'
      : 'Plenty left for a full practice session today.'

  return (
    <div className="card h-full p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="inline-flex items-center gap-1.5 font-display text-sm font-semibold text-ink">
            <Sparkles className="h-4 w-4 text-violet-300" aria-hidden /> AI credits today
          </h3>
          <p className="mt-0.5 break-words-safe text-xs text-ink-muted">Counted per Asia/Kolkata day. Heavier features use more credits.</p>
        </div>
        <span className={cx(
          'shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em]',
          tone === 'rose' ? 'border-rose-400/30 bg-rose-400/10 text-rose-200' : tone === 'amber' ? 'border-amber-400/30 bg-amber-400/10 text-amber-200' : 'border-lime-400/30 bg-lime-400/10 text-lime-200',
        )}>
          {data.remaining} left
        </span>
      </div>

      <p className="mt-3 break-words-safe font-display text-2xl font-bold text-ink">
        {data.used}<span className="text-sm font-semibold text-ink-muted"> / {data.limit}</span>
      </p>
      <ProgressBar value={data.used} max={data.limit} tone={tone} size="sm" className="mt-1.5" />
      <p className="mt-1.5 text-[11px] leading-snug text-ink-muted">{message}</p>

      <p className="mt-3 inline-flex max-w-full flex-wrap items-center gap-1.5 break-words-safe rounded-lg border border-[var(--glass-border)] bg-white/[0.03] px-2.5 py-1.5 text-[11px] text-ink-muted">
        <Timer className="h-3 w-3" aria-hidden /> Resets {resetLabel(data.resetsAt)} IST
      </p>

      <p className="mt-2 text-[10px] leading-snug text-ink-muted/80">
        Per-feature credit usage is not tracked yet, so this is a daily total only.
      </p>
    </div>
  )
}
