import { useMemo, useState } from 'react'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import FeatureCard from './FeatureCard'
import EmptyState from '../ui/EmptyState'
import Button from '../ui/Button'
import { cx } from '../ui/cx'
import { hubFeatures } from '../../lib/features'
import { useLocalStorage } from '../../hooks/useLocalStorage'

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'technical', label: 'Technical' },
  { id: 'behavioral', label: 'Behavioral' },
  { id: 'practice', label: 'Practice' },
  { id: 'coding', label: 'Coding' },
]

export default function FeatureHub({ data, searchRef, onDetails }) {
  const features = useMemo(() => hubFeatures(), [])
  const [query, setQuery] = useState('')
  const [category, setCategory] = useLocalStorage('mockai_dashboard_category', 'all')
  const dueCount = (data?.practice?.dueToday || 0) + (data?.practice?.overdue || 0)
  const activeItems = data?.activeItems || []

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    return features.filter(feature => {
      if (category !== 'all' && feature.category !== category) return false
      if (!term) return true
      return `${feature.name} ${feature.description} ${feature.bestFor}`.toLowerCase().includes(term)
    })
  }, [features, query, category])

  const reset = () => {
    setQuery('')
    setCategory('all')
  }

  return (
    <div>
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden />
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Find an interview type…"
            aria-label="Search interview features"
            className="input h-11 w-full pl-9 pr-12 text-base sm:text-sm"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-0.5 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl text-ink-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
              aria-label="Clear feature search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter features by category">
          {FILTERS.map(filter => {
            const active = category === filter.id
            return (
              <button
                key={filter.id}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(filter.id)}
                className={cx(
                  'inline-flex min-h-11 items-center rounded-full border px-3.5 py-1.5 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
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

      <p className="mb-3 flex flex-wrap items-center gap-1.5 break-words-safe text-[11px] text-ink-muted" aria-live="polite">
        <SlidersHorizontal className="h-3 w-3" aria-hidden />
        Showing {filtered.length} of {features.length} interview types.
        {dueCount > 0 ? ` ${dueCount} review${dueCount === 1 ? '' : 's'} waiting in Practice My Mistakes.` : ''}
      </p>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No features match that search"
          description="Try a broader term like React, HR or project, or reset the filters."
          action={<Button size="sm" variant="secondary" onClick={reset}>Reset filters</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 xs:grid-cols-2 xl:grid-cols-4">
          {filtered.map(feature => (
            <FeatureCard
              key={feature.id}
              feature={feature}
              stat={data?.featureStats?.[feature.id]}
              activeItem={activeItems.find(item => item.featureId === feature.id)}
              dueCount={feature.id === 'practice-mistakes' ? dueCount : 0}
              onDetails={onDetails}
            />
          ))}
        </div>
      )}
    </div>
  )
}
