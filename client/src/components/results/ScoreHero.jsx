import { lazy, Suspense } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowUpRight, CheckCircle2, Clock, Download, RotateCcw, Share2,
  ShieldCheck, Sparkles, Target, Trophy, Zap,
} from 'lucide-react'
import Badge from '../ui/Badge'
import Button from '../ui/Button'
import { ProgressRing } from '../ui/Progress'
import NeuralFallback from '../three/NeuralFallback'
import { useCanRender3D } from '../visuals/useCanRender3D'
import { formatDuration, gradeForScore } from '../../lib/formatters'
import { cx } from '../ui/cx'

const ResultsScene = lazy(() => import('../three/ResultsScene'))

const Stat = ({ icon: Icon, label, value, sub }) => (
  <div className="min-w-0 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-2.5 xs:p-3">
    <p className="flex items-center gap-1.5 break-words-safe text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">
      <Icon className="h-3 w-3 shrink-0" aria-hidden /> <span className="min-w-0 break-words-safe">{label}</span>
    </p>
    <p className="mt-1 break-words-safe font-display text-base font-semibold leading-none text-ink xs:text-lg">{value}</p>
    {sub && <p className="mt-0.5 break-words-safe text-[10px] text-ink-muted">{sub}</p>}
  </div>
)

export default function ScoreHero({
  session,
  results,
  questions = [],
  xp = 0,
  savedToAccount = false,
  downloading = false,
  onDownload,
  onShare,
  onRetake,
  onWeakAreas,
  onPractice,
  className = '',
}) {
  const reduce = useReducedMotion()
  const { allowed: canRender3D } = useCanRender3D()
  const percentage = Math.max(0, Math.min(100, Number(results?.percentage) || 0))
  const totalScore = Number(results?.totalScore) || 0
  const maxScore = Number(results?.maxScore) || questions.length || 0
  const timeTaken = Number(results?.timeTaken) || 0
  const grade = gradeForScore(percentage)
  const average = questions.length ? Math.round(timeTaken / questions.length) : 0
  const stacks = (session?.selectedStacks || []).slice(0, 4)

  return (
    <motion.section
      initial={reduce ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className={cx('card relative min-w-0 overflow-hidden p-4 xs:p-5 sm:p-7 lg:p-8', className)}
      aria-labelledby="results-title"
    >
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 -top-28 h-72 w-72 rounded-full bg-violet-600/20 blur-[110px]" />
        <div className="absolute -right-20 top-10 h-64 w-64 rounded-full bg-cyan-500/10 blur-[100px]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_70%_0%,rgba(124,92,255,.12),transparent_70%)]" />
      </div>

      <div className="relative grid min-w-0 gap-5 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-center">
        <div className="min-w-0">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Badge tone={grade.tone} dot className="max-w-full break-words-safe">{grade.label}</Badge>
            {savedToAccount ? (
              <Badge tone="lime" icon={CheckCircle2} className="max-w-full break-words-safe">Saved to history</Badge>
            ) : (
              <Badge tone="neutral" className="max-w-full break-words-safe">Guest report</Badge>
            )}
            <Badge tone="neutral" icon={ShieldCheck} className="max-w-full break-words-safe">Proof-scored</Badge>
          </div>

          <p className="mt-3 break-words-safe text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
            {session?.candidateName || 'Candidate'} · {String(session?.level || 'mid')} level
            {stacks.length ? ` · ${stacks.join(' · ')}` : ''}
          </p>
          <h1 id="results-title" className="mt-1 break-words-safe font-display text-2xl font-semibold leading-tight tracking-tight text-ink xs:text-3xl sm:text-3xl">
            Your interview&nbsp;
            <span className="bg-[linear-gradient(100deg,#c4b5fd,#22d3ee_55%,#a3e635)] bg-clip-text text-transparent">
              debrief
            </span>
          </h1>
          <p className="mt-1.5 max-w-lg break-words-safe text-sm leading-relaxed text-ink-muted">{grade.message}</p>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat icon={Trophy} label="Correct" value={`${totalScore}/${maxScore}`} sub={`${percentage}% score`} />
            <Stat icon={Clock} label="Time" value={timeTaken ? formatDuration(timeTaken) : '—'} sub={average ? `${average}s avg / Q` : 'untimed'} />
            <Stat icon={Target} label="Questions" value={questions.length} sub="reviewed" />
            <Stat icon={Zap} label="XP earned" value={`+${xp}`} sub="this round" />
          </div>

          <div className="mt-5 flex min-w-0 flex-col gap-2 xs:flex-row xs:flex-wrap">
            <Button onClick={onDownload} loading={downloading} disabled={downloading} className="w-full whitespace-normal xs:w-auto">
              {!downloading && <Download className="h-4 w-4 shrink-0" aria-hidden />}
              {downloading ? 'Preparing PDF…' : 'Download report'}
            </Button>
            <Button variant="secondary" onClick={onWeakAreas} className="w-full whitespace-normal xs:w-auto">
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden /> Focus on weak areas
            </Button>
            <Button variant="outline" onClick={onPractice} className="w-full whitespace-normal xs:w-auto">
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden /> Practice mistakes
            </Button>
            <Button variant="ghost" onClick={onShare} className="w-full whitespace-normal xs:w-auto">
              <Share2 className="h-4 w-4 shrink-0" aria-hidden /> Share
            </Button>
          </div>

          <p className="mt-3 flex min-w-0 items-start gap-1.5 break-words-safe text-[10px] font-medium text-ink-muted">
            <ArrowUpRight className="mt-0.5 h-3 w-3 shrink-0 text-lime-300" aria-hidden />
            <span className="min-w-0 break-words-safe">Retake anytime — {onRetake ? 'your previous rounds stay in history.' : 'progress is saved to your account.'}</span>
          </p>
        </div>

        <div className="relative mx-auto h-64 w-full max-w-[20rem] xs:h-72 sm:h-80 lg:h-[19rem]">
          <div aria-hidden className="absolute inset-0 opacity-90">
            {canRender3D ? (
              <Suspense fallback={<div className="h-full w-full opacity-80"><NeuralFallback /></div>}>
                <ResultsScene score={percentage} className="h-full w-full" />
              </Suspense>
            ) : (
              <div className="h-full w-full opacity-80"><NeuralFallback /></div>
            )}
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="glass-strong max-w-full rounded-[2rem] p-2.5 shadow-[0_30px_80px_-30px_rgba(124,92,255,.6)] xs:p-3">
              <ProgressRing
                value={percentage}
                size={148}
                strokeWidth={11}
                sublabel="overall"
                color={grade.tone === 'lime' ? '#a3e635' : grade.tone === 'cyan' ? '#22d3ee' : grade.tone === 'amber' ? '#fbbf24' : grade.tone === 'rose' ? '#fb7185' : '#a78bfa'}
              />
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  )
}
