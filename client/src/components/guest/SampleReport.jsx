import { lazy, Suspense } from 'react'
import { ArrowUpRight, CheckCircle2, Clock, Info, ShieldCheck, Sparkles } from 'lucide-react'
import Badge from '../ui/Badge'
import Tooltip from '../ui/Tooltip'
import { ProgressBar, ProgressRing } from '../ui/Progress'
import { useInView } from '../../hooks/useInView'

const RadarScoreChart = lazy(() => import('../charts/RadarScoreChart'))

const SKILL_RADAR = [
  { subject: 'Frontend', score: 88 },
  { subject: 'Backend', score: 74 },
  { subject: 'Database', score: 71 },
  { subject: 'DevOps', score: 62 },
  { subject: 'AI/ML', score: 66 },
  { subject: 'Core CS', score: 80 },
]

const PROOF_ROWS = [
  { skill: 'React & frontend', verdict: 'Proven', score: 88, tone: 'lime' },
  { skill: 'SQL & databases', verdict: 'Shaky', score: 64, tone: 'amber' },
  { skill: 'Docker & deployment', verdict: 'Not Shown', score: 38, tone: 'rose' },
]

const RadarPlaceholder = () => (
  <div className="card flex h-80 flex-col justify-center p-6" aria-hidden>
    <div className="skeleton h-4 w-28 rounded-lg" />
    <div className="skeleton mt-4 h-52 w-full rounded-2xl" />
  </div>
)

/** Static sample report. Every number below is hard-coded demo data. */
export default function SampleReport() {
  const [chartRef, chartInView] = useInView({ threshold: 0.05 })

  return (
    <section id="sample-report" className="scroll-mt-24 py-12 sm:py-16" aria-labelledby="sample-report-title">
      <div className="page-shell">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="eyebrow"><Sparkles className="h-3.5 w-3.5" aria-hidden /> Sample report</p>
            <h2 id="sample-report-title" className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              See the report before you start
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              A preview of the scores and feedback a finished round produces. This is sample data for illustration — not a real candidate or live result.
            </p>
          </div>
          <Badge tone="amber" className="w-fit shrink-0">Sample data</Badge>
        </div>

        <div className="grid gap-3 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="card relative overflow-hidden p-5 sm:p-6">
            <span aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-violet-500/15 blur-3xl" />
            <div className="relative flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">Interview readiness</p>
                <p className="mt-1 text-xs text-ink-muted">Sample candidate · 15 questions</p>
              </div>
              <Badge tone="violet">Sample data</Badge>
            </div>

            <div className="relative mt-5 flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-7">
              <ProgressRing value={82} size={148} strokeWidth={11} sublabel="Sample score" />
              <div className="min-w-0 flex-1 space-y-2.5">
                <div className="flex items-start gap-2 rounded-xl border border-lime-400/20 bg-lime-400/[0.06] px-3 py-2.5 text-xs text-ink-muted">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-lime-300" aria-hidden />
                  <span><span className="font-semibold text-ink">Strongest area:</span> React hooks and component state.</span>
                </div>
                <div className="flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-400/[0.06] px-3 py-2.5 text-xs text-ink-muted">
                  <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden />
                  <span><span className="font-semibold text-ink">Study next:</span> indexing and query plans for SQL.</span>
                </div>
                <div className="flex items-start gap-2 rounded-xl border border-[var(--glass-border)] px-3 py-2.5 text-xs text-ink-muted">
                  <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-300" aria-hidden />
                  <span><span className="font-semibold text-ink">Time taken:</span> 18 min 42 sec in this sample.</span>
                </div>
              </div>
            </div>
          </div>

          <div ref={chartRef} className="min-w-0">
            {chartInView ? (
              <Suspense fallback={<RadarPlaceholder />}>
                <RadarScoreChart data={SKILL_RADAR} title="Skill coverage" subtitle="Sample scores out of 100 · static demo" />
              </Suspense>
            ) : (
              <RadarPlaceholder />
            )}
          </div>
        </div>

        <div className="card mt-3 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-start gap-2.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-lime-400/25 bg-lime-400/10 text-lime-300">
                <ShieldCheck className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <h3 className="flex flex-wrap items-center gap-2 font-display text-base font-semibold text-ink">
                  Resume Proof
                  <Tooltip content="Resume Proof estimates how strongly your resume and answers support each selected skill. It is a preparation signal, not an official ATS score or hiring prediction.">
                    <button
                      type="button"
                      className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--glass-border)] text-ink-muted transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
                      aria-label="What is Resume Proof?"
                    >
                      <Info className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </Tooltip>
                </h3>
                <p className="mt-1 max-w-2xl text-xs leading-relaxed text-ink-muted">
                  Labels show how strongly your resume and answers support each selected skill. This is a preparation signal, not an official ATS score.
                </p>
              </div>
            </div>
            <Badge tone="neutral">Sample data</Badge>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            {PROOF_ROWS.map(row => (
              <div key={row.skill} className="rounded-2xl border border-[var(--glass-border)] bg-white/[0.02] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="min-w-0 break-words-safe text-xs font-semibold text-ink">{row.skill}</p>
                  <Badge tone={row.tone}>{row.verdict}</Badge>
                </div>
                <ProgressBar className="mt-3" value={row.score} label="Sample strength" showValue tone={row.tone === 'lime' ? 'lime' : row.tone === 'amber' ? 'amber' : 'rose'} size="sm" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
