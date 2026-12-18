import { useMemo, useState } from 'react'
import { LayoutGrid, Search, SlidersHorizontal, X } from 'lucide-react'
import FeatureCard from '../dashboard/FeatureCard'
import EmptyState from '../ui/EmptyState'
import Button from '../ui/Button'
import { cx } from '../ui/cx'
import { GUIDE_CATEGORIES, hubFeatures } from '../../lib/features'

/**
 * Public feature grid for all eight hub rounds. Uses the shared FeatureCard in
 * guest mode so cards, status labels and Start actions match the auth dashboard.
 */
export default function FeatureGuideGrid({ highlightedId = null, onDetails, onLogin }) {
  const features = useMemo(() => hubFeatures(), [])
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    return features.filter(feature => {
      if (category !== 'all' && feature.category !== category) return false
      if (!term) return true
      const haystack = `${feature.name} ${feature.description} ${feature.bestFor} ${feature.guide?.summary || ''} ${feature.guide?.whoFor || ''}`
      return haystack.toLowerCase().includes(term)
    })
  }, [features, query, category])

  const reset = () => {
    setQuery('')
    setCategory('all')
  }

  return (
    <section id="feature-guide" className="page-shell scroll-mt-24" aria-labelledby="feature-guide-title">
      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow"><LayoutGrid className="h-3.5 w-3.5" aria-hidden /> Feature guide</p>
          <h2 id="feature-guide-title" className="mt-2 break-words-safe font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            All eight interview rounds, explained
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted">
            Every card below comes from the same feature config as the signed-in dashboard. Open “See how it works” for the full guide, or log in to start a round.
          </p>
        </div>
      </div>

      <div className="mb-4 flex flex-col gap-2.5 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Search features, skills or goals…"
            aria-label="Search the feature guide"
            className="input h-11 w-full pl-9 pr-12 text-base sm:text-sm"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-0.5 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl text-ink-muted transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
              aria-label="Clear feature search"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter features by category">
          {GUIDE_CATEGORIES.map(filter => {
            const active = category === filter.id
            return (
              <button
                key={filter.id}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(filter.id)}
                className={cx(
                  'inline-flex min-h-11 items-center rounded-full border px-3.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
                  active
                    ? 'border-violet-400/45 bg-violet-400/15 text-violet-100'
                    : 'border-[var(--glass-border)] text-ink-muted hover:border-violet-400/30 hover:text-ink',
                )}
              >
                {filter.label}
              </button>
            )
          })}
        </div>
      </div>

      <p className="mb-4 flex items-center gap-1.5 text-[11px] text-ink-muted" aria-live="polite">
        <SlidersHorizontal className="h-3 w-3" aria-hidden />
        Showing {filtered.length} of {features.length} interview rounds
        {category !== 'all' ? ` in ${GUIDE_CATEGORIES.find(item => item.id === category)?.label || category}` : ''}.
      </p>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No features match that search"
          description="Try a broader term like React, HR or project, or reset the filters."
          action={<Button size="sm" variant="secondary" onClick={reset}>Reset filters</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {filtered.map(feature => (
            <FeatureCard
              key={feature.id}
              feature={feature}
              mode="guest"
              highlighted={highlightedId === feature.id}
              onDetails={onDetails}
              onLogin={onLogin}
            />
          ))}
        </div>
      )}
    </section>
  )
}
