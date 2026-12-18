import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowLeft, BarChart3, Download, LayoutDashboard, ListChecks, RefreshCw,
  Share2, Sparkles, Target, Trophy, TrendingUp, Zap,
} from 'lucide-react'
import AppHeader from '../components/AppHeader'
import Footer from '../components/layout/Footer'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import Tabs from '../components/ui/Tabs'
import { ProgressBar } from '../components/ui/Progress'
import { useToast } from '../components/ui/Toast'
import { EvaluatingScreen } from '../components/test'
import {
  BadgeGallery, ImprovementPlan, ProofSection, QuestionReviewCard, ScoreHero, WeakAreaDialog,
} from '../components/results'
import { DeferredDifficultyChart as DifficultyChart, DeferredRadarScoreChart as RadarScoreChart, DeferredTypeDonut as TypeDonut } from '../components/charts/DeferredCharts'
import { useAuth } from '../context/AuthContext'
import { useResultsPolling } from '../hooks/useResultsPolling'
import { projectDeepDiveAPI } from '../services/api'
import { downloadReport } from '../utils/downloadReport'
import { celebrateScore } from '../utils/confetti'
import {
  formatDuration, levelFromXp, scoreTone, xpForTest,
} from '../lib/formatters'
import { cx } from '../components/ui/cx'

const TYPE_LABELS = {
  mcq: 'Multiple choice',
  true_false: 'True / False',
  fill_blank: 'Fill blank',
  short_answer: 'Short answer',
  code_output: 'Code output',
}

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'correct', label: 'Correct' },
  { id: 'wrong', label: 'Incorrect' },
  { id: 'flagged', label: 'Flagged' },
]

