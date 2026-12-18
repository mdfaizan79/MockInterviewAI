import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  AlertCircle, ArrowLeftRight, Calendar, CheckCircle2, ChevronLeft, ChevronRight,
  Clock, History as HistoryIcon, Inbox, Layers, LayoutGrid, List, Loader2,
  Mic, PlusCircle, RefreshCw, Settings2, Sparkles, Trophy, X, XCircle, Zap,
} from 'lucide-react'
import AppHeader from '../components/AppHeader'
import Footer from '../components/layout/Footer'
import {
  Badge, Button, Chip, EmptyState, Modal, ProgressBar, SegmentedControl,
  Skeleton, Table, useToast,
} from '../components/ui'
import { historyAPI, followUpAPI, messageFrom } from '../services/api'
import { formatDate, scoreTone } from '../lib/formatters'
import { cx } from '../components/ui/cx'

const PAGE_SIZE = 10
const MAX_COMPARE = 3

const FILTERS = [
  { id: '', label: 'All' },
  { id: 'evaluated', label: 'Completed' },
  { id: 'in_progress', label: 'In progress' },
  { id: 'submitted', label: 'Evaluating' },
  { id: 'failed', label: 'Failed' },
  { id: 'configured', label: 'Configured' },
]

// Voice/follow-up sessions only have two practical states.
const VOICE_FILTERS = [
  { id: '', label: 'All' },
  { id: 'evaluated', label: 'Completed' },
  { id: 'in_progress', label: 'In progress' },
]

const STATUS_META = {
  evaluated: { label: 'Completed', tone: 'lime', icon: CheckCircle2 },
  in_progress: { label: 'In progress', tone: 'cyan', icon: Clock },
  submitted: { label: 'Evaluating', tone: 'amber', icon: Loader2, spin: true },
  failed: { label: 'Failed', tone: 'rose', icon: XCircle },
  configured: { label: 'Configured', tone: 'neutral', icon: Settings2 },
}

const TONE_TEXT = {
  lime: 'text-lime-300',
  cyan: 'text-cyan-300',
  amber: 'text-amber-300',
  rose: 'text-rose-300',
}

const destinationFor = (session) => {
  if (session.voice) return `/voice-interview/${session.id}`
  if (session.status === 'in_progress') return `/test/${session.id}`
  if (session.status === 'configured') return '/upload'
  return `/results/${session.id}`
}

/** Voice/follow-up list rows are normalised into the standard history shape. */
const normalizeVoiceSession = (session) => ({
  ...session,
  voice: true,
  status: session.status === 'completed'
    ? 'evaluated'
    : session.status === 'in_progress' ? 'in_progress' : session.status,
  stacks: session.technologies?.length ? session.technologies : (session.stacks || []),
  hasReport: session.status === 'completed',
})

function StatusBadge({ status }) {
  const meta = STATUS_META[status] || STATUS_META.configured
  return (
    <Badge tone={meta.tone} icon={meta.icon} className={meta.spin ? '[&_svg]:animate-spin' : ''}>
      {meta.label}
    </Badge>
  )
}

function ScoreBlock({ session, size = 'md' }) {
  const tone = scoreTone(session.score)
  const hasScore = session.hasReport && session.score != null
  return (
    <div
      className={cx(
        'flex shrink-0 flex-col items-center justify-center rounded-2xl border text-center',
        size === 'lg' ? 'h-16 w-16' : 'h-14 w-14',
        hasScore
          ? 'border-violet-400/20 bg-[linear-gradient(150deg,rgba(124,92,255,.18),rgba(34,211,238,.06))]'
          : 'border-white/[0.07] bg-white/[0.03]',
      )}
    >
      {hasScore ? (
        <>
          <span className={cx('font-display font-semibold leading-none', size === 'lg' ? 'text-xl' : 'text-lg', TONE_TEXT[tone])}>
            {session.score}%
          </span>
          <span className="mt-1 text-[9px] font-bold uppercase tracking-[0.12em] text-ink-muted">score</span>
        </>
      ) : session.status === 'in_progress' ? (
        <Clock className="h-5 w-5 text-cyan-300" aria-hidden />
      ) : session.status === 'failed' ? (
        <XCircle className="h-5 w-5 text-rose-300" aria-hidden />
      ) : session.status === 'submitted' ? (
        <Loader2 className="h-5 w-5 animate-spin text-amber-300" aria-hidden />
      ) : (
        <HistoryIcon className="h-5 w-5 text-ink-muted" aria-hidden />
      )}
    </div>
  )
}

