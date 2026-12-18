import { lazy, Suspense, useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { AlertCircle, Brain, RefreshCw, ShieldCheck, WifiOff } from 'lucide-react'
import Button from '../ui/Button'
import { formatClock } from '../../lib/formatters'
import { useCanRender3D } from '../visuals/useCanRender3D'

const TestAmbientScene = lazy(() => import('../three/TestAmbientScene'))

const PHASES = {
  submitting: {
    title: 'Sending your answers',
    steps: [
      'Encrypting your answer sheet…',
      'Syncing with the evaluation engine…',
      'Locking the question set…',
    ],
  },
  evaluating: {
    title: 'Evaluating performance',
    steps: [
      'AI is reading your answers…',
      'Scoring correctness and clarity…',
      'Writing detailed explanations…',
      'Building your improvement plan…',
      'Preparing your resume proof…',
    ],
  },
}

export default function EvaluatingScreen({
  phase = 'evaluating',
  error = '',
  hint = '',
  onRetry,
  onExit,
  offline = false,
}) {
  const reduce = useReducedMotion()
  const { allowed: canRender3D } = useCanRender3D()
  const [tick, setTick] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const config = PHASES[phase] || PHASES.evaluating

  useEffect(() => {
    const stepId = window.setInterval(() => setTick(current => current + 1), 3400)
    const clockId = window.setInterval(() => setElapsed(current => current + 1), 1000)
    return () => {
      window.clearInterval(stepId)
      window.clearInterval(clockId)
    }
  }, [])

  const message = config.steps[tick % config.steps.length]

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-4 pt-safe pb-safe py-16 text-center">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        {canRender3D && (
          <Suspense fallback={null}>
            <TestAmbientScene urgency={0.2} className="absolute inset-0 h-full w-full opacity-40" />
          </Suspense>
        )}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_35%,rgba(124,92,255,.18),transparent_65%)]" />
      </div>

      <motion.div
        initial={reduce ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative w-full max-w-md"
      >
        <div className="relative mx-auto mb-6 flex h-20 w-20 items-center justify-center">
          <span className="absolute inset-0 rounded-[26px] border border-violet-400/30 bg-violet-400/10" />
          {!reduce && <span className="absolute inset-0 animate-ping rounded-[26px] border border-violet-400/30 motion-reduce:animate-none" />}
          <Brain className="h-9 w-9 text-violet-200" aria-hidden />
        </div>

        <h1 className="break-words-safe font-display text-xl font-semibold text-ink xs:text-2xl sm:text-3xl">
          {error ? 'Evaluation update' : config.title}
        </h1>
        {!error && hint && <p className="mt-1 text-xs font-medium text-ink-muted">{hint}</p>}

        {error ? (
          <div className="mt-5">
            <p className="mx-auto flex max-w-sm items-start justify-center gap-2 break-words-safe rounded-2xl border border-rose-400/25 bg-rose-400/10 px-4 py-3 text-left text-sm leading-relaxed text-rose-200">
              {offline ? <WifiOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />}
              {error}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              {onRetry && (
                <Button onClick={onRetry} variant="secondary">
                  <RefreshCw className="h-4 w-4" /> Try again
                </Button>
              )}
              {onExit && (
                <Button onClick={onExit} variant="ghost">
                  Back to history
                </Button>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="mt-4 flex min-h-[2.75rem] items-center justify-center" aria-live="polite">
              <AnimatePresence mode="wait">
                <motion.p
                  key={message}
                  initial={reduce ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduce ? undefined : { opacity: 0, y: -8 }}
                  transition={{ duration: 0.3 }}
                  className="text-sm font-medium text-ink-muted"
                >
                  {message}
                </motion.p>
              </AnimatePresence>
            </div>

            <div className="mx-auto mt-5 flex max-w-xs items-center justify-center gap-1.5" aria-hidden>
              {config.steps.map((step, index) => (
                <span
                  key={step}
                  className={`h-1.5 rounded-full transition-all duration-500 ${
                    index === tick % config.steps.length
                      ? 'w-6 bg-[linear-gradient(90deg,#7c5cff,#22d3ee)]'
                      : 'w-1.5 bg-white/15'
                  }`}
                />
              ))}
            </div>

            <p className="mt-6 flex items-center justify-center gap-1.5 font-mono text-xs text-ink-muted">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-70 motion-reduce:animate-none" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan-300" />
              </span>
              {phase === 'submitting' ? 'Submitting' : 'Evaluating'} · {formatClock(elapsed)}
            </p>
            <p className="mx-auto mt-4 max-w-xs break-words-safe text-[11px] leading-relaxed text-ink-muted/80">
              This usually takes 15–30 seconds. Keep this tab open — we&apos;ll open your report automatically.
            </p>
          </>
        )}

        <p className="mt-8 flex items-center justify-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-ink-muted/70">
          <ShieldCheck className="h-3 w-3 text-lime-300" aria-hidden /> Answers encrypted · results private
        </p>
      </motion.div>
    </div>
  )
}
