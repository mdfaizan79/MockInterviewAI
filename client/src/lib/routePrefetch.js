/**
 * Route-level code splitting helpers.
 *
 * App.jsx uses the same importers for its lazy routes. Calling prefetchRoute on
 * hover/focus simply asks the bundler for that chunk early; duplicate dynamic
 * imports are deduped by the browser and Vite.
 */
const importers = {
  '/dashboard': () => import('../pages/Dashboard'),
  '/upload': () => import('../pages/Upload'),
  '/test': () => import('../pages/Test'),
  '/results': () => import('../pages/Results'),
  '/profile': () => import('../pages/Profile'),
  '/history': () => import('../pages/History'),
  '/ats': () => import('../pages/ATSChecker'),
  '/practice': () => import('../pages/Practice'),
  '/jd-interview': () => import('../pages/JobInterview'),
  '/project-deepdive': () => import('../pages/ProjectDeepDive'),
  '/hr-round': () => import('../pages/HRRound'),
  '/voice-interview': () => import('../pages/VoiceInterview'),
  '/followup': () => import('../pages/FollowUpInterview'),
}

const warmed = new Set()

/** Warm a route chunk once. Unknown or parameterised paths are ignored. */
export function prefetchRoute(path) {
  if (!path || typeof path !== 'string') return
  const base = path.split('?')[0].replace(/\/$/, '') || '/'
  const key = base.startsWith('/followup/')
    ? '/followup'
    : base.startsWith('/test/')
      ? '/test'
      : base.startsWith('/results/')
        ? '/results'
        : base.startsWith('/voice-interview/')
          ? '/voice-interview'
          : base
  if (warmed.has(key)) return
  const importer = importers[key]
  if (!importer) return
  warmed.add(key)
  importer().catch(() => { warmed.delete(key) })
}

/** Warm common authenticated routes while the browser is idle. */
export function prefetchCommonRoutes() {
  if (typeof window === 'undefined') return () => {}
  let cancelled = false
  const run = () => {
    if (cancelled) return
    prefetchRoute('/dashboard')
    prefetchRoute('/history')
  }
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(run, { timeout: 3000 })
    return () => {
      cancelled = true
      if (typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(id)
    }
  }
  const id = window.setTimeout(run, 1800)
  return () => {
    cancelled = true
    window.clearTimeout(id)
  }
}

export default prefetchRoute
