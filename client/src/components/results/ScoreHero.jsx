import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowUpRight, CheckCircle2, Clock, Download, RotateCcw, Share2,
  ShieldCheck, Sparkles, Target, Trophy, Zap,
} from 'lucide-react'
import Badge from '../ui/Badge'
import Button from '../ui/Button'
import { ProgressRing } from '../ui/Progress'
import { ResultsScene } from '../three'
import { formatDuration, gradeForScore } from '../../lib/formatters'
import { cx } from '../ui/cx'

const Stat = ({ icon: Icon, label, value, sub }) => (
  <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3">
    <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">
      <Icon className="h-3 w-3" aria-hidden /> {label}
    </p>
    <p className="mt-1 font-display text-lg font-semibold leading-none text-ink">{value}</p>
    {sub && <p className="mt-0.5 text-[10px] text-ink-muted">{sub}</p>}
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
      className={cx('card relative overflow-hidden p-5 sm:p-7 lg:p-8', className)}
      aria-labelledby="results-title"
    >
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 -top-28 h-72 w-72 rounded-full bg-violet-600/20 blur-[110px]" />
        <div className="absolute -right-20 top-10 h-64 w-64 rounded-full bg-cyan-500/10 blur-[100px]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_70%_0%,rgba(124,92,255,.12),transparent_70%)]" />
      </div>

      <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={grade.tone} dot>{grade.label}</Badge>
            {savedToAccount ? (
              <Badge tone="lime" icon={CheckCircle2}>Saved to history</Badge>
            ) : (
              <Badge tone="neutral">Guest report</Badge>
            )}
            <Badge tone="neutral" icon={ShieldCheck}>Proof-scored</Badge>
          </div>

          <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
            {session?.candidateName || 'Candidate'} · {String(session?.level || 'mid')} level
            {stacks.length ? ` · ${stacks.join(' · ')}` : ''}
          </p>
          <h1 id="results-title" className="mt-1 font-display text-2xl font-semibold leading-tight tracking-tight text-ink sm:text-3xl">
            Your interview&nbsp;
            <span className="bg-[linear-gradient(100deg,#c4b5fd,#22d3ee_55%,#a3e635)] bg-clip-text text-transparent">
              debrief
            </span>
          </h1>
          <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-ink-muted">{grade.message}</p>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat icon={Trophy} label="Correct" value={`${totalScore}/${maxScore}`} sub={`${percentage}% score`} />
            <Stat icon={Clock} label="Time" value={timeTaken ? formatDuration(timeTaken) : '—'} sub={average ? `${average}s avg / Q` : 'untimed'} />
            <Stat icon={Target} label="Questions" value={questions.length} sub="reviewed" />
            <Stat icon={Zap} label="XP earned" value={`+${xp}`} sub="this round" />
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <Button onClick={onDownload} loading={downloading} disabled={downloading}>
              {!downloading && <Download className="h-4 w-4" />}
              {downloading ? 'Preparing PDF…' : 'Download report'}
            </Button>
            <Button variant="secondary" onClick={onWeakAreas}>
              <Sparkles className="h-4 w-4" /> Focus on weak areas
            </Button>
            <Button variant="outline" onClick={onPractice}>
              <RotateCcw className="h-4 w-4" /> Practice mistakes
            </Button>
            <Button variant="ghost" onClick={onShare}>
              <Share2 className="h-4 w-4" /> Share
            </Button>
          </div>

          <p className="mt-3 flex items-center gap-1.5 text-[10px] font-medium text-ink-muted">
            <ArrowUpRight className="h-3 w-3 text-lime-300" aria-hidden />
            Retake anytime — {onRetake ? 'your previous rounds stay in history.' : 'progress is saved to your account.'}
          </p>
        </div>

        <div className="relative mx-auto h-72 w-full max-w-[20rem] sm:h-80 lg:h-[19rem]">
          <div aria-hidden className="absolute inset-0 opacity-90">
            <ResultsScene score={percentage} className="h-full w-full" />
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="glass-strong rounded-[2rem] p-3 shadow-[0_30px_80px_-30px_rgba(124,92,255,.6)]">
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
