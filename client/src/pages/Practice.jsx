import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  AlertCircle, BookOpen, CalendarClock, CheckCircle2, Clock, Filter,
  Flame, GraduationCap, Loader2, RefreshCw, RotateCcw, Sparkles, Target, XCircle,
} from 'lucide-react'
import AppHeader from '../components/AppHeader'
import Button from '../components/Button'
import { useBackClose } from '../hooks/useBackClose'
import { lockScroll, unlockScroll } from '../lib/scrollLock'
import { practiceAPI, messageFrom } from '../services/api'

const STATUS_TABS = [
  { id: 'due', label: 'Due today' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'learned', label: 'Learned' },
  { id: 'all', label: 'All' },
]

const difficultyTone = {
  easy: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300',
  medium: 'bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-300',
  hard: 'bg-rose-50 text-rose-700 dark:bg-rose-900/20 dark:text-rose-300',
}

function formatDate(value) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

function Skeleton() {
  return (
    <div className="card p-5 animate-pulse">
      <div className="h-4 w-24 bg-slate-200 dark:bg-slate-800 rounded mb-3" />
      <div className="h-5 w-3/4 bg-slate-200 dark:bg-slate-800 rounded mb-2" />
      <div className="h-4 w-full bg-slate-100 dark:bg-slate-800/70 rounded" />
    </div>
  )
}

