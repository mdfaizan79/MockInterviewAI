import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Clock, X } from 'lucide-react'
import Badge from '../ui/Badge'
import { cx } from '../ui/cx'
import { useDashboardData } from '../../context/DashboardContext'
import { BOTTOM_TABS, featureTo, featureTone, featuresForMenu, isFeatureAvailable, statusLabel } from '../../lib/features'
import { prefetchRoute } from '../../lib/routePrefetch'

/**
 * Mobile bottom navigation with a feature bottom sheet for Interviews.
 * Targets are 44px+ and the bar respects the iOS safe-area inset.
 */
export default function BottomTabBar() {
  const location = useLocation()
  const dashboard = useDashboardData()
  const reduce = useReducedMotion()
  const [sheet, setSheet] = useState(null)
  const interviews = useMemo(() => featuresForMenu('interviews'), [])
  const due = (dashboard?.data?.practice?.dueToday || 0) + (dashboard?.data?.practice?.overdue || 0)

  useEffect(() => {
    setSheet(null)
  }, [location.pathname])

  useEffect(() => {
    if (!sheet) return undefined
    const onKey = (event) => { if (event.key === 'Escape') setSheet(null) }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [sheet])

  if (!dashboard?.signedIn) return null

  const isActive = (tab) => {
    if (tab.menu) return interviews.some(feature => feature.route && location.pathname.startsWith(feature.route))
    return location.pathname === tab.to || (tab.to !== '/dashboard' && location.pathname.startsWith(`${tab.to}/`))
  }

  return (
    <>
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--glass-border)] bg-[color:var(--glass-bg-strong)] pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      >
        <ul className="mx-auto flex max-w-lg items-stretch justify-around px-1">
          {BOTTOM_TABS.map(tab => {
            const Icon = tab.icon
            const active = isActive(tab)
            const badge = tab.badgeKey === 'practice' && due > 0 ? due : null
            const className = cx(
              'relative flex min-h-[3.5rem] flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[10px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
              active ? 'text-ink' : 'text-ink-muted hover:text-ink',
            )
            const inner = (
              <>
                <span className={cx('relative flex h-7 w-9 items-center justify-center rounded-lg', active && 'bg-violet-400/15')}>
                  <Icon className={cx('h-[1.15rem] w-[1.15rem]', active && 'text-violet-200')} aria-hidden />
                  {badge ? (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-400 px-1 text-[9px] font-bold text-[#1a1205]" aria-hidden>
                      {badge > 9 ? '9+' : badge}
                    </span>
                  ) : null}
                </span>
                <span>{tab.label}</span>
                {active && <span className="absolute -top-px h-0.5 w-8 rounded-full bg-[linear-gradient(90deg,#7c5cff,#22d3ee)]" aria-hidden />}
              </>
            )
            return (
              <li key={tab.id} className="flex flex-1">
                {tab.menu ? (
                  <button
                    type="button"
                    onClick={() => setSheet(tab.menu)}
                    className={className}
                    aria-haspopup="dialog"
                    aria-expanded={sheet === tab.menu}
                    aria-label={`${tab.label}${badge ? `, ${badge} due` : ''}`}
                  >
                    {inner}
                  </button>
                ) : (
                  <Link
                    to={tab.to}
                    className={className}
                    aria-current={active ? 'page' : undefined}
                    onMouseEnter={() => prefetchRoute(tab.to)}
                    onFocus={() => prefetchRoute(tab.to)}
                  >
                    {inner}
                  </Link>
                )}
              </li>
            )
          })}
        </ul>
      </nav>

      <div aria-hidden className="h-[calc(3.5rem+env(safe-area-inset-bottom))] lg:hidden" />

      <AnimatePresence>
        {sheet === 'interviews' && (
          <motion.div
            className="fixed inset-0 z-[75] lg:hidden"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduce ? undefined : { opacity: 0 }}
          >
            <button type="button" tabIndex={-1} aria-label="Close interview menu" className="absolute inset-0 bg-black/65 backdrop-blur-sm" onClick={() => setSheet(null)} />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Interview features"
              initial={reduce ? false : { y: '100%' }}
              animate={{ y: 0 }}
              exit={reduce ? undefined : { y: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 34 }}
              className="glass-strong absolute inset-x-0 bottom-0 max-h-[86vh] overflow-y-auto rounded-t-3xl pb-[calc(1rem+env(safe-area-inset-bottom))]"
            >
              <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[var(--glass-border)] bg-[color:var(--glass-bg-strong)] px-5 py-3.5 backdrop-blur-xl">
                <div>
                  <p className="font-display text-base font-semibold text-ink">Interviews</p>
                  <p className="text-xs text-ink-muted">Pick a round to practise</p>
                </div>
                <button type="button" onClick={() => setSheet(null)} className="btn-icon h-10 w-10" aria-label="Close">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ul className="grid gap-1 p-3">
                {interviews.map(feature => {
                  const Icon = feature.icon
                  const tone = featureTone(feature)
                  const available = isFeatureAvailable(feature)
                  const badge = statusLabel(feature)
                  const content = (
                    <>
                      <span className={cx('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border', tone.border, tone.bg, tone.text)}>
                        <Icon className="h-5 w-5" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1 text-left">
                        <span className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold text-ink">{feature.name}</span>
                          {badge && <Badge tone={feature.status === 'new' ? 'lime' : feature.status === 'beta' ? 'cyan' : 'neutral'}>{badge}</Badge>}
                        </span>
                        <span className="mt-0.5 block text-xs leading-snug text-ink-muted">{feature.description}</span>
                      </span>
                      {!available && <Clock className="mt-1 h-4 w-4 shrink-0 text-ink-muted" aria-hidden />}
                    </>
                  )
                  const className = 'flex min-h-[3.5rem] w-full items-start gap-3 rounded-2xl px-3 py-3 transition'
                  if (!available) {
                    return (
                      <li key={feature.id}>
                        <div role="link" aria-disabled="true" className={cx(className, 'opacity-60')} title={feature.disabledReason}>
                          {content}
                        </div>
                      </li>
                    )
                  }
                  return (
                    <li key={feature.id}>
                      <Link to={featureTo(feature)} onClick={() => setSheet(null)} className={cx(className, 'hover:bg-white/[0.06]')}>
                        {content}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
