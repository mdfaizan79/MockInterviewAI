import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  CheckCircle, XCircle, ChevronDown, ChevronUp, Download, RefreshCw,
  Target, BarChart2, Brain, Zap, Trophy, Clock, ArrowRight, Loader2,
  BookOpen, AlertCircle, Star, Share2, ShieldCheck, ShieldAlert, ShieldX, RotateCcw
} from 'lucide-react'
import {
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell
} from 'recharts'
import { resultsAPI, messageFrom } from '../services/api'
import ThemeToggle from '../components/ThemeToggle'
import UserMenu from '../components/UserMenu'
import StickerBadge from '../components/StickerBadge'
import { useAuth } from '../context/AuthContext'
import { downloadReport } from '../utils/downloadReport'
import { celebrateScore } from '../utils/confetti'

const ScoreRing = ({ pct, size = 140 }) => {
  const sw = 12
  const r  = (size - sw) / 2
  const circ = 2 * Math.PI * r
  const dash = (pct / 100) * circ
  const color = pct >= 80 ? '#16a34a' : pct >= 60 ? '#f59e0b' : pct >= 40 ? '#f97316' : '#ef4444'
  const grade = pct >= 90 ? 'Excellent' : pct >= 75 ? 'Good' : pct >= 60 ? 'Average' : pct >= 40 ? 'Needs Work' : 'Poor'
  return (
    <div className="relative flex flex-col items-center">
      <div className="relative">
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#e2e8f0" strokeWidth={sw} />
          <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={sw}
            strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
            style={{ transition: 'stroke-dasharray 1.5s ease' }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-black text-slate-900 dark:text-white">{pct}%</span>
        </div>
      </div>
      <span className="text-sm font-semibold mt-1" style={{ color }}>{grade}</span>
    </div>
  )
}

const PROOF_STYLES = {
  Proven: {
    icon: ShieldCheck,
    hex: '#16a34a',
    border: 'border-emerald-200/80 dark:border-emerald-900/60',
    surface: 'from-emerald-50 via-white to-white dark:from-emerald-950/40 dark:via-slate-900 dark:to-slate-900',
    chip: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  },
  Shaky: {
    icon: ShieldAlert,
    hex: '#f59e0b',
    border: 'border-amber-200/80 dark:border-amber-900/60',
    surface: 'from-amber-50 via-white to-white dark:from-amber-950/30 dark:via-slate-900 dark:to-slate-900',
    chip: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  },
  'Not Shown': {
    icon: ShieldX,
    hex: '#ef4444',
    border: 'border-rose-200/80 dark:border-rose-900/60',
    surface: 'from-rose-50 via-white to-white dark:from-rose-950/30 dark:via-slate-900 dark:to-slate-900',
    chip: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
  },
}

const depthStyle = (item) => {
  if (!item?.answered) return 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'
  if (item.correct) return 'bg-emerald-500 text-white'
  if ((Number(item.partialScore) || 0) >= 0.4) return 'bg-amber-400 text-amber-950'
  return 'bg-rose-400 text-white'
}

const ProofBadgeCard = ({ proof, index = 0 }) => {
  const style = PROOF_STYLES[proof.label] || PROOF_STYLES['Not Shown']
  const Icon = style.icon
  const pct = Math.max(0, Math.min(100, Number(proof.percentage) || 0))

  return (
    <motion.div
      initial={{ opacity: 0, y: 28, rotateX: -10 }}
      animate={{ opacity: 1, y: 0, rotateX: 0 }}
      transition={{ delay: 0.15 + index * 0.09, type: 'spring', stiffness: 120, damping: 16 }}
      whileHover={{ y: -5, scale: 1.015 }}
      className={`relative overflow-hidden rounded-3xl border-2 bg-gradient-to-br ${style.border} ${style.surface} p-5 shadow-lg shadow-slate-900/5`}
    >
      <div className="absolute inset-x-0 top-0 h-1.5" style={{ background: style.hex }} />
      <motion.div
        aria-hidden
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 0.08 }}
        transition={{ delay: 0.3 + index * 0.09, duration: 0.5 }}
        className="absolute -right-8 -bottom-10 w-36 h-36 rounded-full"
        style={{ background: style.hex }}
      />

      <div className="relative">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <motion.div
              initial={{ scale: 0, rotate: -20 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 0.28 + index * 0.09, type: 'spring', stiffness: 200, damping: 14 }}
              className="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0"
              style={{ background: `${style.hex}1f` }}
            >
              <Icon className="w-6 h-6" style={{ color: style.hex }} />
            </motion.div>
            <div className="min-w-0">
              <p className="font-black text-slate-900 dark:text-white truncate">{proof.skill}</p>
              <p className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                {proof.correct || 0}/{proof.total || 0} correct · {proof.answered || 0} answered
              </p>
            </div>
          </div>
          <span className={`text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full whitespace-nowrap ${style.chip}`}>
            {proof.label}
          </span>
        </div>

        <div className="flex items-end justify-between mb-2">
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">Proof strength</span>
          <motion.span
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.35 + index * 0.09 }}
            className="text-2xl font-black leading-none"
            style={{ color: style.hex }}
          >
            {pct}%
          </motion.span>
        </div>
        <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-4">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ delay: 0.35 + index * 0.09, duration: 0.9, ease: 'easeOut' }}
            className="h-full rounded-full"
            style={{ background: style.hex }}
          />
        </div>

        <div className="flex items-center gap-2 mb-4">
          {(proof.depthBreakdown || []).map((item, i) => (
            <div
              key={`${item.depth}-${i}`}
              title={`Depth ${item.depth}: ${item.answered ? (item.correct ? 'correct' : `partial ${Math.round((Number(item.partialScore) || 0) * 100)}%`) : 'not answered'}`}
              className={`w-7 h-7 rounded-lg text-[10px] font-black flex items-center justify-center ${depthStyle(item)}`}
            >
              D{item.depth || i + 1}
            </div>
          ))}
          {!(proof.depthBreakdown || []).length && (
            <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">No depth data recorded</span>
          )}
        </div>

        <p className="text-sm font-medium text-slate-600 dark:text-slate-300 leading-relaxed mb-3">{proof.reason}</p>

        {proof.tip && (
          <div className="rounded-2xl bg-white/70 dark:bg-slate-950/40 border border-slate-100 dark:border-slate-800 p-3">
            <p className="text-[10px] font-black uppercase tracking-widest text-primary-600 dark:text-primary-400 mb-1">Improvement tip</p>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300 leading-relaxed">{proof.tip}</p>
          </div>
        )}
      </div>
    </motion.div>
  )
}

