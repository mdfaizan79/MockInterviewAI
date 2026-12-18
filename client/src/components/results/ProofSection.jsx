import { lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  AlertTriangle, ChevronRight, FolderKanban, ShieldAlert, ShieldCheck, ShieldX, Sparkles, Target,
} from 'lucide-react'
import ProofShieldFallback from '../three/ProofShieldFallback'
import { useCanRender3D } from '../visuals/useCanRender3D'
import { PROOF_TONES } from '../../lib/constants'
import { cx } from '../ui/cx'

const ProofShield3D = lazy(() => import('../three/ProofShield3D'))

function FeaturedShield({ tone, cracked, className = '' }) {
  const { allowed } = useCanRender3D()
  if (!allowed) return <ProofShieldFallback tone={tone} className={className} />
  return (
    <Suspense fallback={<ProofShieldFallback tone={tone} className={className} />}>
      <ProofShield3D tone={tone} cracked={cracked} className={className} />
    </Suspense>
  )
}

const ICONS = {
  Proven: ShieldCheck,
  Shaky: ShieldAlert,
  'Not Shown': ShieldX,
}

const normalizeLabel = (label) => (label === 'Proven' || label === 'Shaky' ? label : 'Not Shown')

const depthTone = (item) => {
  if (!item?.answered) return 'border-white/10 bg-white/[0.03] text-ink-muted/50'
  if (item.correct) return 'border-lime-400/40 bg-lime-400/15 text-lime-300'
  if ((Number(item.partialScore) || 0) >= 0.4) return 'border-amber-400/40 bg-amber-400/15 text-amber-300'
  return 'border-rose-400/40 bg-rose-400/15 text-rose-300'
}

function ProofCard({ proof, index = 0 }) {
  const reduce = useReducedMotion()
  const label = normalizeLabel(proof.label)
  const tone = PROOF_TONES[label] || PROOF_TONES['Not Shown']
  const Icon = ICONS[label]
  const pct = Math.max(0, Math.min(100, Number(proof.percentage) || 0))

  return (
    <motion.article
      initial={reduce ? false : { opacity: 0, y: 16 }}
      whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.35, delay: reduce ? 0 : Math.min(index * 0.06, 0.3) }}
      className="relative min-w-0 overflow-hidden rounded-3xl border p-4 sm:p-5"
      style={{ borderColor: tone.border, background: `linear-gradient(150deg, ${tone.surface}, rgba(255,255,255,.015))` }}
    >
      <div aria-hidden className="absolute inset-x-0 top-0 h-px" style={{ background: tone.color, opacity: 0.6 }} />
      <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full blur-2xl" style={{ background: tone.surface }} />

      <div className="relative min-w-0">
        <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border" style={{ borderColor: tone.border, background: tone.surface }}>
              <Icon className="h-4 w-4" style={{ color: tone.color }} aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="break-words-safe font-display text-sm font-semibold text-ink">{proof.skill || 'Skill'}</p>
              <p className="break-words-safe text-[10px] font-medium text-ink-muted">
                {proof.correct || 0}/{proof.total || 0} correct · {proof.answered || 0} answered
              </p>
            </div>
          </div>
          <span
            className="shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em]"
            style={{ borderColor: tone.border, background: tone.surface, color: tone.color }}
          >
            {label}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-2">
          <span className="break-words-safe text-[10px] font-bold uppercase tracking-[0.16em] text-ink-muted">Proof strength</span>
          <span className="shrink-0 font-display text-xl font-semibold leading-none" style={{ color: tone.color }}>{pct}%</span>
        </div>
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/[0.07]">
          <motion.span
            className="block h-full rounded-full"
            style={{ background: tone.color }}
            initial={reduce ? false : { width: 0 }}
            whileInView={{ width: `${pct}%` }}
            viewport={{ once: true }}
            transition={{ duration: reduce ? 0 : 0.8, ease: 'easeOut' }}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {(proof.depthBreakdown || []).map((item, depthIndex) => (
            <span
              key={`${item.depth ?? depthIndex}-${depthIndex}`}
              title={`Depth ${item.depth || depthIndex + 1}: ${item.answered ? (item.correct ? 'correct' : `${Math.round((Number(item.partialScore) || 0) * 100)}% partial`) : 'not answered'}`}
              className={cx(
                'inline-flex items-center gap-1 rounded-lg border px-1.5 py-0.5 text-[9px] font-bold',
                depthTone(item),
              )}
            >
              D{item.depth || depthIndex + 1}
            </span>
          ))}
          {!(proof.depthBreakdown || []).length && (
            <span className="text-[10px] font-medium text-ink-muted">No depth breakdown recorded</span>
          )}
        </div>

        {proof.reason && (
          <p className="mt-3 break-words-safe text-xs leading-relaxed text-ink-muted">{proof.reason}</p>
        )}

        {proof.tip && (
          <p className="mt-3 flex min-w-0 items-start gap-1.5 rounded-xl border border-white/[0.06] bg-black/20 px-2.5 py-2 text-[11px] leading-relaxed text-ink-muted">
            <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-violet-300" aria-hidden /> <span className="min-w-0 break-words-safe">{proof.tip}</span>
          </p>
        )}
      </div>
    </motion.article>
  )
}

