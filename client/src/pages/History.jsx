import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  AlertCircle, Calendar, ChevronRight, History as HistoryIcon, Inbox,
  Layers, Loader2, PlusCircle, RefreshCw, Trophy,
} from 'lucide-react'
import AppHeader from '../components/AppHeader'
import { historyAPI, messageFrom } from '../services/api'

const FILTERS = [
  { id: '', label: 'All' },
  { id: 'evaluated', label: 'Completed' },
  { id: 'in_progress', label: 'In progress' },
  { id: 'failed', label: 'Failed' },
]

const STATUS_META = {
  evaluated:   { label: 'Completed',   cls: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400' },
  in_progress: { label: 'In progress', cls: 'bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400' },
  submitted:   { label: 'Evaluating',  cls: 'bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400' },
  failed:      { label: 'Failed',      cls: 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400' },
  configured:  { label: 'Configured',  cls: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400' },
}

const formatDate = (value) => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

const scoreTone = (score) =>
  score >= 80 ? 'text-emerald-500' : score >= 60 ? 'text-amber-500' : 'text-red-500'

const SessionLink = ({ session }) => {
  const status = STATUS_META[session.status] || STATUS_META.configured
  const destination = session.status === 'in_progress'
    ? `/test/${session.id}`
    : session.status === 'configured'
      ? '/upload'
      : `/results/${session.id}`

  return (
    <motion.div layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <Link
        to={destination}
        className="group flex items-center gap-4 p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 hover:border-primary-200 dark:hover:border-primary-800 hover:shadow-lg hover:shadow-primary-500/5 transition-all"
      >
        <div className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex flex-col items-center justify-center flex-shrink-0 border ${
          session.hasReport
            ? 'bg-gradient-to-br from-primary-50 to-violet-50 dark:from-primary-900/20 dark:to-violet-900/20 border-primary-100 dark:border-primary-900/40'
            : 'bg-slate-50 dark:bg-slate-800/60 border-slate-100 dark:border-slate-800'
        }`}>
          {session.hasReport ? (
            <>
              <span className={`text-lg sm:text-xl font-black leading-none ${scoreTone(session.score)}`}>{session.score}%</span>
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 mt-1">score</span>
            </>
          ) : (
            <span className="text-xl">{session.status === 'in_progress' ? '⏳' : session.status === 'failed' ? '💥' : '🧠'}</span>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1.5">
            <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${status.cls}`}>{status.label}</span>
            {session.badges?.length > 0 && (
              <span className="text-[10px] font-bold text-amber-500">🏅 {session.badges.length} badge{session.badges.length > 1 ? 's' : ''}</span>
            )}
          </div>
          <p className="font-bold text-slate-900 dark:text-white truncate">
            {session.stacks?.length ? session.stacks.join(' + ') : 'General interview'}
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-slate-400 dark:text-slate-500">
            <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {formatDate(session.date)}</span>
            <span className="inline-flex items-center gap-1"><Layers className="w-3.5 h-3.5" /> {session.questionCount} questions</span>
            <span className="capitalize">{session.level}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          {session.hasReport && (
            <span className="hidden sm:block text-xs font-bold text-slate-400 dark:text-slate-500">{session.totalScore}/{session.maxScore}</span>
          )}
          <ChevronRight className="w-5 h-5 text-slate-300 dark:text-slate-600 group-hover:text-primary-500 group-hover:translate-x-0.5 transition-all" />
        </div>
      </Link>
    </motion.div>
  )
}

export default function History() {
  const [filter, setFilter] = useState('')
  const [page, setPage] = useState(1)
  const [sessions, setSessions] = useState([])
  const [pagination, setPagination] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async (targetPage = 1) => {
    setError('')
    if (targetPage === 1) setLoading(true)
    else setLoadingMore(true)

    try {
      const response = await historyAPI.list({ page: targetPage, limit: 10, status: filter || undefined })
      const incoming = response.data?.sessions || []
      setSessions(previous => (targetPage === 1 ? incoming : [...previous, ...incoming]))
      setPagination(response.data?.pagination || null)
    } catch (loadError) {
      setError(messageFrom(loadError, 'Could not load your interview history. Please try again.'))
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }, [filter])

  useEffect(() => {
    setPage(1)
    load(1)
  }, [filter, load])

  const loadMore = () => {
    const next = page + 1
    setPage(next)
    load(next)
  }

  const total = pagination?.total ?? sessions.length

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors">
      <AppHeader title="History" />

      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <HistoryIcon className="w-7 h-7 text-primary-500" /> Interview history
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {total ? `${total} interview${total === 1 ? '' : 's'} saved to your account.` : 'Every interview you finish is saved here.'}
            </p>
          </div>
          <Link to="/upload" className="btn-primary text-sm py-2.5 px-4 inline-flex items-center gap-2 self-start sm:self-auto">
            <PlusCircle className="w-4 h-4" /> New interview
          </Link>
        </div>

        <div className="flex gap-1.5 p-1.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 mb-5 w-fit max-w-full overflow-x-auto">
          {FILTERS.map(item => (
            <button
              key={item.id || 'all'}
              onClick={() => setFilter(item.id)}
              className={`px-4 py-2 rounded-xl text-xs font-black whitespace-nowrap transition-all ${
                filter === item.id
                  ? 'bg-primary-600 text-white shadow-lg shadow-primary-500/20'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-3">
            {[0, 1, 2, 3].map(item => <div key={item} className="skeleton h-24 rounded-2xl" />)}
          </div>
        ) : error ? (
          <div className="card p-10 text-center">
            <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-4" />
            <h2 className="font-black text-slate-900 dark:text-white mb-1">Could not load history</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">{error}</p>
            <button onClick={() => load(1)} className="btn-primary inline-flex items-center gap-2"><RefreshCw className="w-4 h-4" /> Try again</button>
          </div>
        ) : sessions.length ? (
          <>
            <div className="space-y-3">
              {sessions.map(session => <SessionLink key={session.id} session={session} />)}
            </div>

            {pagination?.hasMore && (
              <div className="mt-6 text-center">
                <button onClick={loadMore} disabled={loadingMore} className="btn-secondary inline-flex items-center gap-2">
                  {loadingMore ? <><Loader2 className="w-4 h-4 animate-spin" /> Loading…</> : <>Load more <ChevronRight className="w-4 h-4" /></>}
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="card p-12 text-center relative overflow-hidden">
            <div className="absolute inset-0 opacity-40 bg-gradient-to-br from-primary-50 to-violet-50 dark:from-primary-900/10 dark:to-violet-900/10" />
            <div className="relative">
              {filter ? <Inbox className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto mb-4" /> : <span className="text-6xl">🗂️</span>}
              <h2 className="font-black text-slate-900 dark:text-white text-xl mt-3">
                {filter ? 'Nothing in this filter' : 'No interviews yet'}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 mb-6 max-w-sm mx-auto">
                {filter
                  ? 'Try another filter, or start a new interview to fill this view.'
                  : 'Take your first mock interview and your scores, badges and reports will show up here automatically.'}
              </p>
              <Link to="/upload" className="btn-primary inline-flex items-center gap-2"><Trophy className="w-4 h-4" /> Take your first interview</Link>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