const QuestionReviewCard = ({ q, index }) => {
  const [open, setOpen] = useState(false)

  const isCorrect  = q.correct || q.partialScore >= 0.8
  const isPartial  = !isCorrect && q.partialScore >= 0.4
  const isWrong    = !isCorrect && !isPartial

  const headerStyle = isCorrect ? 'border-green-200 bg-green-50 dark:border-green-900/50 dark:bg-green-900/20' :
                      isPartial ? 'border-yellow-200 bg-yellow-50 dark:border-yellow-900/50 dark:bg-yellow-900/20' :
                      'border-red-100 bg-red-50 dark:border-red-900/50 dark:bg-red-900/20'

  const icon = isCorrect
    ? <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
    : isPartial
      ? <AlertCircle className="w-5 h-5 text-yellow-500 flex-shrink-0" />
      : <XCircle className="w-5 h-5 text-red-500 flex-shrink-0" />

  const scoreText = isCorrect ? '+1 point' : isPartial ? '~0.5 point' : '0 points'
  const rawQuestion = typeof q.question === 'string' ? q.question : ''
  const codeMatch = rawQuestion.match(/```[\s\S]*?```/)
  const questionText = rawQuestion.replace(/```[\s\S]*?```/, '').trim()
  const codeContent  = codeMatch ? codeMatch[0].replace(/```\w*\n?/, '').replace(/```/, '') : null

  return (
    <div className={`border rounded-2xl overflow-hidden transition-shadow hover:shadow-md ${headerStyle}`}>
      <div className="flex items-start gap-3 p-4 cursor-pointer" onClick={() => setOpen(o => !o)}>
        {icon}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Q{index + 1}</span>
            {q.tech && <span className="badge badge-tech text-xs">{q.tech}</span>}
            {q.difficulty && <span className={`badge badge-${q.difficulty} text-xs`}>{q.difficulty}</span>}
            {q.proofSkill && (
              <span className="badge bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-300 text-xs inline-flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" /> Proof · D{q.proofDepth}
              </span>
            )}
            <span className={`text-xs font-semibold ${isCorrect ? 'text-green-600' : isPartial ? 'text-yellow-600' : 'text-red-600'}`}>
              {scoreText}
            </span>
            {q.flagged && <span className="text-xs text-yellow-600">🚩 Flagged</span>}
          </div>
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200 line-clamp-2">{questionText}</p>
        </div>
        <div className="flex-shrink-0 ml-2">
          {open ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 p-5 space-y-4">
              {codeContent && <div className="code-block text-xs">{codeContent}</div>}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <p className="text-xs text-slate-400 font-semibold uppercase tracking-wide mb-1">Your Answer</p>
                  <div className={`flex items-start gap-2 text-sm ${isCorrect ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'}`}>
                    {isCorrect ? <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" /> : <XCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />}
                    <span>{q.userAnswer || <em className="text-slate-400">No answer</em>}</span>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-slate-400 font-semibold uppercase tracking-wide mb-1">Correct Answer</p>
                  <div className="flex items-start gap-2 text-sm text-green-700 dark:text-green-400">
                    <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>{q.correctAnswer}</span>
                  </div>
                </div>
              </div>
             
              {q.aiEvaluation && (
                <div className="space-y-3">
                  {q.aiEvaluation.whatWasRight?.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-green-600 uppercase tracking-wide mb-1.5">✅ What You Got Right</p>
                      <ul className="space-y-1">
                        {q.aiEvaluation.whatWasRight.map((w, i) => (
                          <li key={i} className="text-sm text-slate-700 dark:text-slate-300 flex items-start gap-1.5">
                            <CheckCircle className="w-3.5 h-3.5 text-green-500 flex-shrink-0 mt-0.5" /> {w}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {q.aiEvaluation.whatWasMissing?.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-orange-500 uppercase tracking-wide mb-1.5">❌ What Was Missing</p>
                      <ul className="space-y-1">
                        {q.aiEvaluation.whatWasMissing.map((w, i) => (
                          <li key={i} className="text-sm text-slate-700 dark:text-slate-300 flex items-start gap-1.5">
                            <AlertCircle className="w-3.5 h-3.5 text-orange-400 flex-shrink-0 mt-0.5" /> {w}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {q.aiEvaluation.idealAnswer && (
                    <div>
                      <p className="text-xs font-semibold text-blue-600 uppercase tracking-wide mb-1.5">✅ Complete Ideal Answer</p>
                      <p className="text-sm text-slate-700 dark:text-slate-300 bg-blue-50 dark:bg-blue-900/20 rounded-xl p-3 leading-relaxed">{q.aiEvaluation.idealAnswer}</p>
                    </div>
                  )}
                  {q.aiEvaluation.specificFeedback && (
                    <p className="text-sm text-slate-600 dark:text-slate-400 italic border-l-2 border-primary-300 pl-3">{q.aiEvaluation.specificFeedback}</p>
                  )}
                </div>
              )}

              {q.explanation && (
                <div>
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Detailed Explanation</p>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800 rounded-xl p-3">{q.explanation}</p>
                </div>
              )}
              {/* Question Section*/}
              {q.whyOthersWrong && Object.keys(q.whyOthersWrong).length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Why Other Options Are Wrong</p>
                  <div className="space-y-2">
                    {Object.entries(q.whyOthersWrong).map(([opt, reason]) => (
                      <div key={opt} className="flex items-start gap-2 text-sm">
                        <span className="font-bold text-red-500 flex-shrink-0">❌ {opt})</span>
                        <span className="text-slate-600 dark:text-slate-400">{reason}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {q.realWorldContext && (
                <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-900/50 rounded-xl p-3">
                  <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-1">💡 Real-World Context</p>
                  <p className="text-sm text-amber-800 dark:text-amber-300">{q.realWorldContext}</p>
                </div>
              )}

              {(q.topicsToStudy?.length > 0 || q.resources?.length > 0) && (
                <div className="flex flex-wrap gap-4">
                  {q.topicsToStudy?.length > 0 && (
                    <div>
                      <p className="text-xs text-slate-400 font-semibold mb-1">Topics to Study</p>
                      <div className="flex flex-wrap gap-1">
                        {q.topicsToStudy.map(t => (
                          <span key={t} className="text-xs px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-full">{t}</span>
                        ))}
                      </div>
                    </div>
                  )}
                  {q.resources?.length > 0 && (
                    <div>
                      <p className="text-xs text-slate-400 font-semibold mb-1">📚 Resources</p>
                      <div className="flex flex-wrap gap-1">
                        {q.resources.map((r, i) => (
                          <span key={i} className="text-xs px-2 py-0.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-300 rounded-full">{r}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function Results() {
  const { sessionId } = useParams()
  const navigate      = useNavigate()
  const { user }      = useAuth()
  const [data, setData]     = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [evalNote, setEvalNote] = useState('')
  const [filter, setFilter] = useState('all')
  const [downloading, setDownloading] = useState(false)
  const reportRef = useRef()
  const celebratedRef = useRef(false)

  useEffect(() => {
    let active = true
    let poll
    let attempts = 0
    let failures = 0
    const maxAttempts = 150 // ~5 minutes at 2s intervals

    const fetchResults = async () => {
      try {
        const r = await resultsAPI.get(sessionId)
        if (!active) return
        failures = 0

        if (r.data.results) {
          setData(r.data)
          setLoading(false)
          setEvalNote('')
          clearInterval(poll)
          return
        }

        if (r.data.status === 'failed') {
          clearInterval(poll)
          setLoadError(r.data.message || 'The AI evaluation failed. Please start a new interview and try again.')
          setLoading(false)
          return
        }

        attempts += 1
        setEvalNote(r.data.status === 'submitted'
          ? 'AI is still evaluating your answers…'
          : 'Preparing your report…')

        if (attempts >= maxAttempts) {
          clearInterval(poll)
          setLoadError('Evaluation is taking longer than expected. Please try again in a moment, or start a new interview.')
          setLoading(false)
        }
      } catch (e) {
        if (!active) return
        failures += 1
        if (failures >= 4) {
          clearInterval(poll)
          setLoadError(messageFrom(e, 'We could not load this result. Please check that the server is running and try again.'))
          setLoading(false)
        }
      }
    }

    fetchResults()
    poll = setInterval(fetchResults, 2000)
    return () => { active = false; clearInterval(poll) }
  }, [sessionId])

  // Celebrate strong scores once per session. The helper respects
  // prefers-reduced-motion and skips the animation entirely.
  useEffect(() => {
    if (!data || celebratedRef.current) return
    const percentage = Number(data.results?.percentage) || 0
    if (percentage >= 80) {
      celebratedRef.current = true
      celebrateScore(percentage)
    }
  }, [data])

  const handleDownload = () => {
    if (!data || downloading) return
    setDownloading(true)
    // Give the button a frame to show its loading state before jsPDF runs.
    setTimeout(() => {
      try {
        downloadReport({
          session: data.session,
          results: data.results,
          questions: data.questions,
          improvementPlan: data.improvementPlan,
          badges: data.badges,
          skillProofs: data.skillProofs || data.results?.skillProofs || [],
          user,
        })
      } catch (error) {
        console.error('Report download failed:', error)
        alert('Could not generate the PDF. Please try again.')
      } finally {
        setDownloading(false)
      }
    }, 30)
  }

  if (loadError) return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center gap-4 p-6 text-center">
      <AlertCircle className="w-10 h-10 text-red-500" />
      <div>
        <h1 className="font-bold text-slate-900 dark:text-white">Results unavailable</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md">{loadError}</p>
      </div>
      <div className="flex gap-3">
        <button onClick={() => window.location.reload()} className="btn-secondary">Try again</button>
        <button onClick={() => navigate('/upload')} className="btn-primary">Start a new interview</button>
      </div>
    </div>
  )

  if (loading || !data) return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center gap-4">
      <Loader2 className="w-10 h-10 animate-spin text-primary-500" />
      <p className="text-slate-500 dark:text-slate-400">Loading your results…</p>
      {evalNote && <p className="text-xs font-semibold text-primary-600 dark:text-primary-400">{evalNote}</p>}
    </div>
  )
  const { session, results, questions = [], improvementPlan, badges } = data
  const skillProofs = data.skillProofs || results?.skillProofs || []
  const { percentage = 0, totalScore = 0, maxScore = 0, categoryScores = {}, difficultyScores = {}, typeScores = {} } = results || {}

  const proofCounts = skillProofs.reduce((acc, proof) => {
    const key = proof.label === 'Proven' || proof.label === 'Shaky' ? proof.label : 'Not Shown'
    acc[key] += 1
    return acc
  }, { Proven: 0, Shaky: 0, 'Not Shown': 0 })

  const catData = Object.entries(categoryScores)
    .map(([name, v]) => ({ name, score: v.pct, correct: v.correct, total: v.total }))
    .sort((a, b) => b.score - a.score)

  const diffData = Object.entries(difficultyScores)
    .map(([name, v]) => ({ name: name.charAt(0).toUpperCase() + name.slice(1), score: v.pct }))

  const radarData = catData.slice(0, 6).map(c => ({ subject: c.name, score: c.score }))

  const filteredQs = questions.filter(q => {
    if (filter === 'correct')  return q.correct || q.partialScore >= 0.8
    if (filter === 'wrong')    return !q.correct && q.partialScore < 0.8
    if (filter === 'flagged')  return q.flagged
    return true
  })

  const timeFmt = (s) => {
    const m = Math.floor(s / 60), sec = s % 60
    return `${m}m ${sec}s`
  }

  const planLines = improvementPlan ? improvementPlan.split('\n').filter(l => l.trim()) : []

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors">
      {/* Nav */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 px-4 py-3 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <button onClick={() => navigate('/upload')} className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 text-sm flex items-center gap-1">
            ← New Test
          </button>
          <span className="font-semibold text-slate-900 dark:text-white text-sm">Mock Interview Results</span>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <UserMenu />
            <button
              onClick={() => {
                try {
                  const text = `I scored ${percentage}% on my Mock Interview!\nStacks: ${session.selectedStacks?.join(', ')}\nScore: ${totalScore}/${maxScore}\n\nTest yours at MockAI!`
                  navigator.clipboard.writeText(text)
                  alert('Score copied to clipboard!')
                } catch { alert('Copy score manually') }
              }}
              className="btn-ghost text-xs py-1.5 px-3 flex items-center gap-1.5 hidden sm:inline-flex"
            >
              <Share2 className="w-3.5 h-3.5" /> Share
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        {/* ── SECTION 1 — Score Hero ── */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="card p-6 lg:p-8 bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950"
        >
          <div className="text-center mb-6">
            <p className="text-slate-400 dark:text-slate-500 text-sm mb-1">
              {session.selectedStacks?.join(' + ')} · {session.level} Level · {session.candidateName || 'Candidate'}
            </p>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Mock Interview Results</h1>
            <div className="mt-2">
              {session.savedToAccount ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold">
                  <CheckCircle className="w-3.5 h-3.5" /> Saved to your history
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[11px] font-bold">
                  👤 Guest report · <button onClick={() => navigate('/login', { state: { from: `/results/${sessionId}` } })} className="text-primary-600 dark:text-primary-400 hover:underline">log in</button> before your next interview to save it
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col items-center gap-4 mb-6">
            <ScoreRing pct={percentage} />
            <div className="text-center">
              <p className="text-lg font-bold text-slate-800 dark:text-slate-200">{totalScore}/{maxScore} correct</p>
              {results.timeTaken > 0 && (
                <p className="text-sm text-slate-400 dark:text-slate-500">
                  Time: {timeFmt(results.timeTaken)} · Avg: {timeFmt(questions.length ? Math.round(results.timeTaken / questions.length) : 0)}/Q
                </p>
              )}
            </div>
          </div>

          {/* Score progress bar */}
          <div className="max-w-md mx-auto mb-6">
            <div className="relative h-3 bg-gradient-to-r from-red-300 via-yellow-300 via-green-300 to-green-500 rounded-full">
              <div
                className="absolute top-1/2 -translate-y-1/2 w-5 h-5 bg-white rounded-full border-2 border-slate-400 shadow-md transition-all duration-1000"
                style={{ left: `calc(${percentage}% - 10px)` }}
              />
            </div>
            <div className="flex justify-between text-xs text-slate-400 mt-1">
              <span>Needs Work</span><span>Average</span><span>Good</span><span>Excellent</span>
            </div>
          </div>

          {/* Badges */}
          {badges?.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-5 justify-items-center pt-2 pb-4">
              {badges.map((badge, index) => (
                <StickerBadge key={`${badge.kind || badge.title}-${index}`} badge={badge} index={index} size={92} />
              ))}
            </div>
          )}

          <div className="flex flex-wrap justify-center gap-3 mt-5">
            <button onClick={handleDownload} disabled={downloading} className="btn-primary flex items-center gap-2">
              {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              {downloading ? 'Preparing PDF…' : 'Download Report'}
            </button>
            <button onClick={() => navigate('/upload')} className="btn-secondary flex items-center gap-2">
              <RefreshCw className="w-4 h-4" /> New Test
            </button>
            <button onClick={() => navigate('/practice')} className="btn-secondary flex items-center gap-2">
              <RotateCcw className="w-4 h-4" /> Practice My Mistakes
            </button>
            <button onClick={() => navigate('/upload')} className="btn-ghost flex items-center gap-2">
              🎯 Focus on Weak Areas
            </button>
          </div>
        </motion.div>

        {/* ── SECTION 1.5 — Resume Proof Score ── */}
        {skillProofs.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.08 }}>
            <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-lg flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-indigo-500" /> Resume Proof Score
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Each skill you claimed was tested with increasingly deep questions.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold">
                  ✓ {proofCounts.Proven} Proven
                </span>
                <span className="px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 text-[11px] font-bold">
                  ~ {proofCounts.Shaky} Shaky
                </span>
                <span className="px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 text-[11px] font-bold">
                  ✕ {proofCounts['Not Shown']} Not Shown
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {skillProofs.map((proof, index) => (
                <ProofBadgeCard key={`${proof.skill}-${index}`} proof={proof} index={index} />
              ))}
            </div>
          </motion.div>
        )}

        {/* ── SECTION 2 — Category Breakdown ── */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}
          className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Category bars */}
          <div className="card p-5">
            <h3 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-primary-600" /> Tech Stack Breakdown
            </h3>
            {catData.map(item => (
              <div key={item.name} className="mb-3">
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium text-slate-700 dark:text-slate-300">{item.name}</span>
                  <span className="text-slate-500 dark:text-slate-400">{item.correct}/{item.total} · {item.score}%</span>
                </div>
                <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full">
                  <div
                    className="h-2 rounded-full transition-all duration-1000"
                    style={{
                      width: `${item.score}%`,
                      background: item.score >= 80 ? '#16a34a' : item.score >= 60 ? '#f59e0b' : '#ef4444',
                    }}
                  />
                </div>
              </div>
            ))}

            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <h4 className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-2">By Difficulty</h4>
              {diffData.map(d => (
                <div key={d.name} className="flex items-center gap-3">
                  <span className={`badge text-xs ${d.name === 'Easy' ? 'badge-easy' : d.name === 'Medium' ? 'badge-medium' : 'badge-hard'}`}>
                    {d.name}
                  </span>
                  <div className="flex-1 h-2 bg-slate-100 dark:bg-slate-800 rounded-full">
                    <div className="h-2 rounded-full transition-all duration-1000"
                      style={{ width: `${d.score}%`, background: d.score >= 80 ? '#16a34a' : d.score >= 60 ? '#f59e0b' : '#ef4444' }} />
                  </div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 w-8">{d.score}%</span>
                </div>
              ))}
            </div>
          </div>

          {/* Radar chart */}
          {radarData.length >= 3 && (
            <div className="card p-5">
              <h3 className="font-bold text-slate-900 dark:text-white mb-4">Performance Radar</h3>
              <ResponsiveContainer width="100%" height={240}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#e2e8f0" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 11 }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 9 }} tickCount={4} />
                  <Radar name="Score" dataKey="score" stroke="#6366f1" fill="#6366f1" fillOpacity={0.3} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          )}
        </motion.div>

        {/* ── SECTION 3 — Q&A Review ── */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h3 className="font-bold text-slate-900 dark:text-white text-lg flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-primary-600" /> Question-by-Question Review
            </h3>
            <div className="flex gap-2">
              {[
                { id: 'all',     label: `All (${questions.length})` },
                { id: 'correct', label: `✅ Correct (${questions.filter(q => q.correct || q.partialScore >= 0.8).length})` },
                { id: 'wrong',   label: `❌ Wrong (${questions.filter(q => !q.correct && q.partialScore < 0.8).length})` },
                { id: 'flagged', label: `🚩 Flagged (${questions.filter(q => q.flagged).length})` },
              ].map(f => (
                <button key={f.id} onClick={() => setFilter(f.id)}
                  className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition-all ${
                    filter === f.id
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400'
                      : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >{f.label}</button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {filteredQs.map((q, i) => (
              <motion.div
                key={q.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <QuestionReviewCard q={q} index={questions.indexOf(q)} />
              </motion.div>
            ))}
          </div>
        </motion.div>


        {/* ---Improvement Plan ── */}
        {planLines.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
            className="card p-6 bg-gradient-to-br from-slate-900 to-primary-950 border-0"
          >
            <h3 className="font-bold text-white text-lg mb-5 flex items-center gap-2">
              <Brain className="w-5 h-5 text-primary-400" /> 🤖 Your AI-Generated Improvement Plan
            </h3>
            <div className="space-y-2">
              {planLines.map((line, i) => {
                const isSection = line.startsWith('#') || line.startsWith('**') || /^[🔴🟡🟢📅]/.test(line)
                return isSection ? (
                  <p key={i} className="text-primary-300 font-semibold mt-4 first:mt-0 text-sm">{line.replace(/^\*\*|\*\*$/g, '').replace(/^#+\s*/, '')}</p>
                ) : (
                  <p key={i} className="text-slate-300 text-sm pl-4 leading-relaxed">{line}</p>
                )
              })}
            </div>
          </motion.div>
        )}

        {/*─ CTA ──*/}
        <div className="flex flex-wrap gap-3 pb-8">
          <button onClick={handleDownload} disabled={downloading} className="btn-primary flex items-center gap-2">
            {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {downloading ? 'Preparing PDF…' : 'Download Report'}
          </button>
          <button onClick={() => navigate('/upload')} className="btn-secondary flex items-center gap-2">
            <RefreshCw className="w-4 h-4" /> Retake Same Test
          </button>
          <button onClick={() => navigate('/upload')} className="btn-secondary flex items-center gap-2">
            🆕 Generate New Test
          </button>
          <button onClick={() => navigate('/')} className="btn-ghost">
            ← Home
          </button>
        </div>
      </div>
    </div>
  )
}
