import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { BarChart3, CheckCircle2, FileSearch, Layers, ListChecks, PlayCircle, Upload } from 'lucide-react'
import { cx } from '../ui/cx'
import { useMediaQuery } from '../../hooks/useMediaQuery'

const STEPS = [
  {
    id: 'upload',
    title: 'Upload',
    icon: Upload,
    detail: 'Add a PDF or DOCX resume up to 5 MB, or reuse a resume already saved to your account.',
    data: 'PDF or DOCX · 5 MB max · text-based resumes parse best',
  },
  {
    id: 'analyze',
    title: 'Analyze',
    icon: FileSearch,
    detail: 'MockAI extracts skills, technologies and projects from your resume so questions reference your real background.',
    data: 'Resume parsing happens after you sign in',
  },
  {
    id: 'configure',
    title: 'Configure',
    icon: ListChecks,
    detail: 'Choose your level, technologies, question count, timer settings, job description, project or voice format.',
    data: '10, 15 or 20 questions · timed or untimed',
  },
  {
    id: 'interview',
    title: 'Interview',
    icon: PlayCircle,
    detail: 'Answer one question at a time. Some rounds add follow-ups, voice answers or project deep-dive questions.',
    data: 'Follow-up and Voice progress is saved on the server · timed tests autosave on this device and auto-submit at 0:00',
  },
  {
    id: 'report',
    title: 'Report',
    icon: BarChart3,
    detail: 'See scores by skill, Resume Proof labels, missing details, explanations and what to study next.',
    data: 'Scores and answers appear only after you submit',
  },
  {
    id: 'practice',
    title: 'Practice',
    icon: CheckCircle2,
    detail: 'Wrong, unanswered and flagged questions return in a spaced review schedule so you can fix gaps.',
    data: 'Review after 1 day, then 3 days · one final refresher 7 days later',
  },
]

const STEP_ICONS = [Upload, FileSearch, ListChecks, PlayCircle, BarChart3]

function StepCard({ step, index, compact = false }) {
  const Icon = step.icon
  return (
    <div className={cx('rounded-2xl border border-[var(--glass-border)] bg-white/[0.03] p-4', compact && 'p-3.5')}>
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-400/25 bg-violet-400/10 text-violet-200">
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="font-display text-sm font-semibold text-ink">
            <span className="mr-1.5 font-mono text-[11px] text-violet-300">{String(index + 1).padStart(2, '0')}</span>
            {step.title}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-ink-muted">{step.detail}</p>
          <p className="mt-2 border-t border-[var(--glass-border)] pt-2 text-[11px] font-medium leading-snug text-cyan-200">
            {step.data}
          </p>
        </div>
      </div>
    </div>
  )
}

function StaticSteps() {
  return (
    <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {STEPS.map((step, index) => (
        <StepCard key={step.id} step={step} index={index} />
      ))}
    </div>
  )
}

/**
 * Pinned scroll walkthrough on desktop; a static grid on mobile and for
 * reduced-motion visitors. No API calls or timers beyond scroll progress.
 */