function RecentCard({ session, compareMode, selected, onToggleSelect, index = 0 }) {
  const reduce = useReducedMotion()
  const canCompare = !session.voice && session.status === 'evaluated' && session.hasReport
  const active = selected.includes(session.id)
  const destination = destinationFor(session)
  const tone = scoreTone(session.score)

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduce ? 0 : 0.35, delay: reduce ? 0 : Math.min(index * 0.04, 0.3), ease: [0.16, 1, 0.3, 1] }}
      className={cx(
        'group relative overflow-hidden rounded-2xl border bg-white/[0.02] transition-colors',
        active ? 'border-violet-400/50 bg-violet-400/[0.06]' : 'border-white/[0.07] hover:border-violet-400/30 hover:bg-white/[0.04]',
      )}
    >
      <Link to={destination} className={cx(
        'flex min-w-0 items-center gap-3 p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)] sm:gap-4 sm:p-5',
        compareMode && canCompare && 'pr-14',
      )}>
        <ScoreBlock session={session} />

        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex min-w-0 flex-wrap items-center gap-1.5">
            <StatusBadge status={session.status} />
            {session.voice && <Badge tone="cyan" icon={Mic}>Voice</Badge>}
            {session.badges?.length > 0 && (
              <Badge tone="amber" icon={Trophy}>{session.badges.length}</Badge>
            )}
          </div>
          <p className="break-words-safe font-display text-sm font-semibold text-ink sm:text-base">
            {session.stacks?.length ? session.stacks.join(' + ') : 'General interview'}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-muted">
            <span className="inline-flex items-center gap-1"><Calendar className="h-3 w-3" aria-hidden /> {formatDate(session.date)}</span>
            <span className="inline-flex items-center gap-1"><Layers className="h-3 w-3" aria-hidden /> {session.questionCount} questions</span>
            <span className="capitalize">{session.level} level</span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {session.hasReport && (
            <span className="hidden font-mono text-xs font-semibold text-ink-muted sm:block">
              {session.totalScore}/{session.maxScore}
            </span>
          )}
          <ChevronRight className="h-5 w-5 text-ink-muted transition group-hover:translate-x-0.5 group-hover:text-violet-300" aria-hidden />
        </div>
      </Link>

      {compareMode && canCompare && (
        <button
          type="button"
          onClick={() => onToggleSelect(session.id)}
          aria-pressed={active}
          aria-label={`${active ? 'Remove' : 'Add'} ${session.stacks?.join(' + ') || 'interview'} ${active ? 'from' : 'to'} comparison`}
          className={cx(
            'absolute right-1.5 top-1.5 flex h-11 w-11 items-center justify-center rounded-xl border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
            active
              ? 'border-violet-400/60 bg-violet-400/25 text-violet-100'
              : 'border-white/15 bg-[#0b1220]/80 text-ink-muted backdrop-blur hover:border-violet-400/40 hover:text-ink',
          )}
        >
          {active ? <CheckCircle2 className="h-4 w-4" aria-hidden /> : <PlusCircle className="h-4 w-4" aria-hidden />}
        </button>
      )}

      {!compareMode && session.hasReport && (
        <span className={cx('pointer-events-none absolute inset-x-0 bottom-0 h-0.5 opacity-70', `bg-gradient-to-r`, tone === 'lime' ? 'from-lime-400/0 via-lime-400/70 to-lime-400/0' : tone === 'cyan' ? 'from-cyan-400/0 via-cyan-400/70 to-cyan-400/0' : tone === 'amber' ? 'from-amber-400/0 via-amber-400/70 to-amber-400/0' : 'from-rose-400/0 via-rose-400/70 to-rose-400/0')} aria-hidden />
      )}
    </motion.div>
  )
}

