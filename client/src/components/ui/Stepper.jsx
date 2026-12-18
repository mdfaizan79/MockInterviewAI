import { Check } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import { cx } from './cx'

/**
 * steps: [{ id, label, description?, icon? }]
 * current: index of the active step
 */
export default function Stepper({
  steps = [],
  current = 0,
  onStepClick,
  maxReached = current,
  className = '',
  vertical = false,
}) {
  const reduce = useReducedMotion()
  const activeStep = steps[current] || steps[0]

  return (
    <div className={cx('min-w-0 max-w-full', className)}>
      <div className="mb-2.5 flex min-w-0 items-center gap-2 text-xs sm:hidden" aria-live="polite">
        <span className="shrink-0 rounded-full border border-violet-400/30 bg-violet-400/10 px-2.5 py-1 font-bold text-violet-200">
          Step {Math.min(current + 1, steps.length)} of {steps.length}
        </span>
        {activeStep && <span className="min-w-0 truncate font-semibold text-ink">{activeStep.label}</span>}
      </div>
      <ol
        className={cx(vertical ? 'flex flex-col gap-0' : 'flex items-center gap-1 sm:gap-2', 'max-w-full', vertical && className)}
        aria-label="Progress steps"
      >
        {steps.map((step, index) => {
          const state = index < current ? 'done' : index === current ? 'active' : 'todo'
          const clickable = Boolean(onStepClick) && index <= maxReached && index !== current
          const Icon = step.icon
          return (
            <li key={step.id} className={cx('relative min-w-0', vertical ? 'flex gap-3' : 'flex flex-1 items-center gap-1.5 sm:gap-2')}>
              <button
                type="button"
                onClick={() => clickable && onStepClick(index)}
                disabled={!clickable}
                aria-label={`${step.label}${state === 'active' ? ', current step' : ''}`}
                aria-current={state === 'active' ? 'step' : undefined}
                className={cx(
                  'group flex min-h-11 min-w-11 items-center gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
                  clickable ? 'cursor-pointer' : 'cursor-default',
                )}
              >
                <span
                  className={cx(
                    'relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border text-xs font-bold transition-all sm:h-9 sm:w-9',
                    state === 'done' && 'border-lime-400/40 bg-lime-400/15 text-lime-300',
                    state === 'active' && 'border-violet-400/60 bg-[linear-gradient(135deg,#7c5cff,#22d3ee)] text-white shadow-[0_0_20px_rgba(124,92,255,.55)]',
                    state === 'todo' && 'border-white/10 bg-white/[0.04] text-ink-muted',
                  )}
                >
                  {state === 'done' ? <Check className="h-4 w-4" aria-hidden /> : Icon ? <Icon className="h-4 w-4" aria-hidden /> : index + 1}
                  {state === 'active' && !reduce && (
                    <motion.span
                      layoutId={`step-glow-${steps.length}`}
                      className="absolute -inset-1 rounded-full border border-violet-400/30"
                      aria-hidden
                    />
                  )}
                </span>
                <span className="hidden min-w-0 sm:block">
                  <span className={cx('block truncate text-xs font-semibold', state === 'todo' ? 'text-ink-muted' : 'text-ink')}>{step.label}</span>
                  {step.description && <span className="block truncate text-[11px] text-ink-muted">{step.description}</span>}
                </span>
              </button>
              {!vertical && index < steps.length - 1 && (
                <span className={cx('h-px min-w-2 flex-1 rounded-full', index < current ? 'bg-lime-400/40' : 'bg-white/10')} aria-hidden />
              )}
              {vertical && index < steps.length - 1 && (
                <span className={cx('absolute left-[1.375rem] top-11 h-[calc(100%-1.5rem)] w-px', index < current ? 'bg-lime-400/30' : 'bg-white/10')} aria-hidden />
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