export default function HowItWorksStepper() {
  const reduce = useReducedMotion()
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  const trackRef = useRef(null)
  const [active, setActive] = useState(0)
  const staticMode = reduce || !isDesktop

  useEffect(() => {
    if (staticMode) return undefined
    const update = () => {
      const node = trackRef.current
      if (!node) return
      const rect = node.getBoundingClientRect()
      const travel = Math.max(1, node.offsetHeight - window.innerHeight)
      const progress = Math.max(0, Math.min(1, -rect.top / travel))
      const next = Math.min(STEPS.length - 1, Math.floor(progress * STEPS.length))
      setActive(current => (current === next ? current : next))
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [staticMode])

  const jumpToStep = (index) => {
    const node = trackRef.current
    if (!node) return
    const start = node.getBoundingClientRect().top + window.scrollY
    const travel = Math.max(1, node.offsetHeight - window.innerHeight)
    window.scrollTo({
      top: start + Math.min(travel, (index / STEPS.length) * travel + 4),
      behavior: reduce ? 'auto' : 'smooth',
    })
  }

  const current = STEPS[active] || STEPS[0]

  return (
    <section id="how-it-works" className="scroll-mt-24 py-12 sm:py-16" aria-labelledby="how-it-works-title">
      <div className="page-shell">
        <div className="max-w-2xl">
          <p className="eyebrow"><Layers className="h-3.5 w-3.5" aria-hidden /> How MockAI works</p>
          <h2 id="how-it-works-title" className="mt-2 text-balance font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            How MockAI works
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Six steps from resume to review queue. Scroll through the flow — each stage shows exactly what is saved and what you see.
          </p>
        </div>

        {staticMode ? (
          <StaticSteps />
        ) : (
          <>
            <div ref={trackRef} className="relative hidden h-[260vh] lg:block">
              <div className="sticky top-[5.5rem] grid h-[calc(100dvh-7rem)] min-h-[30rem] grid-cols-[0.9fr_1.1fr] gap-6 py-2">
                <div className="flex min-h-0 flex-col rounded-3xl border border-[var(--glass-border)] bg-white/[0.02] p-5">
                  <p className="mb-4 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">The flow</p>
                  <ol className="relative flex-1 space-y-2">
                    <span aria-hidden className="absolute left-[1.375rem] top-5 bottom-5 w-px bg-[var(--glass-border)]" />
                    {STEPS.map((step, index) => {
                      const Icon = STEP_ICONS[index] || step.icon
                      const done = index < active
                      const isActive = index === active
                      return (
                        <li key={step.id} className="relative">
                          <button
                            type="button"
                            onClick={() => jumpToStep(index)}
                            aria-current={isActive ? 'step' : undefined}
                            className={cx(
                              'flex min-h-[3rem] w-full items-center gap-3 rounded-2xl border px-3 py-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
                              isActive
                                ? 'border-violet-400/45 bg-violet-400/10 text-ink shadow-[0_0_30px_-16px_rgba(124,92,255,.9)]'
                                : 'border-transparent text-ink-muted hover:border-[var(--glass-border)] hover:bg-white/[0.03] hover:text-ink',
                            )}
                          >
                            <span
                              className={cx(
                                'relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition',
                                isActive
                                  ? 'border-violet-400/50 bg-[#171233] text-violet-100'
                                  : done
                                    ? 'border-lime-400/35 bg-[#101a12] text-lime-300'
                                    : 'border-[var(--glass-border)] bg-[#0d1424] text-ink-muted',
                              )}
                            >
                              {done ? <CheckCircle2 className="h-4 w-4" aria-hidden /> : <Icon className="h-4 w-4" aria-hidden />}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-semibold">{step.title}</span>
                            </span>
                            <span className="font-mono text-[10px] text-ink-muted">{index + 1}/{STEPS.length}</span>
                          </button>
                        </li>
                      )
                    })}
                  </ol>
                  <p className="mt-3 text-[11px] text-ink-muted">Use the step buttons or keep scrolling to advance.</p>
                </div>

                <div className="relative flex min-h-0 items-center">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={current.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                      className="card relative w-full overflow-hidden p-6 sm:p-8"
                    >
                      <span aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-violet-500/15 blur-3xl" />
                      <div className="relative flex flex-wrap items-center justify-between gap-3">
                        <span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-cyan-200">
                          Step {active + 1} of {STEPS.length}
                        </span>
                        <span className="font-mono text-4xl font-bold text-white/[0.08]">{String(active + 1).padStart(2, '0')}</span>
                      </div>
                      <div className="relative mt-5 flex items-center gap-3">
                        <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-400/30 bg-violet-400/10 text-violet-200">
                          <current.icon className="h-6 w-6" aria-hidden />
                        </span>
                        <h3 className="min-w-0 break-words-safe font-display text-xl font-bold tracking-tight text-ink sm:text-2xl">{current.title}</h3>
                      </div>
                      <p className="relative mt-4 text-sm leading-relaxed text-ink-muted sm:text-base">{current.detail}</p>
                      <div className="relative mt-6 rounded-2xl border border-cyan-400/20 bg-cyan-400/[0.05] px-4 py-3">
                        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-cyan-200">Data line</p>
                        <p className="mt-1 text-sm font-medium text-ink">{current.data}</p>
                      </div>
                      <div className="relative mt-6 h-1.5 overflow-hidden rounded-full bg-white/[0.07]" aria-hidden>
                        <motion.div
                          className="h-full rounded-full bg-[linear-gradient(90deg,#7c5cff,#22d3ee)]"
                          animate={{ width: `${((active + 1) / STEPS.length) * 100}%` }}
                          transition={{ duration: 0.3 }}
                        />
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </div>

          </>
        )}
      </div>
    </section>
  )
}
