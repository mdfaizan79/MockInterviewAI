import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  BarChart3, Brain, Clock3, Compass, Keyboard, LayoutGrid, RefreshCw,
  Sparkles, TrendingUp, WifiOff,
} from 'lucide-react'
import AppHeader from '../components/AppHeader'
import Footer from '../components/layout/Footer'
import Button from '../components/ui/Button'
import Kbd from '../components/ui/Kbd'
import Modal from '../components/ui/Modal'
import SegmentedControl from '../components/ui/SegmentedControl'
import EmptyState from '../components/ui/EmptyState'
import { useToast } from '../components/ui/Toast'
import { cx } from '../components/ui/cx'
import {
  ActivityTimeline, AiUsageCard, BadgeShelf, ContinueStrip, DashboardSkeleton,
  FeatureDrawer, FeatureHub, GoalModal, ProofSummary, QuickStats, RecommendedCards,
  ResumeCard, SectionShell, TipCard, WelcomeHero,
} from '../components/dashboard'
import { useDashboardData } from '../context/DashboardContext'
import { useHotkeys } from '../hooks/useHotkeys'
import { useInView } from '../hooks/useInView'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { dashboardAPI, messageFrom } from '../services/api'
import { formatRelativeTime } from '../lib/formatters'
import { applyDashboardSeo } from '../lib/seo'

// Charts are the heaviest part of the page, so each one is its own chunk.
const TrendChart = lazy(() => import('../components/dashboard/charts/TrendChart'))
const SkillRadar = lazy(() => import('../components/dashboard/charts/SkillRadar'))
const ActivityHeatmap = lazy(() => import('../components/dashboard/charts/ActivityHeatmap'))
const PracticeWidget = lazy(() => import('../components/dashboard/charts/PracticeWidget'))

const ChartFallback = () => (
  <div className="card h-full min-h-[16rem] p-5" aria-hidden>
    <div className="skeleton h-4 w-28 rounded-lg" />
    <div className="skeleton mt-4 h-44 w-full rounded-2xl" />
  </div>
)

function ChartSuspense({ children }) {
  return <Suspense fallback={<ChartFallback />}>{children}</Suspense>
}

// Below-the-fold charts only fetch their chunk (and recharts) once nearby.
function DeferChart({ children, className = 'min-w-0' }) {
  const [ref, inView] = useInView({ threshold: 0.01, once: true, rootMargin: '160px 0px' })
  return (
    <div ref={ref} className={className}>
      {inView ? children : <ChartFallback />}
    </div>
  )
}