export default function Practice() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [items, setItems] = useState([])
  const [counts, setCounts] = useState({ due: 0, upcoming: 0, learned: 0, total: 0 })
  const [filtersMeta, setFiltersMeta] = useState({ techs: [], difficulties: [] })
  const [today, setToday] = useState('')
  const [tab, setTab] = useState('due')
  const [tech, setTech] = useState('')
  const [difficulty, setDifficulty] = useState('')

  // review state
  const [active, setActive] = useState(null) // item being reviewed
  const [answer, setAnswer] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [reviewError, setReviewError] = useState('')
  const [reviewResult, setReviewResult] = useState(null) // {correct, explanation, item}

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const params = {}
      if (tech) params.tech = tech
      if (difficulty) params.difficulty = difficulty
      if (tab !== 'all') params.status = tab
      const { data } = await practiceAPI.list(params)
      setItems(data.items || [])
      setCounts(data.counts || { due: 0, upcoming: 0, learned: 0, total: 0 })
      setFiltersMeta(data.filters || { techs: [], difficulties: [] })
      setToday(data.today || '')
    } catch (e) {
      setError(messageFrom(e, 'Could not load your practice mistakes.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [tab, tech, difficulty]) // eslint-disable-line react-hooks/exhaustive-deps

  const visibleCounts = useMemo(() => counts, [counts])

  const openReview = (item) => {
    setActive(item)
    setAnswer('')
    setReviewError('')
    setReviewResult(null)
  }

  const closeReview = () => {
    setActive(null)
    setAnswer('')
    setReviewError('')
    setReviewResult(null)
  }

  useBackClose(Boolean(active), closeReview)

  useEffect(() => {
    if (!active) return undefined
    lockScroll()
    const onKeyDown = (event) => {
      if (event.key === 'Escape') closeReview()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      unlockScroll()
    }
  }, [active]) // eslint-disable-line react-hooks/exhaustive-deps

  const submitReview = async () => {
    if (!active) return
    if (!String(answer).trim()) { setReviewError('Please answer the question before checking it.'); return }
    setSubmitting(true)
    setReviewError('')
    try {
      const { data } = await practiceAPI.review(active.id, answer)
      setReviewResult(data)
      // refresh list in background
      load()
    } catch (e) {
      setReviewError(messageFrom(e, 'Could not submit your answer.'))
    } finally {
      setSubmitting(false)
    }
  }

  const setOptionAnswer = (opt) => {
    // store the option letter/value; backend handles normalization
    const letter = String(opt).match(/^([A-D])\)/)?.[1]
    setAnswer(letter || opt)
  }

  const activeOptionSelected = (opt) => {
    const letter = String(opt).match(/^([A-D])\)/)?.[1]
    return letter ? answer === letter : answer === opt
  }

  return (
    <div className="min-h-dvh bg-[#f7f7fb] dark:bg-[#0a0d1a] text-slate-900 dark:text-slate-100">
      <AppHeader title="Practice My Mistakes" />
      <main className="mx-auto max-w-6xl px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-6 sm:pt-10 lg:pb-12">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <div className="mb-3 inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border border-indigo-200/60 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:border-indigo-400/20 dark:bg-indigo-500/10 dark:text-indigo-300">
              <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden /> Spaced review
            </div>
            <h1 className="break-words-safe font-display text-2xl font-bold tracking-tight xs:text-3xl sm:text-4xl">Practice My Mistakes</h1>
            <p className="mt-2 max-w-2xl break-words-safe text-slate-600 dark:text-slate-400">
              Wrong, unanswered, and flagged questions come back here automatically. Review them on a schedule so they actually stick.
            </p>
            {today && <p className="mt-2 break-words-safe text-xs text-slate-400 dark:text-slate-500">Today (Asia/Kolkata): <span className="font-medium text-slate-600 dark:text-slate-300">{today}</span></p>}
          </div>
          <button onClick={load} className="btn-secondary inline-flex min-h-11 shrink-0 items-center justify-center gap-2 self-start">
            <RefreshCw className={`h-4 w-4 shrink-0 ${loading ? 'animate-spin motion-reduce:animate-none' : ''}`} aria-hidden /> Refresh
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <SummaryCard icon={<Flame className="w-5 h-5" />} label="Due today" value={visibleCounts.due} tone="text-amber-600 dark:text-amber-300" bg="bg-amber-50 dark:bg-amber-500/10" active={tab==='due'} onClick={() => setTab('due')} />
          <SummaryCard icon={<CalendarClock className="w-5 h-5" />} label="Upcoming" value={visibleCounts.upcoming} tone="text-indigo-600 dark:text-indigo-300" bg="bg-indigo-50 dark:bg-indigo-500/10" active={tab==='upcoming'} onClick={() => setTab('upcoming')} />
          <SummaryCard icon={<GraduationCap className="w-5 h-5" />} label="Learned" value={visibleCounts.learned} tone="text-emerald-600 dark:text-emerald-300" bg="bg-emerald-50 dark:bg-emerald-500/10" active={tab==='learned'} onClick={() => setTab('learned')} />
        </div>

        <div className="card mb-6 p-4 sm:p-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="flex min-w-0 flex-wrap gap-2">
              {STATUS_TABS.map(t => (
                <button key={t.id} onClick={() => setTab(t.id)}
                  className={`min-h-11 rounded-xl border px-4 py-2 text-sm font-semibold transition-all ${tab === t.id ? 'border-indigo-600 bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' : 'border-slate-200 bg-white/70 text-slate-600 hover:border-indigo-300/60 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300'}`}>
                  {t.label}
                </button>
              ))}
            </div>
            <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap">
              <label className="flex min-w-0 items-center gap-2 text-sm">
                <Filter className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                <span className="sr-only">Technology</span>
                <select value={tech} onChange={e => setTech(e.target.value)} className="input-field min-w-0 py-2.5 sm:w-auto sm:min-w-[160px]">
                  <option value="">All technologies</option>
                  {filtersMeta.techs.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </label>
              <select value={difficulty} onChange={e => setDifficulty(e.target.value)} aria-label="Difficulty" className="input-field min-w-0 py-2.5 sm:w-auto sm:min-w-[150px]">
                <option value="">All difficulties</option>
                {(filtersMeta.difficulties.length ? filtersMeta.difficulties : ['easy','medium','hard']).map(d => <option key={d} value={d}>{d[0].toUpperCase()+d.slice(1)}</option>)}
              </select>
            </div>
          </div>
        </div>

        {error && (
          <div className="card mb-6 flex min-w-0 items-start gap-3 break-words-safe border-red-200 bg-red-50/80 p-4 text-red-700 dark:border-red-900/40 dark:bg-red-900/10 dark:text-red-300 xs:p-5" role="alert">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
            <div className="min-w-0 break-words-safe">
              <p className="font-semibold">Could not load practice items</p>
              <p className="mt-1 break-words-safe text-sm">{error}</p>
            </div>
          </div>
        )}

        {loading ? (
          <div className="grid gap-4">{[1,2,3].map(i => <Skeleton key={i} />)}</div>
        ) : items.length === 0 ? (
          <div className="card p-6 text-center xs:p-10">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">
              <Sparkles className="h-8 w-8" aria-hidden />
            </div>
            <h2 className="mb-2 break-words-safe font-display text-xl font-bold">
              {tab === 'due' ? 'No mistakes due today' : tab === 'learned' ? 'No learned questions yet' : tab === 'upcoming' ? 'No upcoming reviews' : 'No practice mistakes yet'}
            </h2>
            <p className="mx-auto mb-6 max-w-md break-words-safe text-slate-600 dark:text-slate-400">
              {tab === 'due'
                ? 'You are all caught up. Finish a test or come back on your next review day.'
                : 'When you submit a test, wrong, unanswered, and flagged questions will appear here automatically.'}
            </p>
            <Link to="/upload" className="btn-primary inline-flex min-h-11 items-center justify-center gap-2"><Target className="h-4 w-4 shrink-0" aria-hidden /> Take a new test</Link>
          </div>
        ) : (
          <div className="grid gap-4">
            {items.map((item) => (
              <motion.div key={item.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card min-w-0 p-4 xs:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                      <span className="max-w-full break-words-safe rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-white/[0.06] dark:text-slate-300">{item.tech || 'General'}</span>
                      <span className={`max-w-full break-words-safe rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${difficultyTone[item.difficulty] || difficultyTone.medium}`}>{item.difficulty || 'medium'}</span>
                      {item.status === 'learned' ? (
                        <span className="max-w-full break-words-safe rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300">{item.refresherDue ? 'Learned · refresher due' : 'Learned'}</span>
                      ) : item.isDue ? (
                        <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-900/20 dark:text-amber-300">Due now</span>
                      ) : (
                        <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-900/20 dark:text-indigo-300">Upcoming</span>
                      )}
                      {item.wasFlagged && <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700 dark:bg-violet-900/20 dark:text-violet-300">Flagged</span>}
                      {item.wasUnanswered && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">Unanswered</span>}
                    </div>
                    <p className="break-words-safe font-semibold leading-relaxed text-slate-900 dark:text-white">{item.question}</p>
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1 break-words-safe"><Clock className="h-3.5 w-3.5 shrink-0" aria-hidden /> Due: {item.dueDate}</span>
                      <span>Correct streak: {item.correctStreak || 0}</span>
                      {item.lastResult && <span>Last: {item.lastResult === 'correct' ? '✅ Correct' : '❌ Wrong'}</span>}
                    </div>
                  </div>
                  <div className="w-full flex-shrink-0 sm:w-auto">
                    <Button onClick={() => openReview(item)} variant={item.isDue ? 'primary' : 'secondary'} className="w-full sm:w-auto">
                      <BookOpen className="h-4 w-4 shrink-0" aria-hidden /> {item.status === 'learned' ? 'Review again' : 'Practice'}
                    </Button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </main>

      <AnimatePresence>
        {active && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center overflow-hidden bg-slate-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={(e) => { if (e.target === e.currentTarget) closeReview() }}>
            <motion.div initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10 }}
              role="dialog" aria-modal="true" aria-labelledby="practice-review-title"
              className="max-h-[90dvh] w-full max-w-full overflow-y-auto overscroll-contain rounded-t-3xl border border-slate-200/80 bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl dark:border-white/10 dark:bg-[#12162a] xs:p-5 sm:my-6 sm:max-h-[calc(100dvh-3rem)] sm:max-w-3xl sm:rounded-3xl sm:p-7">
              <div className="mb-5 flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <span className="max-w-full break-words-safe rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-white/[0.06] dark:text-slate-300">{active.tech || 'General'}</span>
                    <span className={`max-w-full break-words-safe rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${difficultyTone[active.difficulty] || difficultyTone.medium}`}>{active.difficulty || 'medium'}</span>
                    <span className="break-words-safe text-xs text-slate-400">Due {active.dueDate} (Asia/Kolkata)</span>
                  </div>
                  <h2 id="practice-review-title" className="break-words-safe font-display text-lg font-bold leading-snug text-slate-900 dark:text-white xs:text-xl sm:text-2xl">{active.question}</h2>
                </div>
                <button type="button" onClick={closeReview} className="btn-icon shrink-0" aria-label="Close"><XCircle className="h-5 w-5" aria-hidden /></button>
              </div>

              {!reviewResult ? (
                <div className="space-y-4">
                  {(active.type === 'mcq' || active.type === 'code_output' || active.type === 'true_false') && Array.isArray(active.options) && active.options.length > 0 ? (
                    <div className="space-y-2">
                      {active.options.map((opt, i) => {
                        const selected = activeOptionSelected(opt)
                        return (
                          <button key={i} type="button" onClick={() => setOptionAnswer(opt)}
                            className={`flex min-h-11 w-full items-start break-words-safe rounded-2xl border p-4 text-left transition-all ${selected ? 'border-indigo-400 bg-indigo-50 text-indigo-900 shadow-sm dark:bg-indigo-500/10 dark:text-indigo-100' : 'border-slate-200 bg-slate-50/70 hover:border-indigo-300/60 dark:border-white/10 dark:bg-white/[0.03]'}`}>
                            <span className="min-w-0 break-words-safe text-base">{opt}</span>
                          </button>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="min-w-0">
                      <label htmlFor="practice-answer" className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200">Your answer</label>
                      <textarea id="practice-answer" value={answer} onChange={e => setAnswer(e.target.value)} rows={active.type === 'short_answer' ? 5 : 3}
                        className="input-field resize-y text-base" autoComplete="off" enterKeyHint="done" placeholder={active.type === 'fill_blank' ? 'Type the missing word or phrase...' : 'Type your answer...'} />
                    </div>
                  )}

                  {reviewError && <div className="break-words-safe rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-300" role="alert">{reviewError}</div>}

                  <div className="flex flex-col-reverse gap-3 pt-2 xs:flex-row xs:justify-end">
                    <Button variant="secondary" onClick={closeReview} className="w-full xs:w-auto">Cancel</Button>
                    <Button onClick={submitReview} loading={submitting} disabled={submitting} className="w-full xs:w-auto">
                      {submitting ? 'Checking...' : 'Check answer'}
                    </Button>
                  </div>
                  <p className="break-words-safe text-xs text-slate-400 dark:text-slate-500">The explanation will appear after you answer.</p>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className={`min-w-0 break-words-safe rounded-2xl border p-4 ${reviewResult.correct ? 'border-emerald-200 bg-emerald-50 dark:border-emerald-800/40 dark:bg-emerald-900/15' : 'border-rose-200 bg-rose-50 dark:border-rose-800/40 dark:bg-rose-900/15'}`}>
                    <div className="flex min-w-0 items-start gap-2 font-semibold">
                      {reviewResult.correct ? <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden /> : <XCircle className="h-5 w-5 shrink-0 text-rose-600" aria-hidden />}
                      <span className={`min-w-0 break-words-safe ${reviewResult.correct ? 'text-emerald-800 dark:text-emerald-200' : 'text-rose-800 dark:text-rose-200'}`}>
                        {reviewResult.correct ? 'Correct — nice work.' : 'Not quite — this one will come back sooner.'}
                      </span>
                    </div>
                    <p className="mt-2 break-words-safe text-sm text-slate-700 dark:text-slate-300">
                      {reviewResult.correct
                        ? `Next review: ${reviewResult.item?.dueDate || 'scheduled'}${reviewResult.item?.status === 'learned' ? ' (marked learned, with a final refresher scheduled).' : '.'}`
                        : `Reset to 1 day. Next review: ${reviewResult.item?.dueDate || 'tomorrow'}.`}
                    </p>
                  </div>

                  <div className="grid gap-4">
                    <div className="min-w-0 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/[0.03]">
                      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Your answer</p>
                      <p className="break-words-safe whitespace-pre-wrap text-slate-800 dark:text-slate-200">{reviewResult.explanation?.yourAnswer || '—'}</p>
                    </div>
                    <div className="min-w-0 rounded-2xl border border-emerald-200/70 bg-emerald-50/70 p-4 dark:border-emerald-800/30 dark:bg-emerald-900/10">
                      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Correct answer</p>
                      <p className="break-words-safe whitespace-pre-wrap text-slate-800 dark:text-slate-200">{reviewResult.explanation?.correctAnswer || '—'}</p>
                    </div>
                    {reviewResult.explanation?.explanation && (
                      <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-white/[0.03]">
                        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Explanation</p>
                        <p className="break-words-safe whitespace-pre-wrap leading-relaxed text-slate-700 dark:text-slate-300">{reviewResult.explanation.explanation}</p>
                      </div>
                    )}
                    {reviewResult.explanation?.realWorldContext && (
                      <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-white/[0.03]">
                        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">Real-world context</p>
                        <p className="break-words-safe whitespace-pre-wrap leading-relaxed text-slate-700 dark:text-slate-300">{reviewResult.explanation.realWorldContext}</p>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col-reverse gap-3 pt-2 xs:flex-row xs:justify-end">
                    <Button variant="secondary" onClick={closeReview} className="w-full xs:w-auto">Close</Button>
                    <Button onClick={() => { closeReview(); load() }} className="w-full xs:w-auto">
                      <RotateCcw className="h-4 w-4 shrink-0" aria-hidden /> Done
                    </Button>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function SummaryCard({ icon, label, value, tone, bg, active, onClick }) {
  return (
    <button onClick={onClick} className={`card min-h-11 min-w-0 p-4 text-left transition-all xs:p-5 ${active ? 'border-indigo-300/50 ring-2 ring-indigo-500/50 dark:border-indigo-400/30' : ''}`}>
      <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${bg} ${tone}`}>{icon}</div>
      <p className="break-words-safe text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
      <p className="mt-0.5 break-words-safe text-sm text-slate-500 dark:text-slate-400">{label}</p>
    </button>
  )
}
