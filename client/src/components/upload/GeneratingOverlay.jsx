import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Brain, Loader2, ShieldCheck, Sparkles } from 'lucide-react'
import { UploadScannerScene } from '../three'
import { formatDuration } from '../../lib/formatters'

const MESSAGES = [
  'Reading your resume and stack…',
  'Matching questions to your experience…',
  'Writing scenario-based prompts…',
  'Calibrating difficulty and timing…',
  'Sealing your question set…',
]

export default function GeneratingOverlay({ open, name, stacks = [], questionCount = 10, timed, timePerQ = 90 }) {
  const reduce = useReducedMotion()
  const [index, setIndex] = useState(0)

  const stacksLabel = useMemo(
    () => (stacks.length ? stacks.slice(0, 3).join(' · ') : 'General engineering'),
    [stacks],
  )

  useEffect(() => {
    if (!open) { setIndex(0); return undefined }
    const id = window.setInterval(() => setIndex(current => (current + 1) % MESSAGES.length), 3400)
    return () => window.clearInterval(id)
  }, [open])

  useEffect(() => {
    if (!open) return undefined
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previous }
  }, [open])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[85] flex items-center justify-center bg-canvas/85 p-4 backdrop-blur-xl"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduce ? undefined : { opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-label="Generating your interview"
        >
          <div aria-hidden className="pointer-events-none absolute inset-0 opacity-60" style={{ background: 'radial-gradient(ellipse 55% 45% at 50% 12%, rgba(124,92,255,.25), transparent 65%)' }} />

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, y: 10, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 260, damping: 26 }}
            className="relative w-full max-w-lg overflow-hidden rounded-[28px] border border-white/10 bg-[rgba(9,14,26,.82)] shadow-[0_40px_120px_-40px_rgba(124,92,255,.55)]"
          >
            <div className="relative h-44 sm:h-48">
              <UploadScannerScene scanning className="absolute inset-0 h-full w-full" />
              <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,transparent_55%,rgba(9,14,26,.95))]" />
              <div className="absolute bottom-3 left-0 right-0 flex justify-center">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/30 px-3 py-1.5 text-[11px] font-semibold text-ink backdrop-blur">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-70" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-300" />
                  </span>
                  Crafting {questionCount} questions
                </span>
              </div>
            </div>

            <div className="relative px-6 pb-7 pt-2 text-center">
              <p className="font-display text-xl font-semibold text-ink">
                Building your interview{name ? `, ${String(name).split(' ')[0]}` : ''}
              </p>
              <div className="mt-1 flex items-center justify-center gap-1.5 text-xs font-medium text-ink-muted">
                <Brain className="h-3.5 w-3.5 text-violet-300" aria-hidden /> {stacksLabel}
              </div>

              <div className="mt-5 flex min-h-[2.5rem] items-center justify-center" aria-live="polite">
                <AnimatePresence mode="wait">
                  <motion.p
                    key={index}
                    initial={reduce ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduce ? undefined : { opacity: 0, y: -8 }}
                    transition={{ duration: 0.3 }}
                    className="text-sm font-medium text-ink"
                  >
                    {MESSAGES[index]}
                  </motion.p>
                </AnimatePresence>
              </div>

              <div className="mx-auto mt-4 flex max-w-xs items-center gap-2">
                <span className="h-1 flex-1 overflow-hidden rounded-full bg-white/[0.07]">
                  <motion.span
                    className="block h-full rounded-full bg-[linear-gradient(90deg,#7c5cff,#22d3ee,#a3e635)]"
                    initial={{ width: '6%' }}
                    animate={{ width: index === MESSAGES.length - 1 ? '94%' : `${18 + index * 17}%` }}
                    transition={{ duration: 1.1, ease: 'easeOut' }}
                  />
                </span>
                <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-300" aria-hidden />
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[11px] text-ink-muted">
                <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1">
                  <ShieldCheck className="h-3 w-3 text-lime-300" aria-hidden /> No answers in your browser
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1">
                  <Sparkles className="h-3 w-3 text-violet-300" aria-hidden />
                  {timed ? `${formatDuration(questionCount * timePerQ)} focus mode` : 'Untimed practice'}
                </span>
              </div>

              <p className="mt-4 text-[11px] leading-relaxed text-ink-muted/80">
                This usually takes 20–60 seconds. Keep this tab open — we&apos;ll drop you straight into the test.
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
