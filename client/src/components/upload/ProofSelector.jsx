import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  CheckCircle2, ChevronRight, Info, Lock, ShieldCheck, Sparkles,
} from 'lucide-react'
import { canonicalSkill } from '../../utils/skills'
import { cx } from '../ui/cx'

export default function ProofSelector({
  matchedSkills = [],
  selected = [],
  slots = 1,
  depth = 1,
  questionCount = 10,
  onToggle,
  onSkip,
  className = '',
}) {
  const reduce = useReducedMotion()
  const selectedCanonical = new Set(selected.map(canonicalSkill))
  const proofCount = selected.length * depth
  const generalCount = Math.max(0, questionCount - proofCount)

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cx('relative min-w-0 overflow-hidden rounded-3xl border border-violet-400/25 bg-[linear-gradient(150deg,rgba(124,92,255,.1),rgba(34,211,238,.04)_55%,transparent)] p-4 xs:p-5 sm:p-6', className)}
    >
      <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-violet-500/15 blur-3xl" />

      <div className="relative">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-violet-400/30 bg-violet-400/10 text-violet-200">
              <ShieldCheck className="h-4 w-4" aria-hidden />
            </span>
            <div>
              <h3 className="break-words-safe font-display text-base font-semibold text-ink">Resume Proof Score</h3>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-violet-300/80">Optional deep verification</p>
            </div>
          </div>
          <span className="rounded-full border border-violet-400/25 bg-violet-400/10 px-2.5 py-1 font-mono text-[11px] font-bold text-violet-200">
            {selected.length}/{matchedSkills.length}
          </span>
        </div>

        <p className="mt-3 break-words-safe text-sm leading-relaxed text-ink-muted">
          {selected.length
            ? `Each chosen skill gets ${depth} increasingly deep question${depth === 1 ? '' : 's'}, then gets labelled Proven, Shaky or Not Shown.`
            : `Pick the skills you want to prove. Your ${questionCount}-question round can verify up to ${slots} skill${slots === 1 ? '' : 's'}.`}
        </p>

        <Link
          to="/project-deepdive"
          className="mt-2 inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-cyan-300 transition hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
        >
          Or go deeper on a resume project <ChevronRight className="h-3.5 w-3.5" aria-hidden />
        </Link>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {matchedSkills.map(skill => {
            const active = selectedCanonical.has(canonicalSkill(skill))
            const atLimit = !active && selected.length >= slots
            return (
              <button
                key={skill}
                type="button"
                aria-pressed={active}
                onClick={() => onToggle?.(skill)}
                disabled={atLimit}
                title={atLimit ? `This test can verify up to ${slots} skills` : skill}
                className={cx(
                  'inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
                  active
                    ? 'border-violet-400/60 bg-violet-500/90 text-white shadow-[0_10px_30px_-14px_rgba(124,92,255,.9)]'
                    : atLimit
                      ? 'cursor-not-allowed border-white/[0.06] bg-white/[0.02] text-ink-muted/40'
                      : 'border-white/10 bg-white/[0.03] text-ink-muted hover:border-violet-400/40 hover:text-ink',
                )}
              >
                {active
                  ? <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                  : atLimit
                    ? <Lock className="h-3 w-3" aria-hidden />
                    : <ShieldCheck className="h-3.5 w-3.5" aria-hidden />}
                {skill}
              </button>
            )
          })}
        </div>

        {matchedSkills.length > slots && (
          <p className="mt-3 break-words-safe rounded-xl border border-amber-400/20 bg-amber-400/[0.07] px-3 py-2 text-[11px] font-medium leading-relaxed text-amber-200/90">
            This round can only verify {slots} skill{slots === 1 ? '' : 's'}. Choose the ones that matter most for the role.
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3 text-[11px] font-medium">
          <span className="text-ink-muted">
            {selected.length
              ? `${generalCount} general + ${proofCount} proof question${proofCount === 1 ? '' : 's'}`
              : 'No proof skills — this round uses general questions only.'}
          </span>
          {selected.length > 0 && (
            <button
              type="button"
              onClick={onSkip}
              className="inline-flex min-h-11 items-center rounded-lg px-3 py-1 font-semibold text-ink-muted transition hover:bg-rose-400/10 hover:text-rose-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
            >
              Skip proof
            </button>
          )}
        </div>

        {!selected.length && matchedSkills.length > 0 && (
          <p className="mt-3 flex items-start gap-1.5 break-words-safe text-[11px] leading-relaxed text-ink-muted">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-300" aria-hidden />
            Proof questions are what turn a practice score into evidence you can show a recruiter.
          </p>
        )}
        {!matchedSkills.length && (
          <p className="mt-3 flex items-start gap-1.5 break-words-safe text-[11px] leading-relaxed text-ink-muted">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden />
            None of your resume skills overlap with the selected stack yet. Add a matching stack on the previous step, or continue with general questions.
          </p>
        )}
      </div>
    </motion.div>
  )
}