const deepDiveTone = (score) => {
  if (score >= 75) return 'border-lime-400/40 bg-lime-400/15 text-lime-300'
  if (score >= 55) return 'border-amber-400/40 bg-amber-400/15 text-amber-300'
  return 'border-rose-400/40 bg-rose-400/15 text-rose-300'
}

function DeepDiveCard({ reports = [] }) {
  const latest = reports[0] || null
  const report = latest?.report || null
  const projectName = latest?.project?.name || 'Your project'
  const score = Math.max(0, Math.min(100, Number(report?.overallScore) || 0))
  const deepLink = latest?.project?.name
    ? `/project-deepdive?project=${encodeURIComponent(latest.project.name)}`
    : '/project-deepdive'

  return (
    <div className="card relative min-w-0 overflow-hidden p-4 sm:p-5">
      <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-violet-500/15 blur-3xl" />
      <div className="relative min-w-0">
        <div className="flex min-w-0 flex-col gap-3 xs:flex-row xs:flex-wrap xs:items-start xs:justify-between">
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-1.5 break-words-safe text-[10px] font-bold uppercase tracking-[0.16em] text-violet-300">
              <FolderKanban className="h-3.5 w-3.5 shrink-0" aria-hidden /> <span className="min-w-0 break-words-safe">Project Deep-dive</span>
            </p>
            <h3 className="mt-1 break-words-safe font-display text-base font-semibold text-ink">
              {latest ? `Project depth: ${projectName}` : 'Go deeper on your resume projects'}
            </h3>
            <p className="mt-1 max-w-2xl break-words-safe text-xs leading-relaxed text-ink-muted">
              {latest
                ? report?.summary || 'Your latest project deep-dive report is saved here.'
                : 'Pick a resume project, answer 6 interview-style areas, and get grounded follow-ups plus a report on your ownership, reasoning and weak points.'}
            </p>
          </div>
          <div className="flex max-w-full flex-wrap items-center gap-2 xs:shrink-0">
            {latest && (
              <span className={`rounded-full border px-2.5 py-1 font-mono text-xs font-bold ${deepDiveTone(score)}`}>
                {score}/100
              </span>
            )}
            <Link
              to={deepLink}
              className="inline-flex min-h-11 min-w-0 items-center gap-1.5 rounded-xl border border-violet-400/30 bg-violet-400/10 px-3 py-2 text-xs font-semibold text-violet-200 transition hover:border-violet-400/50 hover:bg-violet-400/15"
            >
              <span className="min-w-0 break-words-safe">{latest ? 'Review deep-dive' : 'Start deep-dive'}</span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
            </Link>
          </div>
        </div>

        {report?.areaReports?.length > 0 && (
          <div className="mt-4 grid grid-cols-1 gap-2 xs:grid-cols-2 lg:grid-cols-3">
            {report.areaReports.map(area => {
              const areaScore = Math.max(0, Math.min(100, Number(area.score) || 0))
              return (
                <div key={area.area} className="min-w-0 rounded-xl border border-white/[0.06] bg-black/20 px-3 py-2">
                  <div className="flex min-w-0 items-start justify-between gap-2">
                    <span className="min-w-0 break-words-safe text-[11px] font-semibold text-ink">{area.label || area.area}</span>
                    <span className={`shrink-0 font-mono text-[11px] font-bold ${areaScore >= 75 ? 'text-lime-300' : areaScore >= 55 ? 'text-amber-300' : 'text-rose-300'}`}>
                      {areaScore}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                    <span
                      className={`block h-full rounded-full ${areaScore >= 75 ? 'bg-lime-300' : areaScore >= 55 ? 'bg-amber-300' : 'bg-rose-300'}`}
                      style={{ width: `${areaScore}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {report?.weakPoints?.length > 0 && (
          <div className="mt-3 flex min-w-0 flex-wrap items-start gap-2 rounded-xl border border-white/[0.06] bg-black/20 px-3 py-2 text-[11px] leading-relaxed text-ink-muted">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden />
            <span className="min-w-0 break-words-safe">
              <span className="font-semibold text-ink">Top weak point:</span> {report.weakPoints[0]}
            </span>
          </div>
        )}

        {reports.length > 1 && (
          <p className="mt-3 break-words-safe text-[11px] text-ink-muted">
            {reports.length} saved project deep-dive reports.
          </p>
        )}
      </div>
    </div>
  )
}

export default function ProofSection({
  skillProofs = [],
  deepDiveReports = [],
  onPractice,
  className = '',
}) {
  const reduce = useReducedMotion()
  if (!skillProofs.length && !deepDiveReports.length) return null

  const counts = skillProofs.reduce((acc, proof) => {
    acc[normalizeLabel(proof.label)] += 1
    return acc
  }, { Proven: 0, Shaky: 0, 'Not Shown': 0 })

  const featured = [...skillProofs].sort((a, b) => (Number(b.percentage) || 0) - (Number(a.percentage) || 0))[0]
  const featuredLabel = normalizeLabel(featured?.label)

  return (
    <section className={cx('space-y-4', className)} aria-labelledby="proof-title">
      <div className="flex min-w-0 flex-col gap-3 xs:flex-row xs:flex-wrap xs:items-end xs:justify-between">
        <div className="min-w-0 flex-1">
          <p className="flex min-w-0 flex-wrap items-center gap-1.5 break-words-safe text-[10px] font-bold uppercase tracking-[0.18em] text-violet-300">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden /> <span className="min-w-0 break-words-safe">Verified against your resume</span>
          </p>
          <h2 id="proof-title" className="mt-1 break-words-safe font-display text-xl font-semibold tracking-tight text-ink">Resume Proof Score</h2>
          <p className="mt-1 max-w-xl break-words-safe text-xs leading-relaxed text-ink-muted">
            Each claimed skill was tested with increasingly deep questions, then labelled honestly.
          </p>
        </div>
        <div className="flex min-w-0 flex-wrap gap-1.5">
          <span className="inline-flex max-w-full items-center gap-1.5 break-words-safe rounded-full border border-lime-400/25 bg-lime-400/10 px-2.5 py-1 text-[10px] font-bold text-lime-300">
            <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden /> {counts.Proven} Proven
          </span>
          <span className="inline-flex max-w-full items-center gap-1.5 break-words-safe rounded-full border border-amber-400/25 bg-amber-400/10 px-2.5 py-1 text-[10px] font-bold text-amber-300">
            <ShieldAlert className="h-3 w-3 shrink-0" aria-hidden /> {counts.Shaky} Shaky
          </span>
          <span className="inline-flex max-w-full items-center gap-1.5 break-words-safe rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10px] font-bold text-ink-muted">
            <ShieldX className="h-3 w-3 shrink-0" aria-hidden /> {counts['Not Shown']} Not Shown
          </span>
        </div>
      </div>

      {skillProofs.length > 0 && (
      <div className="grid min-w-0 gap-4 lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start">
        <div className="card relative min-w-0 overflow-hidden p-4 text-center">
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_30%,rgba(124,92,255,.16),transparent_70%)]" />
          <div className="relative mx-auto h-32 w-32 xs:h-36 xs:w-36">
            {featured && (
              <FeaturedShield
                tone={featuredLabel}
                cracked={featuredLabel === 'Shaky'}
                className="h-full w-full"
              />
            )}
          </div>
          <p className="relative mt-1 break-words-safe text-[10px] font-bold uppercase tracking-[0.16em] text-ink-muted">Strongest signal</p>
          <p className="relative break-words-safe font-display text-sm font-semibold text-ink">{featured?.skill || '—'}</p>
          <p className="relative mt-0.5 break-words-safe text-[11px] font-medium" style={{ color: PROOF_TONES[featuredLabel]?.color }}>
            {featuredLabel} · {Math.round(Number(featured?.percentage) || 0)}%
          </p>
          {onPractice && counts['Not Shown'] > 0 && (
            <button
              type="button"
              onClick={onPractice}
              className="relative mt-3 inline-flex min-h-11 max-w-full items-center justify-center gap-1.5 break-words-safe rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] font-semibold text-ink-muted transition hover:border-violet-400/40 hover:text-ink"
            >
              <Target className="h-3 w-3 shrink-0" aria-hidden /> Rehearse weak skills
            </button>
          )}
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
          {skillProofs.map((proof, index) => (
            <ProofCard key={`${proof.skill}-${index}`} proof={proof} index={index} />
          ))}
        </div>
      </div>
      )}

      <DeepDiveCard reports={deepDiveReports} />

      {!reduce && <span className="sr-only">Proof labels are computed after evaluation and never shown before submission.</span>}
    </section>
  )
}