function CategoryBreakdown({ categories = [] }) {
  if (!categories.length) {
    return (
      <EmptyState
        icon={BarChart3}
        title="No category breakdown"
        description="This round did not record per-stack scores."
        className="py-10"
      />
    )
  }
  return (
    <div className="card min-w-0 p-4 xs:p-5">
      <div className="mb-4 flex min-w-0 flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="break-words-safe font-display text-sm font-semibold text-ink">Stack breakdown</h3>
          <p className="mt-0.5 break-words-safe text-xs text-ink-muted">Where you were strongest and weakest.</p>
        </div>
        <Badge tone="neutral" className="shrink-0">by topic</Badge>
      </div>
      <div className="min-w-0 space-y-3">
        {categories.map(item => {
          const tone = scoreTone(item.score)
          return (
            <div key={item.name} className="min-w-0">
              <div className="mb-1 flex min-w-0 items-start justify-between gap-3 text-xs">
                <span className="flex min-w-0 flex-1 items-start gap-1.5 font-medium text-ink">
                  <span className="min-w-0 break-words-safe">{item.name}</span>
                  {item.score >= 80 && <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-lime-300" aria-hidden />}
                </span>
                <span className="shrink-0 font-mono text-ink-muted">
                  {item.correct}/{item.total} · {item.score}%
                </span>
              </div>
              <ProgressBar value={item.score} tone={tone} size="sm" />
            </div>
          )
        })}
      </div>
    </div>
  )
}

function NextStepsCard({ onWeakAreas, onPractice, onNew }) {
  return (
    <div className="card relative min-w-0 overflow-hidden p-4 xs:p-5">
      <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-violet-500/15 blur-3xl" />
      <div className="relative min-w-0">
        <p className="flex min-w-0 flex-wrap items-center gap-1.5 break-words-safe text-[10px] font-bold uppercase tracking-[0.16em] text-violet-300">
          <TrendingUp className="h-3.5 w-3.5 shrink-0" aria-hidden /> <span className="min-w-0 break-words-safe">Keep the momentum</span>
        </p>
        <h3 className="mt-1 break-words-safe font-display text-sm font-semibold text-ink">Turn this debrief into reps</h3>
        <ul className="mt-3 min-w-0 space-y-2 text-xs leading-relaxed text-ink-muted">
          <li className="flex min-w-0 items-start gap-1.5 break-words-safe"><span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-violet-300" aria-hidden /> <span className="min-w-0 break-words-safe">Rebuild a short round around your weakest stack.</span></li>
          <li className="flex min-w-0 items-start gap-1.5 break-words-safe"><span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-cyan-300" aria-hidden /> <span className="min-w-0 break-words-safe">Revisit missed questions before they fade.</span></li>
          <li className="flex min-w-0 items-start gap-1.5 break-words-safe"><span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-lime-300" aria-hidden /> <span className="min-w-0 break-words-safe">One focused session beats three rushed ones.</span></li>
        </ul>
        <div className="mt-4 flex min-w-0 flex-col gap-2 xs:flex-row xs:flex-wrap print:hidden">
          <Button size="sm" onClick={onWeakAreas} className="w-full whitespace-normal xs:w-auto">
            <Target className="h-3.5 w-3.5 shrink-0" aria-hidden /> Weak-area round
          </Button>
          <Button size="sm" variant="secondary" onClick={onPractice} className="w-full whitespace-normal xs:w-auto">
            <RefreshCw className="h-3.5 w-3.5 shrink-0" aria-hidden /> Practice mistakes
          </Button>
          <Button size="sm" variant="ghost" onClick={onNew} className="w-full whitespace-normal xs:w-auto">
            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden /> New interview
          </Button>
        </div>
      </div>
    </div>
  )
}

export default function Results() {
  const { sessionId } = useParams()
  const navigate = useNavigate()
  const reduce = useReducedMotion()
  const toast = useToast()
  const { user } = useAuth()
  const { data, phase, note, error, retry } = useResultsPolling(sessionId)

  const [tab, setTab] = useState('overview')
  const [filter, setFilter] = useState('all')
  const [downloading, setDownloading] = useState(false)
  const [weakOpen, setWeakOpen] = useState(false)
  const [deepDiveReports, setDeepDiveReports] = useState([])
  const celebratedRef = useRef(false)

  const results = data?.results
  const session = data?.session
  const questions = data?.questions || []
  const skillProofs = data?.skillProofs || results?.skillProofs || []
  const percentage = Number(results?.percentage) || 0

  const xp = useMemo(
    () => xpForTest({ total: Number(results?.maxScore) || questions.length, score: percentage }),
    [results?.maxScore, percentage, questions.length],
  )

  useEffect(() => {
    let cancelled = false
    projectDeepDiveAPI.list()
      .then(({ data }) => {
        if (!cancelled) setDeepDiveReports(data?.data?.reports || [])
      })
      .catch(() => {
        // Deep-dive history is supplementary; never block the results page.
      })
    return () => { cancelled = true }
  }, [user?.id])

  useEffect(() => {
    if (!results || celebratedRef.current) return
    if (percentage >= 80) {
      celebratedRef.current = true
      celebrateScore(percentage)
    }
  }, [results, percentage])

  const categories = useMemo(() => Object.entries(results?.categoryScores || {})
    .map(([name, value]) => ({
      name,
      score: Math.round(Number(value?.pct) || 0),
      correct: Number(value?.correct) || 0,
      total: Number(value?.total) || 0,
    }))
    .sort((a, b) => b.score - a.score), [results])

  const difficulty = useMemo(() => Object.entries(results?.difficultyScores || {})
    .map(([name, value]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      score: Math.round(Number(value?.pct) || 0),
    })), [results])

  const questionTypes = useMemo(() => Object.entries(results?.typeScores || {})
    .map(([name, value]) => ({
      name: TYPE_LABELS[name] || name,
      value: Number(value?.total) || 0,
    }))
    .filter(item => item.value > 0), [results])

  const radarData = useMemo(
    () => categories.slice(0, 6).map(item => ({ subject: item.name, score: item.score })),
    [categories],
  )

  const counts = useMemo(() => ({
    all: questions.length,
    correct: questions.filter(q => q.correct || Number(q.partialScore) >= 0.8).length,
    wrong: questions.filter(q => !q.correct && Number(q.partialScore) < 0.8).length,
    flagged: questions.filter(q => q.flagged).length,
  }), [questions])

  const filteredQuestions = useMemo(() => questions.filter(q => {
    if (filter === 'correct') return q.correct || Number(q.partialScore) >= 0.8
    if (filter === 'wrong') return !q.correct && Number(q.partialScore) < 0.8
    if (filter === 'flagged') return q.flagged
    return true
  }), [questions, filter])

  const handleDownload = () => {
    if (!data || downloading) return
    setDownloading(true)
    window.setTimeout(async () => {
      try {
        await downloadReport({
          session,
          results,
          questions,
          improvementPlan: data.improvementPlan,
          badges: data.badges,
          skillProofs,
          user,
        })
        toast.success('Your report is ready.', { title: 'Downloaded' })
      } catch (downloadError) {
        console.error('Report download failed:', downloadError)
        toast.error('Could not generate the PDF. Please try again.')
      } finally {
        setDownloading(false)
      }
    }, 30)
  }

  const handleShare = async () => {
    const text = [
      `I scored ${percentage}% on a MockAI interview.`,
      session?.selectedStacks?.length ? `Stacks: ${session.selectedStacks.join(', ')}` : '',
      `Score: ${results?.totalScore ?? 0}/${results?.maxScore ?? 0}`,
      '\nPractise yours at MockAI.',
    ].filter(Boolean).join('\n')
    try {
      await navigator.clipboard.writeText(text)
      toast.success('Score summary copied to your clipboard.')
    } catch {
      toast.warning('Clipboard is blocked. Copy your score from the page instead.')
    }
  }

  if (!data) {
    return (
      <div className="min-h-dvh">
        <AppHeader />
        <EvaluatingScreen
          phase="evaluating"
          error={phase === 'failed' ? error : ''}
          hint={phase === 'failed' ? '' : (note || 'Loading your report…')}
          onRetry={phase === 'failed' ? retry : undefined}
          onExit={() => navigate('/history')}
        />
      </div>
    )
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'skills', label: 'Skills', icon: BarChart3 },
    { id: 'questions', label: 'Questions', icon: ListChecks, count: counts.all },
    { id: 'plan', label: 'Plan', icon: Target },
    { id: 'badges', label: 'Badges', icon: Trophy, count: data.badges?.length || 0 },
  ]

  const tabsBar = (
    <Tabs
      tabs={tabs}
      value={tab}
      onChange={setTab}
      label="Result sections"
      className="w-full"
    />
  )

  return (
    <div className="min-h-dvh">
      <div className="print:hidden"><AppHeader /></div>

      <main className="mx-auto max-w-6xl px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-6 sm:pt-8 lg:pb-16">
        <div className="mb-5 flex min-w-0 flex-wrap items-center justify-between gap-3 print:hidden">
          <button
            type="button"
            onClick={() => navigate('/history')}
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl text-xs font-semibold text-ink-muted transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden /> History
          </button>
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <Badge tone="neutral" icon={Zap} className="max-w-full break-words-safe">+{xp} XP</Badge>
            <Badge tone="violet" className="max-w-full break-words-safe">{session?.level || 'mid'} level</Badge>
            {results?.timeTaken > 0 && (
              <Badge tone="neutral" className="max-w-full break-words-safe">{formatDuration(results.timeTaken)}</Badge>
            )}
          </div>
        </div>

        <div className="mb-4 min-w-0 print:hidden">{tabsBar}</div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={tab}
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: reduce ? 0 : 0.2, ease: 'easeOut' }}
            className="space-y-4"
            role="tabpanel"
            id={`panel-${tab}`}
            aria-labelledby={`tab-${tab}`}
          >
            {tab === 'overview' && (
              <>
                <ScoreHero
                  session={session}
                  results={results}
                  questions={questions}
                  xp={xp}
                  savedToAccount={session?.savedToAccount}
                  downloading={downloading}
                  onDownload={handleDownload}
                  onShare={handleShare}
                  onRetake={() => navigate('/upload')}
                  onWeakAreas={() => setWeakOpen(true)}
                  onPractice={() => navigate('/practice')}
                />

                <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
                  <RadarScoreChart data={radarData} title="Performance radar" subtitle="Score across your strongest topics" />
                  <DifficultyChart data={difficulty} title="Score by difficulty" subtitle="Easy vs medium vs hard" />
                  <TypeDonut data={questionTypes} title="Question formats" subtitle="How this round was built" />
                </div>

                <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[1.15fr_.85fr]">
                  <CategoryBreakdown categories={categories} />
                  <NextStepsCard
                    onWeakAreas={() => setWeakOpen(true)}
                    onPractice={() => navigate('/practice')}
                    onNew={() => navigate('/upload')}
                  />
                </div>

                <ProofSection
                  skillProofs={skillProofs}
                  deepDiveReports={deepDiveReports}
                  onPractice={() => navigate('/practice')}
                />

                {data.improvementPlan && (
                  <ImprovementPlan plan={data.improvementPlan} sessionId={sessionId} />
                )}
              </>
            )}

            {tab === 'skills' && (
              <div className="space-y-4">
                <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
                  <RadarScoreChart data={radarData} title="Performance radar" subtitle="Score across your strongest topics" />
                  <CategoryBreakdown categories={categories} />
                </div>
                <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
                  <DifficultyChart data={difficulty} title="Score by difficulty" subtitle="Easy vs medium vs hard" />
                  <TypeDonut data={questionTypes} title="Question formats" subtitle="How this round was built" />
                </div>
                <ProofSection
                  skillProofs={skillProofs}
                  deepDiveReports={deepDiveReports}
                  onPractice={() => navigate('/practice')}
                />
              </div>
            )}

            {tab === 'questions' && (
              <div className="min-w-0 space-y-4">
                <div className="flex min-w-0 flex-col gap-3 print:hidden xs:flex-row xs:flex-wrap xs:items-center xs:justify-between">
                  <div className="flex min-w-0 flex-wrap gap-1.5">
                    {FILTERS.map(item => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setFilter(item.id)}
                        aria-pressed={filter === item.id}
                        className={cx(
                          'inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
                          filter === item.id
                            ? 'border-violet-400/50 bg-violet-400/12 text-ink'
                            : 'border-white/10 bg-white/[0.03] text-ink-muted hover:text-ink',
                        )}
                      >
                        {item.label}
                        <span className={cx('rounded-full px-1.5 py-0.5 font-mono text-[10px]', filter === item.id ? 'bg-white/15 text-ink' : 'bg-white/[0.06] text-ink-muted')}>
                          {counts[item.id]}
                        </span>
                      </button>
                    ))}
                  </div>
                  <p className="break-words-safe text-[11px] font-medium text-ink-muted">
                    Correct answers and explanations unlock after submission.
                  </p>
                </div>

                {filteredQuestions.length ? (
                  <div className="space-y-2.5">
                    {filteredQuestions.map((question) => (
                      <QuestionReviewCard
                        key={question.id}
                        q={question}
                        index={questions.indexOf(question)}
                      />
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    icon={ListChecks}
                    title="No questions in this filter"
                    description="Try another filter to review the rest of the round."
                    tone="violet"
                  />
                )}
              </div>
            )}

            {tab === 'plan' && (
              <div className="min-w-0 space-y-4">
                {data.improvementPlan ? (
                  <ImprovementPlan plan={data.improvementPlan} sessionId={sessionId} />
                ) : (
                  <EmptyState
                    icon={Target}
                    title="No plan was generated"
                    description="Your report is still complete. Use the weak-area round to target the next session."
                    action={<Button onClick={() => setWeakOpen(true)}>Build a weak-area round</Button>}
                  />
                )}
                <NextStepsCard
                  onWeakAreas={() => setWeakOpen(true)}
                  onPractice={() => navigate('/practice')}
                  onNew={() => navigate('/upload')}
                />
              </div>
            )}

            {tab === 'badges' && (
              <div className="min-w-0 space-y-4">
                <BadgeGallery badges={data.badges || []} xp={xp} />
                <div className="card flex min-w-0 flex-col gap-3 p-4 xs:p-5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="flex min-w-0 flex-wrap items-center gap-1.5 break-words-safe text-[10px] font-bold uppercase tracking-[0.16em] text-ink-muted">
                      <Zap className="h-3.5 w-3.5 shrink-0 text-violet-300" aria-hidden /> <span className="min-w-0 break-words-safe">Level {levelFromXp(xp).level} · {levelFromXp(xp).title}</span>
                    </p>
                    <p className="mt-1 break-words-safe text-sm text-ink-muted">Every finished interview adds XP, badges and proof to your profile.</p>
                  </div>
                  <div className="flex min-w-0 flex-col gap-2 xs:flex-row xs:flex-wrap print:hidden">
                    <Button variant="secondary" onClick={handleShare} className="w-full whitespace-normal xs:w-auto">
                      <Share2 className="h-4 w-4 shrink-0" aria-hidden /> Share score
                    </Button>
                    <Button onClick={handleDownload} loading={downloading} className="w-full whitespace-normal xs:w-auto">
                      {!downloading && <Download className="h-4 w-4 shrink-0" aria-hidden />} Download report
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <div className="print:hidden"><Footer /></div>

      <WeakAreaDialog
        open={weakOpen}
        onClose={() => setWeakOpen(false)}
        categoryScores={results?.categoryScores || {}}
        session={session}
      />
    </div>
  )
}
