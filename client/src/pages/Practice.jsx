import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  AlertCircle, BookOpen, CalendarClock, CheckCircle2, Clock, Filter,
  Flame, GraduationCap, Loader2, RefreshCw, RotateCcw, Sparkles, Target, XCircle,
} from 'lucide-react'
import AppHeader from '../components/AppHeader'
import Button from '../components/Button'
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
    <div className="min-h-screen bg-[#f7f7fb] dark:bg-[#0a0d1a] text-slate-900 dark:text-slate-100">
      <AppHeader title="Practice My Mistakes" />
      <main className="max-w-6xl mx-auto px-4 py-8 sm:py-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-8">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200/60 dark:border-indigo-400/20 text-indigo-700 dark:text-indigo-300 text-xs font-semibold mb-3">
              <RotateCcw className="w-3.5 h-3.5" /> Spaced review
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Practice My Mistakes</h1>
            <p className="text-slate-600 dark:text-slate-400 mt-2 max-w-2xl">
              Wrong, unanswered, and flagged questions come back here automatically. Review them on a schedule so they actually stick.
            </p>
            {today && <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">Today (Asia/Kolkata): <span className="font-medium text-slate-600 dark:text-slate-300">{today}</span></p>}
          </div>
          <button onClick={load} className="btn-secondary self-start inline-flex items-center gap-2">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <SummaryCard icon={<Flame className="w-5 h-5" />} label="Due today" value={visibleCounts.due} tone="text-amber-600 dark:text-amber-300" bg="bg-amber-50 dark:bg-amber-500/10" active={tab==='due'} onClick={() => setTab('due')} />
          <SummaryCard icon={<CalendarClock className="w-5 h-5" />} label="Upcoming" value={visibleCounts.upcoming} tone="text-indigo-600 dark:text-indigo-300" bg="bg-indigo-50 dark:bg-indigo-500/10" active={tab==='upcoming'} onClick={() => setTab('upcoming')} />
          <SummaryCard icon={<GraduationCap className="w-5 h-5" />} label="Learned" value={visibleCounts.learned} tone="text-emerald-600 dark:text-emerald-300" bg="bg-emerald-50 dark:bg-emerald-500/10" active={tab==='learned'} onClick={() => setTab('learned')} />
        </div>

        <div className="card p-4 sm:p-5 mb-6">
          <div className="flex flex-col lg:flex-row lg:items-center gap-4 justify-between">
            <div className="flex flex-wrap gap-2">
              {STATUS_TABS.map(t => (
                <button key={t.id} onClick={() => setTab(t.id)}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-all ${tab === t.id ? 'bg-indigo-600 text-white border-indigo-600 shadow-lg shadow-indigo-500/20' : 'bg-white/70 dark:bg-white/[0.04] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:border-indigo-300/60'}`}>
                  {t.label}
                </button>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <label className="flex items-center gap-2 text-sm">
                <Filter className="w-4 h-4 text-slate-400" />
                <select value={tech} onChange={e => setTech(e.target.value)} className="input-field py-2.5 min-w-[160px]">
                  <option value="">All technologies</option>
                  {filtersMeta.techs.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </label>
              <select value={difficulty} onChange={e => setDifficulty(e.target.value)} className="input-field py-2.5 min-w-[150px]">
                <option value="">All difficulties</option>
                {(filtersMeta.difficulties.length ? filtersMeta.difficulties : ['easy','medium','hard']).map(d => <option key={d} value={d}>{d[0].toUpperCase()+d.slice(1)}</option>)}
              </select>
            </div>
          </div>
        </div>

        {error && (
          <div className="card p-5 mb-6 border-red-200 dark:border-red-900/40 bg-red-50/80 dark:bg-red-900/10 text-red-700 dark:text-red-300 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-semibold">Could not load practice items</p>
              <p className="text-sm mt-1">{error}</p>
            </div>
          </div>
        )}

        {loading ? (
          <div className="grid gap-4">{[1,2,3].map(i => <Skeleton key={i} />)}</div>
        ) : items.length === 0 ? (
          <div className="card p-10 text-center">
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 flex items-center justify-center mx-auto mb-4">
              <Sparkles className="w-8 h-8" />
            </div>
            <h2 className="font-display text-xl font-bold mb-2">
              {tab === 'due' ? 'No mistakes due today' : tab === 'learned' ? 'No learned questions yet' : tab === 'upcoming' ? 'No upcoming reviews' : 'No practice mistakes yet'}
            </h2>
            <p className="text-slate-600 dark:text-slate-400 max-w-md mx-auto mb-6">
              {tab === 'due'
                ? 'You are all caught up. Finish a test or come back on your next review day.'
                : 'When you submit a test, wrong, unanswered, and flagged questions will appear here automatically.'}
            </p>
            <Link to="/upload" className="btn-primary inline-flex items-center gap-2"><Target className="w-4 h-4" /> Take a new test</Link>
          </div>
        ) : (
          <div className="grid gap-4">
            {items.map((item) => (
              <motion.div key={item.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                      <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 text-xs font-semibold">{item.tech || 'General'}</span>
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${difficultyTone[item.difficulty] || difficultyTone.medium}`}>{item.difficulty || 'medium'}</span>
                      {item.status === 'learned' ? (
                        <span className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">{item.refresherDue ? 'Learned · refresher due' : 'Learned'}</span>
                      ) : item.isDue ? (
                        <span className="px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 text-xs font-semibold">Due now</span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-300 text-xs font-semibold">Upcoming</span>
                      )}
                      {item.wasFlagged && <span className="px-2.5 py-1 rounded-full bg-violet-50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-300 text-xs font-semibold">Flagged</span>}
                      {item.wasUnanswered && <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-semibold">Unanswered</span>}
                    </div>
                    <p className="font-semibold text-slate-900 dark:text-white leading-relaxed">{item.question}</p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> Due: {item.dueDate}</span>
                      <span>Correct streak: {item.correctStreak || 0}</span>
                      {item.lastResult && <span>Last: {item.lastResult === 'correct' ? '✅ Correct' : '❌ Wrong'}</span>}
                    </div>
                  </div>
                  <div className="flex-shrink-0">
                    <Button onClick={() => openReview(item)} variant={item.isDue ? 'primary' : 'secondary'}>
                      <BookOpen className="w-4 h-4" /> {item.status === 'learned' ? 'Review again' : 'Practice'}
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
            className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm p-4 overflow-y-auto" onClick={(e) => { if (e.target === e.currentTarget) closeReview() }}>
            <motion.div initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10 }}
              className="max-w-3xl mx-auto my-6 sm:my-10 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#12162a] shadow-2xl p-5 sm:p-7">
              <div className="flex items-start justify-between gap-4 mb-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 text-xs font-semibold">{active.tech || 'General'}</span>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${difficultyTone[active.difficulty] || difficultyTone.medium}`}>{active.difficulty || 'medium'}</span>
                    <span className="text-xs text-slate-400">Due {active.dueDate} (Asia/Kolkata)</span>
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-snug">{active.question}</h2>
                </div>
                <button onClick={closeReview} className="btn-icon" aria-label="Close"><XCircle className="w-5 h-5" /></button>
              </div>

              {!reviewResult ? (
                <div className="space-y-4">
                  {(active.type === 'mcq' || active.type === 'code_output' || active.type === 'true_false') && Array.isArray(active.options) && active.options.length > 0 ? (
                    <div className="space-y-2">
                      {active.options.map((opt, i) => {
                        const selected = activeOptionSelected(opt)
                        return (
                          <button key={i} type="button" onClick={() => setOptionAnswer(opt)}
                            className={`w-full text-left p-4 rounded-2xl border transition-all ${selected ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-900 dark:text-indigo-100 shadow-sm' : 'border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] hover:border-indigo-300/60'}`}>
                            <span className="text-sm sm:text-base">{opt}</span>
                          </button>
                        )
                      })}
                    </div>
                  ) : (
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">Your answer</label>
                      <textarea value={answer} onChange={e => setAnswer(e.target.value)} rows={active.type === 'short_answer' ? 5 : 3}
                        className="input-field resize-y" placeholder={active.type === 'fill_blank' ? 'Type the missing word or phrase...' : 'Type your answer...'} />
                    </div>
                  )}

                  {reviewError && <div className="text-sm text-red-600 dark:text-red-300 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/40 rounded-xl px-4 py-3">{reviewError}</div>}

                  <div className="flex flex-col-reverse sm:flex-row gap-3 sm:justify-end pt-2">
                    <Button variant="secondary" onClick={closeReview}>Cancel</Button>
                    <Button onClick={submitReview} loading={submitting} disabled={submitting}>
                      {submitting ? 'Checking...' : 'Check answer'}
                    </Button>
                  </div>
                  <p className="text-xs text-slate-400 dark:text-slate-500">The explanation will appear after you answer.</p>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className={`rounded-2xl border p-4 ${reviewResult.correct ? 'bg-emerald-50 dark:bg-emerald-900/15 border-emerald-200 dark:border-emerald-800/40' : 'bg-rose-50 dark:bg-rose-900/15 border-rose-200 dark:border-rose-800/40'}`}>
                    <div className="flex items-center gap-2 font-semibold">
                      {reviewResult.correct ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : <XCircle className="w-5 h-5 text-rose-600" />}
                      <span className={reviewResult.correct ? 'text-emerald-800 dark:text-emerald-200' : 'text-rose-800 dark:text-rose-200'}>
                        {reviewResult.correct ? 'Correct — nice work.' : 'Not quite — this one will come back sooner.'}
                      </span>
                    </div>
                    <p className="text-sm mt-2 text-slate-700 dark:text-slate-300">
                      {reviewResult.correct
                        ? `Next review: ${reviewResult.item?.dueDate || 'scheduled'}${reviewResult.item?.status === 'learned' ? ' (marked learned, with a final refresher scheduled).' : '.'}`
                        : `Reset to 1 day. Next review: ${reviewResult.item?.dueDate || 'tomorrow'}.`}
                    </p>
                  </div>

                  <div className="grid gap-4">
                    <div className="rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 p-4">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Your answer</p>
                      <p className="text-slate-800 dark:text-slate-200 whitespace-pre-wrap">{reviewResult.explanation?.yourAnswer || '—'}</p>
                    </div>
                    <div className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-900/10 border border-emerald-200/70 dark:border-emerald-800/30 p-4">
                      <p className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-2">Correct answer</p>
                      <p className="text-slate-800 dark:text-slate-200 whitespace-pre-wrap">{reviewResult.explanation?.correctAnswer || '—'}</p>
                    </div>
                    {reviewResult.explanation?.explanation && (
                      <div className="rounded-2xl bg-white dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 p-4">
                        <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-2">Explanation</p>
                        <p className="text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">{reviewResult.explanation.explanation}</p>
                      </div>
                    )}
                    {reviewResult.explanation?.realWorldContext && (
                      <div className="rounded-2xl bg-white dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 p-4">
                        <p className="text-xs font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400 mb-2">Real-world context</p>
                        <p className="text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">{reviewResult.explanation.realWorldContext}</p>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col-reverse sm:flex-row gap-3 sm:justify-end pt-2">
                    <Button variant="secondary" onClick={closeReview}>Close</Button>
                    <Button onClick={() => { closeReview(); load() }}>
                      <RotateCcw className="w-4 h-4" /> Done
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
    <button onClick={onClick} className={`card p-5 text-left transition-all ${active ? 'ring-2 ring-indigo-500/50 border-indigo-300/50 dark:border-indigo-400/30' : ''}`}>
      <div className={`w-10 h-10 rounded-xl ${bg} ${tone} flex items-center justify-center mb-3`}>{icon}</div>
      <p className="text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
      <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{label}</p>
    </button>
  )
}
