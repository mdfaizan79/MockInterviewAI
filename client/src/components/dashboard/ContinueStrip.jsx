import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, Clock3, FileText, MessageSquareMore, PlayCircle, X } from 'lucide-react'
import Button from '../ui/Button'
import { ProgressBar } from '../ui/Progress'
import { formatDuration } from '../../lib/formatters'
import { cx } from '../ui/cx'

/** Resume unfinished interviews. Discarding asks for a second click first. */
export default function ContinueStrip({ items = [], onDiscard, discardingId = null }) {
  const reduce = useReducedMotion()
  const [confirmId, setConfirmId] = useState(null)

  if (!items.length) {
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-dashed border-[var(--glass-border)] px-4 py-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--glass-border)] bg-white/[0.04] text-violet-300">
          <PlayCircle className="h-4 w-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink">Nothing left half-finished</p>
          <p className="text-xs text-ink-muted">Start a round whenever you have 10–15 minutes.</p>
        </div>
        <Link to="/upload" className="inline-flex w-full justify-center xs:w-auto">
          <Button size="sm" variant="secondary" className="w-full xs:w-auto" rightIcon={<ArrowRight className="h-3.5 w-3.5 shrink-0" />}>
            Start now
          </Button>
        </Link>
      </div>
    )
  }

  return (
    <div
      className="no-scrollbar -mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain px-1 pb-2"
      role="list"
      aria-label="Unfinished interviews"
    >
      {items.map((item, index) => {
        const Icon = item.kind === 'followup' ? MessageSquareMore : FileText
        const confirming = confirmId === item.id
        const busy = discardingId === item.id
        return (
          <motion.div
            key={`${item.kind}-${item.id}`}
            role="listitem"
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: Math.min(index * 0.04, 0.16) }}
            className="card w-[min(21rem,85vw)] min-w-0 shrink-0 snap-start p-4"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-400/10 text-cyan-200">
                <Icon className="h-4 w-4" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="break-words-safe text-sm font-semibold text-ink">{item.title}</p>
                <p className="break-words-safe text-[11px] font-medium uppercase tracking-[0.1em] text-ink-muted">{item.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => (confirming ? onDiscard?.(item) : setConfirmId(item.id))}
                onBlur={() => !busy && setConfirmId(current => (current === item.id ? null : current))}
                disabled={busy}
                className={cx(
                  'inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.06em] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)] disabled:opacity-50',
                  confirming
                    ? 'border-rose-400/40 bg-rose-400/15 text-rose-200'
                    : 'border-[var(--glass-border)] text-ink-muted hover:border-rose-400/30 hover:text-rose-200',
                )}
                aria-label={confirming ? `Confirm discard ${item.title}` : `Discard ${item.title}`}
              >
                {busy ? '…' : confirming ? 'Confirm' : <X className="h-3 w-3" aria-hidden />}
              </button>
            </div>

            <div className="mt-3">
              <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] text-ink-muted">
                <span>{item.progressLabel}</span>
                {item.remainingSeconds != null && (
                  <span className="inline-flex items-center gap-1 font-mono">
                    <Clock3 className="h-3 w-3" aria-hidden />
                    {formatDuration(item.remainingSeconds)}
                  </span>
                )}
              </div>
              <ProgressBar value={item.percent} tone="cyan" size="sm" />
            </div>

            <Link to={item.resumeUrl} className="mt-3 block">
              <Button size="sm" variant="secondary" fullWidth rightIcon={<ArrowRight className="h-3.5 w-3.5 shrink-0" />}>
                Resume
              </Button>
            </Link>
          </motion.div>
        )
      })}
    </div>
  )
}