function Pagination({ pagination, page, onPage }) {
  if (!pagination || pagination.pages <= 1) return null
  const pages = pagination.pages
  const start = Math.max(1, Math.min(page - 2, pages - 4))
  const end = Math.min(pages, start + 4)
  const numbers = []
  for (let index = start; index <= end; index += 1) numbers.push(index)

  return (
    <nav className="mt-6 flex flex-wrap items-center justify-center gap-1.5" aria-label="History pages">
      <button
        type="button"
        onClick={() => onPage(page - 1)}
        disabled={page <= 1}
        className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] px-3 text-xs font-semibold text-ink-muted transition hover:text-ink disabled:pointer-events-none disabled:opacity-40"
      >
        <ChevronLeft className="h-3.5 w-3.5" aria-hidden /> Prev
      </button>
      {start > 1 && (
        <>
          <button type="button" onClick={() => onPage(1)} className="h-11 w-11 rounded-xl border border-white/10 bg-white/[0.03] text-xs font-semibold text-ink-muted transition hover:text-ink">1</button>
          {start > 2 && <span className="px-1 text-xs text-ink-muted" aria-hidden>…</span>}
        </>
      )}
      {numbers.map(number => (
        <button
          key={number}
          type="button"
          onClick={() => onPage(number)}
          aria-current={number === page ? 'page' : undefined}
          className={cx(
            'h-11 w-11 rounded-xl border text-xs font-semibold transition',
            number === page
              ? 'border-violet-400/50 bg-violet-400/15 text-ink'
              : 'border-white/10 bg-white/[0.03] text-ink-muted hover:text-ink',
          )}
        >
          {number}
        </button>
      ))}
      {end < pages && (
        <>
          {end < pages - 1 && <span className="px-1 text-xs text-ink-muted" aria-hidden>…</span>}
          <button type="button" onClick={() => onPage(pages)} className="h-11 w-11 rounded-xl border border-white/10 bg-white/[0.03] text-xs font-semibold text-ink-muted transition hover:text-ink">{pages}</button>
        </>
      )}
      <button
        type="button"
        onClick={() => onPage(page + 1)}
        disabled={page >= pages}
        className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] px-3 text-xs font-semibold text-ink-muted transition hover:text-ink disabled:pointer-events-none disabled:opacity-40"
      >
        Next <ChevronRight className="h-3.5 w-3.5" aria-hidden />
      </button>
    </nav>
  )
}

