import { Link } from 'react-router-dom'
import {
  ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, Clock, Lightbulb,
  ListChecks, LogIn, Sparkles, Zap,
} from 'lucide-react'
import Drawer from '../ui/Drawer'
import Badge from '../ui/Badge'
import { featureTone, featureTo, isFeatureAvailable, statusLabel } from '../../lib/features'
import { cx } from '../ui/cx'
import { FeatureGuideContent } from '../guest/FeatureGuideDrawer'

export default function FeatureDrawer({
  feature,
  stat,
  activeItem,
  dueCount = 0,
  open,
  onClose,
  mode = 'dashboard',
  onLogin,
  onNext,
  onPrevious,
  hasPrevious = false,
  hasNext = false,
}) {
  if (!feature) return null

  if (mode === 'guest') {
    const available = isFeatureAvailable(feature)
    const badge = statusLabel(feature)
    return (
      <Drawer
        open={open}
        onClose={onClose}
        title={feature.name}
        widthClass="w-[min(94vw,30rem)]"
        footer={
          <div className="space-y-2">
            {available ? (
              <button
                type="button"
                onClick={() => onLogin?.(feature)}
                className="btn-primary inline-flex min-h-11 w-full items-center justify-center gap-2 px-4 py-3 text-sm font-semibold"
              >
                <LogIn className="h-4 w-4" aria-hidden /> Log in to start {feature.name}
              </button>
            ) : (
              <button
                type="button"
                disabled
                className="inline-flex min-h-11 w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-[var(--glass-border)] px-4 py-3 text-sm font-semibold text-ink-muted opacity-65"
                title={feature.disabledReason || 'Coming soon'}
              >
                {feature.disabledReason || 'Coming soon'}
              </button>
            )}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onPrevious}
                disabled={!hasPrevious}
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-[var(--glass-border)] px-3 py-2 text-xs font-semibold text-ink-muted transition hover:border-violet-400/35 hover:text-ink disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden /> Previous feature
              </button>
              <button
                type="button"
                onClick={onNext}
                disabled={!hasNext}
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-[var(--glass-border)] px-3 py-2 text-xs font-semibold text-ink-muted transition hover:border-violet-400/35 hover:text-ink disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
              >
                Next feature <ChevronRight className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>
          </div>
        }
      >
        <FeatureGuideContent feature={feature} />
      </Drawer>
    )
  }

  const tone = featureTone(feature)
  const Icon = feature.icon
  const available = isFeatureAvailable(feature)
  const active = Boolean(activeItem)
  const href = active ? activeItem.resumeUrl : available ? featureTo(feature) : null
  const badge = statusLabel(feature)

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={feature.name}
      footer={
        active ? (
          <Link to={activeItem.resumeUrl} onClick={onClose} className="block">
            <span className="btn-primary inline-flex w-full items-center justify-center gap-2 px-4 py-3 text-sm font-semibold">
              Resume this interview <ArrowRight className="h-4 w-4" aria-hidden />
            </span>
          </Link>
        ) : available ? (
          <Link to={href} onClick={onClose} className="block">
            <span className="btn-primary inline-flex w-full items-center justify-center gap-2 px-4 py-3 text-sm font-semibold">
              Start {feature.name} <ArrowRight className="h-4 w-4" aria-hidden />
            </span>
          </Link>
        ) : (
          <div className="rounded-xl border border-[var(--glass-border)] px-3 py-2.5 text-center text-xs font-semibold text-ink-muted">
            {feature.disabledReason || 'This feature is coming soon.'}
          </div>
        )
      }
    >
      <div className="space-y-5">
        <div className="flex items-start gap-3">
          <span className={cx('flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border', tone.border, tone.bg, tone.text)}>
            <Icon className="h-6 w-6" aria-hidden />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              {badge && <Badge tone={feature.status === 'new' ? 'lime' : feature.status === 'beta' ? 'cyan' : 'neutral'}>{badge}</Badge>}
              {active && <Badge tone="cyan" dot>In progress</Badge>}
              {dueCount > 0 && feature.id === 'practice-mistakes' && <Badge tone="amber">{dueCount} due</Badge>}
            </div>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">{feature.description}</p>
          </div>
        </div>

        <dl className="grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-[var(--glass-border)] bg-white/[0.03] px-2.5 py-2">
            <dt className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted"><Clock className="h-3 w-3" aria-hidden /> Time</dt>
            <dd className="mt-1 text-xs font-semibold text-ink">{feature.duration}</dd>
          </div>
          <div className="rounded-xl border border-[var(--glass-border)] bg-white/[0.03] px-2.5 py-2">
            <dt className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted"><Zap className="h-3 w-3" aria-hidden /> AI use</dt>
            <dd className="mt-1 text-xs font-semibold text-ink">{Number(feature.aiCost) > 0 ? 'Uses AI' : 'No AI calls'}</dd>
          </div>
          <div className="rounded-xl border border-[var(--glass-border)] bg-white/[0.03] px-2.5 py-2">
            <dt className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted"><Sparkles className="h-3 w-3" aria-hidden /> Last score</dt>
            <dd className="mt-1 text-xs font-semibold text-ink">{stat?.lastScore != null ? `${stat.lastScore}%` : '—'}</dd>
          </div>
        </dl>

        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">Best for</p>
          <p className="mt-1 text-sm text-ink">{feature.bestFor}</p>
        </div>

        <div>
          <p className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">
            <ListChecks className="h-3.5 w-3.5" aria-hidden /> How it works
          </p>
          <ol className="space-y-2">
            {feature.steps.map((step, index) => (
              <li key={step} className="flex items-start gap-2.5 text-sm text-ink-muted">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-violet-400/30 bg-violet-400/10 text-[10px] font-bold text-violet-200">
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>

        <div>
          <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">Your report includes</p>
          <ul className="space-y-1.5">
            {feature.reportIncludes.map(item => (
              <li key={item} className="flex items-start gap-2 text-sm text-ink-muted">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-lime-300" aria-hidden />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-amber-400/20 bg-amber-400/[0.05] p-3">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-amber-200">
            <Lightbulb className="h-3.5 w-3.5" aria-hidden /> Before you start
          </p>
          <ul className="mt-1.5 space-y-1">
            {feature.tips.map(tip => (
              <li key={tip} className="text-xs leading-relaxed text-ink-muted">• {tip}</li>
            ))}
          </ul>
        </div>
      </div>
    </Drawer>
  )
}
