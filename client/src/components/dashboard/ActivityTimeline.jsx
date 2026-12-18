import { Link } from 'react-router-dom'
import { ArrowRight, History as HistoryIcon } from 'lucide-react'
import Badge from '../ui/Badge'
import EmptyState from '../ui/EmptyState'
import { formatRelativeTime, scoreTone } from '../../lib/formatters'
import { cx } from '../ui/cx'
import { featureTone, getFeature } from '../../lib/features'

export default function ActivityTimeline({ items = [] }) {
  if (!items.length) {
    return (
      <EmptyState
        icon={HistoryIcon}
        title="Your activity will show up here"
        description="Complete a test, follow-up or project deep-dive to start the timeline."
        action={<Link to="/upload" className="btn-secondary inline-flex min-h-11 items-center gap-2 px-3.5 py-2 text-xs font-semibold">Start one now <ArrowRight className="h-3.5 w-3.5" aria-hidden /></Link>}
      />
    )
  }

  return (
    <div className="card min-w-0 p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="min-w-0 break-words-safe font-display text-sm font-semibold text-ink">Recent activity</h3>
        <Link to="/history" className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-lg px-1 text-[11px] font-semibold text-violet-200 hover:text-violet-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]">
          All history <ArrowRight className="h-3 w-3" aria-hidden />
        </Link>
      </div>
      <ol className="space-y-1">
        {items.slice(0, 6).map((item, index) => {
          const feature = getFeature(item.featureId)
          const tone = featureTone(feature)
          const Icon = feature?.icon || HistoryIcon
          return (
            <li key={`${item.featureId}-${item.id}`}>
              <Link
                to={item.href || '/history'}
                className={cx(
                  'group flex min-h-11 min-w-0 items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
                  index === 0 && 'bg-white/[0.03]',
                )}
              >
                <span className={cx('flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border', tone.border, tone.bg, tone.text)}>
                  <Icon className="h-3.5 w-3.5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block break-words-safe text-sm font-semibold text-ink">{item.title}</span>
                  <span className="block break-words-safe text-[11px] text-ink-muted">
                    {feature?.name || 'Interview'} · {formatRelativeTime(item.date)}
                  </span>
                </span>
                {item.score != null ? (
                  <Badge tone={scoreTone(item.score)}>{item.score}%</Badge>
                ) : (
                  <Badge tone="neutral">{item.status === 'in_progress' ? 'In progress' : 'Pending'}</Badge>
                )}
              </Link>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