function CompareCard({ session, best }) {
  const tone = scoreTone(session.score)
  const isBest = best != null && session.score === best && session.hasReport

  return (
    <div className={cx('relative min-w-0 overflow-hidden rounded-2xl border p-4', isBest ? 'border-amber-400/35 bg-amber-400/[0.05]' : 'border-white/[0.07] bg-white/[0.02]')}>
      {isBest && (
        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em] text-amber-300">
          <Trophy className="h-2.5 w-2.5" aria-hidden /> Best
        </span>
      )}
      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">{formatDate(session.date)}</p>
      <p className="mt-1 break-words-safe font-display text-sm font-semibold text-ink">{session.stacks?.join(' + ') || 'Interview'}</p>

      <p className={cx('mt-3 font-display text-4xl font-semibold leading-none', TONE_TEXT[tone])}>{session.score}%</p>
      <p className="mt-1 font-mono text-[11px] text-ink-muted">{session.totalScore}/{session.maxScore} correct</p>
      <ProgressBar value={Number(session.score) || 0} tone={tone} size="sm" className="mt-3" label={`${session.stacks?.join(' + ') || 'Interview'} score`} />

      <dl className="mt-4 space-y-2 text-xs">
        {[
          ['Level', <span key="level" className="capitalize text-ink">{session.level}</span>],
          ['Questions', <span key="q" className="font-mono text-ink">{session.questionCount}</span>],
          ['Badges', <span key="b" className="font-mono text-ink">{session.badges?.length || 0}</span>],
          ['Status', <StatusBadge key="s" status={session.status} />],
        ].map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-2 border-t border-white/[0.06] pt-2 first:border-0 first:pt-0">
            <dt className="shrink-0 text-ink-muted">{label}</dt>
            <dd className="min-w-0 break-words-safe text-right font-semibold text-ink">{value}</dd>
          </div>
        ))}
      </dl>

      <Link
        to={`/results/${session.id}`}
        className="mt-4 inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-violet-300 transition hover:text-violet-200"
      >
        Open report <ChevronRight className="h-3 w-3 shrink-0" aria-hidden />
      </Link>
    </div>
  )
}

