import { Link } from 'react-router-dom'
import {
  ArrowRight, Clock, Info, LogIn, PlayCircle, Sparkles, Zap,
} from 'lucide-react'
import Badge from '../ui/Badge'
import TiltCard from '../ui/TiltCard'
import { cx } from '../ui/cx'
import { featureTone, featureTo, isFeatureAvailable, statusLabel } from '../../lib/features'

const badgeTone = (status) => (
  status === 'new' ? 'lime' : status === 'beta' ? 'cyan' : status === 'coming-soon' ? 'neutral' : 'violet'
)

export default function FeatureCard({
  feature,
  stat,
  activeItem,
  dueCount = 0,
  onDetails,
  mode = 'dashboard',
  onLogin,
  highlighted = false,
}) {
  const tone = featureTone(feature)
  const Icon = feature.icon
  const available = isFeatureAvailable(feature)
  const badge = statusLabel(feature)
  const active = Boolean(activeItem)
  const startHref = available ? featureTo(feature) : null
  const guest = mode === 'guest'

  if (guest) {
    const status = badge || 'Ready'
    return (
      <TiltCard
        intensity={5}
        id={`feature-${feature.id}`}
        className={cx('h-full scroll-mt-28 rounded-3xl transition-shadow duration-300', highlighted && 'ring-2 ring-violet-400/70')}
      >
        <article
          className={cx(
            'card group relative flex h-full min-w-0 flex-col overflow-hidden p-4 transition duration-300',
            'hover:border-violet-400/35 hover:shadow-[var(--glass-inner),0_26px_70px_-38px_rgba(124,92,255,.75)]',
            highlighted && 'border-violet-400/50 bg-violet-400/[0.04]',
            !available && 'opacity-90',
          )}
          aria-labelledby={`feature-${feature.id}-name`}
        >
          <span aria-hidden className={cx('pointer-events-none absolute inset-x-0 -top-16 h-32 bg-gradient-to-b opacity-70 blur-2xl transition group-hover:opacity-100', tone.gradient)} />

          <div className="relative flex items-start justify-between gap-2">
            <span className={cx('flex h-10 w-10 items-center justify-center rounded-xl border', tone.border, tone.bg, tone.text)}>
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            <div className="flex flex-wrap justify-end gap-1">
              {highlighted && <Badge tone="violet" dot>Recommended</Badge>}
              <Badge tone={badgeTone(feature.status)}>{status}</Badge>
            </div>
          </div>

          <h3 id={`feature-${feature.id}-name`} className="relative mt-3 break-words-safe font-display text-sm font-semibold text-ink">
            {feature.name}
          </h3>
          <p className="relative mt-1 break-words-safe text-xs leading-snug text-ink-muted">{feature.description}</p>
          <p className="relative mt-2 break-words-safe text-[11px] leading-snug text-ink-muted">
            <span className="font-semibold text-ink">Best for:</span> {feature.bestFor}
          </p>

          <div className="relative mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-muted">
            <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" aria-hidden />{feature.duration}</span>
            <span className="inline-flex items-center gap-1"><Zap className="h-3 w-3" aria-hidden />{Number(feature.aiCost) > 0 ? 'Uses AI' : 'No AI calls'}</span>
          </div>

          <div className="relative mt-auto flex flex-col gap-2 pt-3">
            <button
              type="button"
              onClick={() => onDetails?.(feature)}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--glass-border)] px-3 py-2 text-xs font-semibold text-ink-muted transition hover:border-violet-400/40 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
            >
              <Info className="h-3.5 w-3.5" aria-hidden /> See how it works
            </button>
            <button
              type="button"
              disabled={!available}
              onClick={() => { if (available) onLogin?.(feature) }}
              title={!available ? (feature.disabledReason || 'Coming soon') : undefined}
              className={cx(
                'inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
                available
                  ? 'border-violet-400/30 bg-violet-400/10 text-violet-100 hover:border-violet-400/50 hover:bg-violet-400/15'
                  : 'cursor-not-allowed border-[var(--glass-border)] text-ink-muted opacity-60',
              )}
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden /> Log in to start
            </button>
          </div>
        </article>
      </TiltCard>
    )
  }

  return (
    <TiltCard intensity={5} className="h-full">
      <article
        className={cx(
          'card group relative flex h-full min-w-0 flex-col overflow-hidden p-4 transition',
          active && 'border-cyan-400/35 shadow-[var(--glass-inner),0_24px_70px_-40px_rgba(34,211,238,.7)]',
          !available && 'opacity-80',
        )}
        aria-labelledby={`feature-${feature.id}-name`}
      >
        <span aria-hidden className={cx('pointer-events-none absolute inset-x-0 -top-16 h-32 bg-gradient-to-b opacity-70 blur-2xl', tone.gradient)} />

        <div className="relative flex items-start justify-between gap-2">
          <span className={cx('flex h-10 w-10 items-center justify-center rounded-xl border', tone.border, tone.bg, tone.text)}>
            <Icon className="h-5 w-5" aria-hidden />
          </span>
          <div className="flex flex-wrap justify-end gap-1">
            {active && <Badge tone="cyan" dot>Active</Badge>}
            {feature.id === 'practice-mistakes' && dueCount > 0 && <Badge tone="amber">{dueCount} due</Badge>}
            {badge && <Badge tone={badgeTone(feature.status)}>{badge}</Badge>}
          </div>
        </div>

        <h3 id={`feature-${feature.id}-name`} className="relative mt-3 break-words-safe font-display text-sm font-semibold text-ink">
          {feature.name}
        </h3>
        <p className="relative mt-1 break-words-safe text-xs leading-snug text-ink-muted">{feature.description}</p>

        <div className="relative mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-muted">
          <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" aria-hidden />{feature.duration}</span>
          <span className="inline-flex items-center gap-1"><Zap className="h-3 w-3" aria-hidden />{Number(feature.aiCost) > 0 ? 'Uses AI' : 'No AI'}</span>
          {stat?.lastScore != null && (
            <span className="inline-flex items-center gap-1 font-semibold text-ink">
              <Sparkles className="h-3 w-3 text-violet-300" aria-hidden />
              {stat.lastScore}% last
            </span>
          )}
          {(stat?.attempts || 0) > 0 && <span>{stat.attempts} attempt{stat.attempts === 1 ? '' : 's'}</span>}
        </div>

        <div className="relative mt-auto flex items-center gap-2 pt-3">
          {active ? (
            <Link to={activeItem.resumeUrl} className="min-w-0 flex-1">
              <span className="btn-secondary inline-flex min-h-11 w-full items-center justify-center gap-2 px-3 py-2 text-xs font-semibold">
                <PlayCircle className="h-3.5 w-3.5" aria-hidden /> Resume
              </span>
            </Link>
          ) : available ? (
            <Link to={startHref} className="min-w-0 flex-1">
              <span className={cx(
                'inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition',
                'border-violet-400/30 bg-violet-400/10 text-violet-100 hover:border-violet-400/50 hover:bg-violet-400/15',
              )}>
                Start<span className="sr-only"> {feature.name}</span> <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </span>
            </Link>
          ) : (
            <span
              className="inline-flex min-h-11 min-w-0 flex-1 cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-[var(--glass-border)] px-3 py-2 text-xs font-semibold text-ink-muted"
              title={feature.disabledReason || 'Coming soon'}
            >
              Coming soon
            </span>
          )}
          <button
            type="button"
            onClick={() => onDetails?.(feature)}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--glass-border)] text-ink-muted transition hover:border-violet-400/40 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
            aria-label={`Details for ${feature.name}`}
          >
            <Info className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>
      </article>
    </TiltCard>
  )
}
