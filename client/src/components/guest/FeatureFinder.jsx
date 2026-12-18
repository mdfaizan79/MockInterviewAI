import { useMemo, useState } from 'react'
import { ArrowRight, Compass, Sparkles, Target } from 'lucide-react'
import Badge from '../ui/Badge'
import { cx } from '../ui/cx'
import {
  FINDER_GOALS, FINDER_TIMES, hubFeatures, isFeatureAvailable, recommendFeature, statusLabel,
} from '../../lib/features'

/**
 * Config-only recommendation helper. It never calls AI or reads user data;
 * choices map through a fixed matrix to one of the eight hub features.
 */
export default function FeatureFinder({ onHighlight }) {
  const features = useMemo(() => hubFeatures(), [])
  const [goal, setGoal] = useState('technical')
  const [time, setTime] = useState('20')
  const [shown, setShown] = useState(false)

  const result = useMemo(
    () => recommendFeature({ goal, time }, features),
    [goal, time, features],
  )
  const available = isFeatureAvailable(result)
  const badge = statusLabel(result)

  const choose = (setter) => (id) => {
    setter(id)
    setShown(false)
  }

  const show = () => {
    setShown(true)
    if (!result) return
    onHighlight?.(result)
    // The parent highlights and scrolls when the id changes. Repeat clicks on
    // the same recommendation still bring the card back into view.
    window.setTimeout(() => {
      document.getElementById(`feature-${result.id}`)?.scrollIntoView({
        behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'center',
      })
    }, 150)
  }

  return (
    <section className="page-shell" aria-labelledby="feature-finder-title">
      <div className="card relative overflow-hidden p-5 sm:p-7">
        <span aria-hidden className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-violet-500/15 blur-3xl" />
        <div className="relative grid gap-5 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-8">
          <div>
            <p className="eyebrow"><Compass className="h-3.5 w-3.5" aria-hidden /> Quick helper</p>
            <h2 id="feature-finder-title" className="mt-2 break-words-safe text-balance font-display text-xl font-bold tracking-tight text-ink sm:text-2xl">
              Which feature is right for me?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Answer two quick questions and we will point you to one of the eight rounds below. This helper uses a fixed config only.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <p id="finder-goal-label" className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">
                <Target className="h-3.5 w-3.5" aria-hidden /> What do you want to practise?
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-labelledby="finder-goal-label">
                {FINDER_GOALS.map(item => {
                  const active = goal === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => choose(setGoal)(item.id)}
                      className={cx(
                        'min-h-11 rounded-xl border px-3 py-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
                        active
                          ? 'border-violet-400/50 bg-violet-400/15 text-ink'
                          : 'border-[var(--glass-border)] bg-white/[0.02] text-ink-muted hover:border-violet-400/30 hover:text-ink',
                      )}
                    >
                      <span className="block text-xs font-semibold">{item.label}</span>
                      <span className="mt-0.5 block text-[10px] leading-snug text-ink-muted">{item.description}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="min-w-0 flex-1">
                <p id="finder-time-label" className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">
                  How much time do you have?
                </p>
                <div className="flex flex-wrap gap-2" role="group" aria-labelledby="finder-time-label">
                  {FINDER_TIMES.map(item => {
                    const active = time === item.id
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => choose(setTime)(item.id)}
                        className={cx(
                          'inline-flex min-h-11 max-w-full flex-wrap items-center justify-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
                          active
                            ? 'border-cyan-400/50 bg-cyan-400/15 text-cyan-200'
                            : 'border-[var(--glass-border)] text-ink-muted hover:border-cyan-400/30 hover:text-ink',
                        )}
                      >
                        {item.label}
                        <span className="hidden text-[10px] font-normal text-ink-muted sm:inline">· {item.description}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
              <button type="button" onClick={show} className="btn-primary min-h-11 w-full shrink-0 gap-2 rounded-xl px-4 py-2.5 text-xs sm:w-auto">
                <Sparkles className="h-3.5 w-3.5" aria-hidden /> Show my feature
              </button>
            </div>

            <div aria-live="polite" className="min-h-[1.25rem]">
              {shown && result && (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-violet-400/25 bg-violet-400/[0.07] px-3 py-2.5 text-xs text-ink-muted">
                  <span className="font-semibold text-ink">{result.name}</span>
                  {badge && <Badge tone={result.status === 'new' ? 'lime' : result.status === 'beta' ? 'cyan' : 'neutral'}>{badge}</Badge>}
                  <span>{result.bestFor}</span>
                  {available
                    ? <span className="inline-flex items-center gap-1 text-violet-200"><ArrowRight className="h-3 w-3" aria-hidden /> Highlighted below.</span>
                    : <span>Highlighted below. Read the guide while this round is coming soon.</span>}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