export default function History() {
  const reduce = useReducedMotion()
  const toast = useToast()
  const navigate = useNavigate()

  const [mode, setMode] = useState('standard')
  const [filter, setFilter] = useState('')
  const [page, setPage] = useState(1)
  const [view, setView] = useState('cards')
  const [sessions, setSessions] = useState([])
  const [pagination, setPagination] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [compareMode, setCompareMode] = useState(false)
  const [selected, setSelected] = useState([])
  const [compareOpen, setCompareOpen] = useState(false)
  const requestRef = useRef(0)

  const activeFilters = mode === 'voice' ? VOICE_FILTERS : FILTERS

  const fetchPage = useCallback(async (targetPage) => {
    const requestId = ++requestRef.current
    setLoading(true)
    setError('')
    try {
      if (mode === 'voice') {
        // "Completed" in the standard history maps to the follow-up status.
        const status = filter === 'evaluated' ? 'completed' : (filter || undefined)
        const response = await followUpAPI.list({
          page: targetPage,
          limit: PAGE_SIZE,
          status,
        })
        if (requestId !== requestRef.current) return
        setSessions((response.data?.sessions || []).map(normalizeVoiceSession))
        setPagination(response.data?.pagination || null)
      } else {
        const response = await historyAPI.list({
          page: targetPage,
          limit: PAGE_SIZE,
          status: filter || undefined,
        })
        if (requestId !== requestRef.current) return
        setSessions(response.data?.sessions || [])
        setPagination(response.data?.pagination || null)
      }
    } catch (loadError) {
      if (requestId !== requestRef.current) return
      setError(messageFrom(loadError, 'Could not load your interview history. Please try again.'))
    } finally {
      if (requestId === requestRef.current) setLoading(false)
    }
  }, [filter, mode])

  useEffect(() => {
    setPage(1)
    setSelected([])
    setCompareMode(false)
    fetchPage(1)
  }, [fetchPage])

  const selectedSessions = useMemo(
    () => sessions.filter(session => selected.includes(session.id)),
    [sessions, selected],
  )

  const bestSelected = useMemo(
    () => (selectedSessions.length ? Math.max(...selectedSessions.map(session => Number(session.score) || 0)) : null),
    [selectedSessions],
  )

  const total = pagination?.total ?? sessions.length
  const filterLabel = activeFilters.find(item => item.id === filter)?.label || 'All'

  const goToPage = (target) => {
    const pages = pagination?.pages || 1
    const next = Math.min(Math.max(1, target), pages)
    if (next === page) return
    setPage(next)
    setSelected([])
    fetchPage(next)
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
  }

  const changeFilter = (next) => {
    if (next === filter) return
    setFilter(next)
    setSelected([])
  }

  const changeMode = (next) => {
    if (next === mode) return
    setMode(next)
    setFilter('')
    setSelected([])
    setCompareMode(false)
  }

  const toggleSelect = (id) => {
    if (selected.includes(id)) {
      setSelected(selected.filter(item => item !== id))
      return
    }
    if (selected.length >= MAX_COMPARE) {
      toast.warning(`You can compare up to ${MAX_COMPARE} interviews at once.`)
      return
    }
    setSelected([...selected, id])
  }

  const openCompare = () => {
    if (selectedSessions.length < 2) {
      toast.info('Select at least two completed interviews to compare.')
      return
    }
    setCompareOpen(true)
  }

  const exitCompare = () => {
    setCompareMode(false)
    setSelected([])
  }

  return (
    <div className="min-h-dvh">
      <AppHeader />

      <main className={cx(
        'mx-auto max-w-6xl px-4 pt-6 sm:pt-10',
        compareMode
          ? 'pb-[calc(11rem+env(safe-area-inset-bottom))] lg:pb-28'
          : 'pb-[calc(7rem+env(safe-area-inset-bottom))] lg:pb-20',
      )}>
        <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-1.5 break-words-safe text-[10px] font-bold uppercase tracking-[0.18em] text-violet-300">
              <HistoryIcon className="h-3.5 w-3.5 shrink-0" aria-hidden /> Your archive
            </p>
            <h1 className="mt-1 break-words-safe font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Interview history</h1>
            <p className="mt-1.5 break-words-safe text-sm text-ink-muted">
              {total
                ? `${total} ${filter === '' ? '' : filterLabel.toLowerCase()} ${mode === 'voice' ? 'voice ' : ''}interview${total === 1 ? '' : 's'} saved to your account.`
                : mode === 'voice'
                  ? 'Voice interviews you finish are saved here.'
                  : 'Every interview you finish is saved here.'}
            </p>
          </div>
          <div className="flex min-w-0 flex-col items-stretch gap-2 sm:items-end">
            <div className="w-full min-w-0 sm:w-auto">
              <SegmentedControl
                options={[
                  { id: 'standard', label: 'Standard' },
                  { id: 'voice', label: 'Voice', icon: Mic },
                ]}
                value={mode}
                onChange={changeMode}
                label="History type"
                size="sm"
              />
            </div>
            <Button onClick={() => navigate(mode === 'voice' ? '/voice-interview' : '/upload')} className="w-full sm:w-auto">
              <PlusCircle className="h-4 w-4 shrink-0" aria-hidden /> {mode === 'voice' ? 'New voice interview' : 'New interview'}
            </Button>
          </div>
        </div>

        {/* Toolbar */}
        <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" role="group" aria-label="Filter by status">
            {activeFilters.map(item => (
              <Chip
                key={item.id || 'all'}
                selected={filter === item.id}
                onClick={() => changeFilter(item.id)}
                className="shrink-0"
              >
                {item.label}
              </Chip>
            ))}
          </div>

          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {mode === 'standard' && (
              <button
                type="button"
                onClick={() => {
                  if (compareMode) exitCompare()
                  else setCompareMode(true)
                }}
                aria-pressed={compareMode}
                className={cx(
                  'inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
                  compareMode
                    ? 'border-violet-400/50 bg-violet-400/15 text-ink'
                    : 'border-white/10 bg-white/[0.03] text-ink-muted hover:text-ink',
                )}
              >
                <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden /> Compare
              </button>
            )}

            <div className="min-w-0 flex-1 basis-full xs:basis-auto xs:min-w-[15rem]">
              <SegmentedControl
                options={[
                  { id: 'cards', label: 'Cards', icon: LayoutGrid },
                  { id: 'table', label: 'Table', icon: List },
                ]}
                value={view}
                onChange={setView}
                label="History view"
                size="sm"
              />
            </div>
          </div>
        </div>

        {compareMode && (
          <div className="mt-3 flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-2xl border border-violet-400/20 bg-violet-400/[0.05] px-3 py-2 text-[11px]">
            <p className="flex min-w-0 items-start gap-1.5 break-words-safe font-medium text-ink-muted">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-300" aria-hidden />
              <span className="min-w-0 break-words-safe">Select up to {MAX_COMPARE} completed interviews to compare side by side.</span>
            </p>
            <span className="shrink-0 font-mono font-bold text-violet-200">{selected.length}/{MAX_COMPARE}</span>
          </div>
        )}

        {/* Content */}
        <div className="mt-4">
          {loading ? (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2" aria-busy="true" aria-label="Loading history">
              {Array.from({ length: 6 }, (_, index) => <Skeleton key={index} className="h-24 rounded-2xl" />)}
            </div>
          ) : error ? (
            <div className="card min-w-0 p-6 text-center xs:p-10">
              <AlertCircle className="mx-auto mb-4 h-10 w-10 text-rose-300" aria-hidden />
              <h2 className="break-words-safe font-display text-lg font-semibold text-ink">Could not load history</h2>
              <p className="mt-1 break-words-safe text-sm text-ink-muted">{error}</p>
              <Button className="mt-5" onClick={() => fetchPage(page)}>
                <RefreshCw className="h-4 w-4 shrink-0" aria-hidden /> Try again
              </Button>
            </div>
          ) : sessions.length ? (
            <>
              {view === 'cards' ? (
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                  {sessions.map((session, index) => (
                    <RecentCard
                      key={session.id}
                      session={session}
                      index={index}
                      compareMode={compareMode}
                      selected={selected}
                      onToggleSelect={toggleSelect}
                    />
                  ))}
                </div>
              ) : (
                <Table
                  caption="Interview history"
                  columns={[
                    ...(compareMode ? [{
                      key: 'select',
                      header: '',
                      render: session => (session.status === 'evaluated' && session.hasReport && !session.voice ? (
                        <button
                          type="button"
                          onClick={(event) => { event.stopPropagation(); toggleSelect(session.id) }}
                          aria-pressed={selected.includes(session.id)}
                          aria-label={`${selected.includes(session.id) ? 'Remove' : 'Add'} interview ${selected.includes(session.id) ? 'from' : 'to'} comparison`}
                          className={cx(
                            'flex h-11 w-11 items-center justify-center rounded-xl border transition',
                            selected.includes(session.id) ? 'border-violet-400/60 bg-violet-400/25 text-violet-100' : 'border-white/20 text-transparent hover:border-violet-400/40',
                          )}
                        >
                          <CheckCircle2 className="h-4 w-4" aria-hidden />
                        </button>
                      ) : null),
                    }] : []),
                    {
                      key: 'interview',
                      header: 'Interview',
                      render: session => (
                        <div className="min-w-0">
                          <p className="flex items-start gap-1.5 break-words-safe font-medium text-ink">
                            <span className="min-w-0 break-words-safe">{session.stacks?.length ? session.stacks.join(' + ') : 'General interview'}</span>
                            {session.voice && <Mic className="mt-0.5 h-3 w-3 shrink-0 text-cyan-300" aria-label="Voice interview" />}
                          </p>
                          <p className="mt-0.5 break-words-safe text-[11px] capitalize text-ink-muted">{session.level} level · {session.questionCount} questions</p>
                        </div>
                      ),
                    },
                    {
                      key: 'date',
                      header: 'Date',
                      render: session => <span className="whitespace-nowrap text-ink-muted">{formatDate(session.date)}</span>,
                    },
                    {
                      key: 'status',
                      header: 'Status',
                      render: session => <StatusBadge status={session.status} />,
                    },
                    {
                      key: 'score',
                      header: 'Score',
                      align: 'right',
                      render: session => (
                        session.hasReport && session.score != null
                          ? <span className={cx('font-mono font-bold', TONE_TEXT[scoreTone(session.score)])}>{session.score}%</span>
                          : <span className="text-ink-muted">—</span>
                      ),
                    },
                    {
                      key: 'open',
                      header: '',
                      align: 'right',
                      render: session => (
                        <Link
                          to={destinationFor(session)}
                          onClick={event => event.stopPropagation()}
                          className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-violet-300 transition hover:text-violet-200"
                        >
                          Open <ChevronRight className="h-3 w-3 shrink-0" aria-hidden />
                        </Link>
                      ),
                    },
                  ]}
                  rows={sessions}
                  getRowKey={session => session.id}
                  onRowClick={session => navigate(destinationFor(session))}
                />
              )}

              <Pagination pagination={pagination} page={page} onPage={goToPage} />
            </>
          ) : (
            <div className="card relative min-w-0 overflow-hidden p-4">
              <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(124,92,255,.12),transparent_70%)]" />
              <EmptyState
                icon={filter ? Inbox : HistoryIcon}
                title={filter ? 'Nothing in this filter' : (mode === 'voice' ? 'No voice interviews yet' : 'No interviews yet')}
                description={filter
                  ? 'Try another filter, or start a new interview to fill this view.'
                  : mode === 'voice'
                    ? 'Start a voice interview, speak your answers, and your report will appear here.'
                    : 'Take your first mock interview and your scores, badges and reports will appear here automatically.'}
                action={<Button onClick={() => navigate(mode === 'voice' ? '/voice-interview' : '/upload')}><Zap className="h-4 w-4" /> {mode === 'voice' ? 'Start a voice interview' : 'Take your first interview'}</Button>}
                className="border-0 py-12"
              />
            </div>
          )}
        </div>
      </main>

      {/* Keep the footer out of the loading layout so async session data cannot shift it. */}
      {!loading && <Footer />}

      {/* Compare tray */}
      {compareMode && (
        <div className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-40 px-3 pb-2 lg:bottom-0 lg:pb-5">
          <div className="glass-strong mx-auto flex max-w-xl flex-wrap items-center gap-2 rounded-2xl border border-[var(--violet)]/25 px-3 py-2.5 shadow-[0_20px_60px_-20px_rgba(124,92,255,.6)] sm:flex-nowrap sm:gap-3 sm:px-4">
            <div className="flex min-w-0 flex-1 basis-full items-center gap-2 sm:basis-auto">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-violet-400/30 bg-violet-400/15 font-mono text-xs font-bold text-violet-200">
                {selected.length}
              </span>
              <p className="min-w-0 break-words-safe text-[11px] font-medium text-ink-muted">
                {selected.length < 2 ? 'Pick at least 2 to compare' : `${selected.length} interviews selected`}
              </p>
            </div>
            <div className="flex min-w-0 flex-1 items-center gap-2 sm:flex-none">
              <Button size="sm" variant="ghost" onClick={exitCompare} className="min-h-11 flex-1 sm:flex-none">
                <X className="h-3.5 w-3.5 shrink-0" aria-hidden /> Cancel
              </Button>
              <Button size="sm" onClick={openCompare} disabled={selected.length < 2} className="min-h-11 flex-1 sm:flex-none">
                <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" aria-hidden /> Compare
              </Button>
            </div>
          </div>
        </div>
      )}

      <Modal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        title="Compare interviews"
        description="Stack your completed rounds side by side to spot the trend."
        size="xl"
        footer={<Button onClick={() => setCompareOpen(false)}>Close</Button>}
      >
        {selectedSessions.length >= 2 ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {selectedSessions.map(session => (
              <CompareCard key={session.id} session={session} best={bestSelected} />
            ))}
          </div>
        ) : (
          <p className="break-words-safe rounded-2xl border border-dashed border-white/10 px-4 py-10 text-center text-sm text-ink-muted">
            Select at least two completed interviews to compare.
          </p>
        )}
      </Modal>
    </div>
  )
}