export default function Dashboard() {
  useEffect(() => applyDashboardSeo(), [])

  const dashboard = useDashboardData()
  const navigate = useNavigate()
  const toast = useToast()
  const reduce = useReducedMotion()
  const searchRef = useRef(null)
  const [detailFeature, setDetailFeature] = useState(null)
  const [savingGoal, setSavingGoal] = useState(false)
  const [goalOpen, setGoalOpen] = useState(false)
  const [discardingId, setDiscardingId] = useState(null)
  const [hiddenIds, setHiddenIds] = useState([])
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [range, setRange] = useLocalStorage('mockai_dashboard_range', 30)
  const pull = useRef({ startY: 0, active: false, distance: 0 })
  const [pullDistance, setPullDistance] = useState(0)

  const data = dashboard?.data || null
  const loading = dashboard?.loading
  const errors = data?.meta?.errors || []
  const activeItems = (data?.activeItems || []).filter(item => !hiddenIds.includes(`${item.kind}-${item.id}`))

  const refresh = useCallback(async () => {
    const next = await dashboard?.refresh?.()
    if (next === null && dashboard?.offline) toast.warning('You are offline. Showing the last saved dashboard.')
  }, [dashboard, toast])

  const openSearch = useCallback(() => {
    const node = searchRef.current
    if (!node) return
    node.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' })
    window.setTimeout(() => node.focus(), reduce ? 0 : 320)
  }, [reduce])

  useHotkeys('n', () => navigate('/upload'), { enabled: !shortcutsOpen })
  useHotkeys('p', () => navigate('/practice'), { enabled: !shortcutsOpen })
  useHotkeys('/', () => openSearch(), { enabled: !shortcutsOpen })
  useHotkeys('?', () => setShortcutsOpen(true), { enabled: !shortcutsOpen })

  const discard = async (item) => {
    setDiscardingId(item.id)
    try {
      await dashboardAPI.discardActive(item.kind, item.id)
      setHiddenIds(current => [...current, `${item.kind}-${item.id}`])
      toast.success('Removed from your active list.')
      await dashboard?.refresh?.()
    } catch (error) {
      toast.error(messageFrom(error, 'Could not discard that interview.'))
    } finally {
      setDiscardingId(null)
    }
  }

  const saveGoal = async (weeklyGoal) => {
    setSavingGoal(true)
    try {
      await dashboardAPI.updateGoal(weeklyGoal)
      toast.success(`Weekly goal set to ${weeklyGoal} session${weeklyGoal === 1 ? '' : 's'}.`)
      await dashboard?.refresh?.()
      return true
    } catch (error) {
      toast.error(messageFrom(error, 'Could not save your weekly goal.'))
      return false
    } finally {
      setSavingGoal(false)
    }
  }

  const onTouchStart = (event) => {
    if (window.scrollY > 0 || event.touches.length !== 1) return
    pull.current = { startY: event.touches[0].clientY, active: true, distance: 0 }
  }
  const onTouchMove = (event) => {
    if (!pull.current.active) return
    const delta = Math.max(0, event.touches[0].clientY - pull.current.startY)
    pull.current.distance = delta
    setPullDistance(Math.min(90, delta))
  }
  const onTouchEnd = () => {
    if (pull.current.distance > 64) refresh()
    pull.current = { startY: 0, active: false, distance: 0 }
    setPullDistance(0)
  }

  if (!dashboard) {
    return (
      <div className="min-h-dvh">
        <AppHeader />
        <main className="page-shell pb-24 pt-6 sm:pt-7">
          <DashboardSkeleton />
        </main>
      </div>
    )
  }

  if (!data && loading) {
    return (
      <div className="min-h-dvh">
        <AppHeader />
        <main className="page-shell pb-24 pt-6 sm:pt-7">
          <DashboardSkeleton />
        </main>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="min-h-dvh">
        <AppHeader />
        <main className="page-shell pb-24 pt-8">
          <EmptyState
            icon={dashboard.offline ? WifiOff : BarChart3}
            title={dashboard.offline ? 'You are offline' : 'Your dashboard could not load'}
            description={dashboard.offline
              ? 'Reconnect to sync interviews, due reviews and AI credits.'
              : (dashboard.error || 'Something went wrong while assembling your data.')}
            action={<Button onClick={refresh} leftIcon={<RefreshCw className="h-4 w-4" />}>Try again</Button>}
          />
        </main>
        <Footer />
      </div>
    )
  }

  const due = (data.practice?.dueToday || 0) + (data.practice?.overdue || 0)

  return (
    <div className="min-h-dvh" onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}>
      <AppHeader />

      <motion.div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center overflow-hidden"
        initial={false}
        animate={{ height: pullDistance ? Math.min(pullDistance, 64) : 0, opacity: pullDistance ? 1 : 0 }}
      >
        <span className="mt-2 inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-[#0b1220] px-3 py-1.5 text-[11px] font-semibold text-violet-100 shadow-xl">
          <RefreshCw className={cx('h-3.5 w-3.5', pullDistance > 64 && 'animate-spin')} />
          {pullDistance > 64 ? 'Release to refresh' : 'Pull to refresh'}
        </span>
      </motion.div>

      <main className="page-shell pb-24 pt-5 sm:pb-16 sm:pt-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/25 bg-violet-400/[0.08] px-3 py-1.5 text-[11px] font-semibold text-violet-200">
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden /> Dashboard
            </span>
            {data.meta?.today && (
              <span className="hidden items-center gap-1 text-[11px] text-ink-muted sm:inline-flex">
                <Clock3 className="h-3 w-3" aria-hidden /> {data.meta.today} IST
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {dashboard.updatedAt && (
              <span className="hidden text-[11px] text-ink-muted sm:inline">
                Updated {formatRelativeTime(dashboard.updatedAt)}
              </span>
            )}
            <button
              type="button"
              onClick={() => setShortcutsOpen(true)}
              className="keyboard-only hidden h-11 w-11 items-center justify-center rounded-xl border border-[var(--glass-border)] text-ink-muted transition hover:border-violet-400/35 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)] sm:inline-flex"
              aria-label="Keyboard shortcuts"
            >
              <Keyboard className="h-4 w-4" aria-hidden />
            </button>
            <button
              type="button"
              onClick={refresh}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[var(--glass-border)] px-3 py-2 text-xs font-semibold text-ink-muted transition hover:border-violet-400/35 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
              aria-label="Refresh dashboard"
            >
              <RefreshCw className={cx('h-3.5 w-3.5 shrink-0', loading && 'animate-spin motion-reduce:animate-none')} aria-hidden />
              Refresh
            </button>
          </div>
        </div>

        {dashboard.offline && (
          <div className="mb-4 flex flex-wrap items-center gap-2 break-words-safe rounded-xl border border-amber-400/25 bg-amber-400/[0.06] px-3.5 py-2.5 text-xs text-amber-100" role="status">
            <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden />
            You are offline. Showing the dashboard saved on this device.
          </div>
        )}
        {errors.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-2 break-words-safe rounded-xl border border-amber-400/25 bg-amber-400/[0.06] px-3.5 py-2.5 text-xs text-amber-100" role="status">
            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden />
            {errors.length} section{errors.length === 1 ? '' : 's'} could not load: {errors.map(error => error.section).join(', ')}. Everything else is current.
          </div>
        )}

        <div className="space-y-6 sm:space-y-7">
          <WelcomeHero data={data} onEditGoal={() => setGoalOpen(true)} />

          <SectionShell
            id="continue"
            title="Pick up where you left off"
            subtitle={activeItems.length ? 'Your interview is saved on the server, including progress.' : 'No unfinished sessions.'}
            icon={Compass}
            section="activeItems"
            errors={errors}
            onRetry={refresh}
          >
            <ContinueStrip items={activeItems} onDiscard={discard} discardingId={discardingId} />
          </SectionShell>

          <SectionShell id="stats" title="At a glance" icon={BarChart3} section="stats" errors={errors} onRetry={refresh}>
            <QuickStats stats={data.stats} trend={data.trend || []} heatmap={data.heatmap || []} />
          </SectionShell>

          <SectionShell
            id="features"
            title="Choose your interview"
            subtitle="Eight rounds, one shared config. Filter to what you need today."
            icon={LayoutGrid}
            action={<span className="text-[11px] text-ink-muted">Press <Kbd>/</Kbd> to search</span>}
            section="featureStats"
            errors={errors}
            onRetry={refresh}
          >
            <FeatureHub data={data} searchRef={searchRef} onDetails={setDetailFeature} />
          </SectionShell>

          <SectionShell
            id="recommended"
            title="Recommended next"
            subtitle="Rule-based on your weakest skill, due reviews and untried rounds."
            icon={Sparkles}
            action={<span className="hidden text-[11px] text-ink-muted sm:inline">No AI guesswork</span>}
            section="recommendations"
            errors={errors}
            onRetry={refresh}
          >
            <RecommendedCards recommendations={data.recommendations || []} />
          </SectionShell>

          <SectionShell
            id="analytics"
            title="Progress analytics"
            subtitle="Scores, skill coverage, activity and the review queue."
            icon={TrendingUp}
            action={
              <div className="w-40">
                <SegmentedControl
                  label="Trend range"
                  size="sm"
                  value={String(range)}
                  onChange={next => setRange(Number(next))}
                  options={[{ id: '7', label: '7d' }, { id: '30', label: '30d' }]}
                />
              </div>
            }
            section="trend"
            errors={errors}
            onRetry={refresh}
          >
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
              <DeferChart className="min-w-0 lg:col-span-2">
                <ChartSuspense><TrendChart trend={data.trend || []} range={Number(range) || 30} /></ChartSuspense>
              </DeferChart>
              <DeferChart>
                <ChartSuspense><SkillRadar data={data.techStrength || []} /></ChartSuspense>
              </DeferChart>
              <DeferChart className="min-w-0 lg:col-span-2">
                <ChartSuspense><ActivityHeatmap days={data.heatmap || []} /></ChartSuspense>
              </DeferChart>
              <DeferChart>
                <ChartSuspense><PracticeWidget practice={data.practice} onReview={() => navigate('/practice')} /></ChartSuspense>
              </DeferChart>
            </div>
          </SectionShell>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            <SectionShell id="proof" section="proof" errors={errors} onRetry={refresh} className="h-full">
              <ProofSummary proof={data.proof} />
            </SectionShell>
            <SectionShell id="recent" section="recent" errors={errors} onRetry={refresh} className="h-full lg:col-span-2">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <ActivityTimeline items={data.recent || []} />
                <BadgeShelf badges={data.badges} />
              </div>
            </SectionShell>
          </div>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            <SectionShell id="resume" section="resume" errors={errors} onRetry={refresh} className="h-full">
              <ResumeCard resume={data.resume} />
            </SectionShell>
            <SectionShell id="ai-usage" section="aiUsage" errors={errors} onRetry={refresh} className="h-full">
              <AiUsageCard usage={data.aiUsage} />
            </SectionShell>
            <SectionShell id="tip" className="h-full">
              <TipCard />
            </SectionShell>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--glass-border)] bg-white/[0.02] px-4 py-3">
            <p className="min-w-0 flex-1 break-words-safe text-xs text-ink-muted">Ready for a full round? Your saved resume keeps setup short.</p>
            <div className="flex w-full flex-wrap gap-2 xs:w-auto">
              <Link to="/practice" className="inline-flex flex-1 justify-center xs:flex-none"><Button size="sm" variant="secondary" className="w-full xs:w-auto" leftIcon={<Brain className="h-3.5 w-3.5 shrink-0" />}>Practice due{due ? ` (${due})` : ''}</Button></Link>
              <Link to="/upload" className="inline-flex flex-1 justify-center xs:flex-none"><Button size="sm" className="w-full xs:w-auto" leftIcon={<Sparkles className="h-3.5 w-3.5 shrink-0" />}>Start interview</Button></Link>
            </div>
          </div>
        </div>
      </main>

      <Footer />

      <FeatureDrawer
        feature={detailFeature}
        stat={detailFeature ? data.featureStats?.[detailFeature.id] : null}
        activeItem={detailFeature ? activeItems.find(item => item.featureId === detailFeature.id) : null}
        dueCount={due}
        open={Boolean(detailFeature)}
        onClose={() => setDetailFeature(null)}
      />

      <GoalModal
        open={goalOpen}
        week={data.user?.weeklyGoal}
        onClose={() => setGoalOpen(false)}
        onSave={saveGoal}
        saving={savingGoal}
      />

      <Modal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} title="Keyboard shortcuts" description="Work the dashboard without reaching for the mouse." size="sm">
        <ul className="divide-y divide-[var(--glass-border)] text-sm">
          {[
            { keys: ['⌘', 'K'], label: 'Open the command palette' },
            { keys: ['N'], label: 'Start a new interview' },
            { keys: ['P'], label: 'Open practice mistakes' },
            { keys: ['/'], label: 'Search interview features' },
            { keys: ['?'], label: 'Show this help' },
            { keys: ['Esc'], label: 'Close a drawer, menu or dialog' },
          ].map(row => (
            <li key={row.label} className="flex min-h-11 flex-wrap items-center justify-between gap-3 py-2.5">
              <span className="text-ink-muted">{row.label}</span>
              <span className="flex gap-1">{row.keys.map(key => <Kbd key={key}>{key}</Kbd>)}</span>
            </li>
          ))}
        </ul>
      </Modal>
    </div>
  )
}
