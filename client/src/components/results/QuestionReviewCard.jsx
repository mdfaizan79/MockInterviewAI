import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  AlertCircle, AlertTriangle, CheckCircle2, ChevronDown, Flag, Lightbulb,
  ShieldCheck, XCircle,
} from 'lucide-react'
import Badge from '../ui/Badge'
import CodeBlock from '../ui/CodeBlock'
import { cx } from '../ui/cx'

const statusOf = (q) => {
  const correct = Boolean(q.correct) || Number(q.partialScore) >= 0.8
  if (correct) return 'correct'
  if (Number(q.partialScore) >= 0.4) return 'partial'
  return 'wrong'
}

const STATUS = {
  correct: {
    icon: CheckCircle2,
    label: 'Correct',
    points: '+1',
    ring: 'border-lime-400/25 bg-lime-400/[0.05]',
    text: 'text-lime-300',
    tone: 'lime',
  },
  partial: {
    icon: AlertTriangle,
    label: 'Partial',
    points: '~0.5',
    ring: 'border-amber-400/25 bg-amber-400/[0.05]',
    text: 'text-amber-300',
    tone: 'amber',
  },
  wrong: {
    icon: XCircle,
    label: 'Incorrect',
    points: '0',
    ring: 'border-rose-400/25 bg-rose-400/[0.05]',
    text: 'text-rose-300',
    tone: 'rose',
  },
}

export default function QuestionReviewCard({ q, index = 0 }) {
  const reduce = useReducedMotion()
  const [open, setOpen] = useState(false)
  if (!q) return null

  const status = statusOf(q)
  const meta = STATUS[status]
  const Icon = meta.icon
  const raw = typeof q.question === 'string' ? q.question : ''
  const codeMatch = raw.match(/```[\s\S]*?```/)
  const questionText = raw.replace(/```[\s\S]*?```/, '').trim()
  const codeContent = codeMatch ? codeMatch[0].replace(/```\w*\n?/, '').replace(/```/, '').trim() : null
  const evaluation = q.aiEvaluation

  return (
    <article className={cx('min-w-0 overflow-hidden rounded-2xl border transition-colors', meta.ring)}>
      <button
        type="button"
        onClick={() => setOpen(value => !value)}
        aria-expanded={open}
        className="flex min-h-11 w-full min-w-0 items-start gap-3 p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
      >
        <Icon className={cx('mt-0.5 h-5 w-5 shrink-0', meta.text)} aria-hidden />
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Q{index + 1}</span>
            <Badge tone={meta.tone} className="max-w-full break-words-safe">{meta.label}</Badge>
            {q.tech && <Badge tone="neutral" className="max-w-full break-words-safe">{q.tech}</Badge>}
            {q.difficulty && <Badge tone={q.difficulty} className="max-w-full break-words-safe">{q.difficulty}</Badge>}
            {q.proofSkill && <Badge tone="violet" icon={ShieldCheck} className="max-w-full break-words-safe">Proof · D{q.proofDepth}</Badge>}
            {q.flagged && <Badge tone="amber" icon={Flag} className="max-w-full break-words-safe">Flagged</Badge>}
            <span className={cx('ml-auto shrink-0 font-mono text-[11px] font-bold', meta.text)}>{meta.points}</span>
          </div>
          <p className="mt-1.5 line-clamp-2 break-words-safe text-sm font-medium leading-relaxed text-ink">{questionText}</p>
        </div>
        <ChevronDown className={cx('mt-1 h-4 w-4 shrink-0 text-ink-muted transition-transform', open && 'rotate-180')} aria-hidden />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={reduce ? false : { height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={reduce ? undefined : { height: 0, opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.22, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            <div className="min-w-0 space-y-4 border-t border-white/[0.06] p-4">
              {codeContent && <CodeBlock code={codeContent} language="code" filename="snippet" maxHeight="20rem" />}

              <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="min-w-0 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3">
                  <p className="mb-1 break-words-safe text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">Your answer</p>
                  <p className={cx('flex min-w-0 items-start gap-1.5 break-words-safe whitespace-pre-wrap text-sm font-medium leading-relaxed', meta.text)}>
                    {q.userAnswer
                      ? <span className="min-w-0 break-words-safe">{q.userAnswer}</span>
                      : <em className="text-ink-muted">No answer</em>}
                  </p>
                </div>
                <div className="min-w-0 rounded-2xl border border-lime-400/15 bg-lime-400/[0.04] p-3">
                  <p className="mb-1 break-words-safe text-[10px] font-bold uppercase tracking-[0.14em] text-lime-300/80">Correct answer</p>
                  <p className="flex min-w-0 items-start gap-1.5 break-words-safe whitespace-pre-wrap text-sm font-medium leading-relaxed text-lime-200">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                    <span className="min-w-0 break-words-safe">{q.correctAnswer || '—'}</span>
                  </p>
                </div>
              </div>

              {evaluation?.specificFeedback && (
                <p className="break-words-safe whitespace-pre-wrap border-l-2 border-violet-400/50 pl-3 text-sm italic leading-relaxed text-ink-muted">
                  {evaluation.specificFeedback}
                </p>
              )}

              {(evaluation?.whatWasRight?.length > 0 || evaluation?.whatWasMissing?.length > 0) && (
                <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
                  {evaluation.whatWasRight?.length > 0 && (
                    <div className="min-w-0 rounded-2xl border border-lime-400/15 bg-lime-400/[0.04] p-3">
                      <p className="mb-1.5 flex min-w-0 items-start gap-1.5 break-words-safe text-[10px] font-bold uppercase tracking-[0.14em] text-lime-300">
                        <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0" aria-hidden /> <span className="min-w-0 break-words-safe">What worked</span>
                      </p>
                      <ul className="min-w-0 space-y-1">
                        {evaluation.whatWasRight.map((item, i) => (
                          <li key={i} className="flex min-w-0 items-start gap-1.5 break-words-safe text-xs leading-relaxed text-ink-muted">
                            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-lime-300" aria-hidden /> <span className="min-w-0 break-words-safe">{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {evaluation.whatWasMissing?.length > 0 && (
                    <div className="min-w-0 rounded-2xl border border-amber-400/15 bg-amber-400/[0.04] p-3">
                      <p className="mb-1.5 flex min-w-0 items-start gap-1.5 break-words-safe text-[10px] font-bold uppercase tracking-[0.14em] text-amber-300">
                        <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" aria-hidden /> <span className="min-w-0 break-words-safe">What was missing</span>
                      </p>
                      <ul className="min-w-0 space-y-1">
                        {evaluation.whatWasMissing.map((item, i) => (
                          <li key={i} className="flex min-w-0 items-start gap-1.5 break-words-safe text-xs leading-relaxed text-ink-muted">
                            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-300" aria-hidden /> <span className="min-w-0 break-words-safe">{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {evaluation?.idealAnswer && (
                <div className="min-w-0 rounded-2xl border border-cyan-400/15 bg-cyan-400/[0.04] p-3">
                  <p className="mb-1 break-words-safe text-[10px] font-bold uppercase tracking-[0.14em] text-cyan-300">Ideal answer</p>
                  <p className="break-words-safe whitespace-pre-wrap text-sm leading-relaxed text-ink-muted">{evaluation.idealAnswer}</p>
                </div>
              )}

              {q.explanation && (
                <div className="min-w-0 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3">
                  <p className="mb-1 break-words-safe text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">Explanation</p>
                  <p className="break-words-safe whitespace-pre-wrap text-sm leading-relaxed text-ink-muted">{q.explanation}</p>
                </div>
              )}

              {q.whyOthersWrong && Object.keys(q.whyOthersWrong).length > 0 && (
                <div className="min-w-0">
                  <p className="mb-1.5 break-words-safe text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">Why the other options fail</p>
                  <ul className="min-w-0 space-y-1.5">
                    {Object.entries(q.whyOthersWrong).map(([option, reason]) => (
                      <li key={option} className="flex min-w-0 items-start gap-2 break-words-safe text-xs leading-relaxed">
                        <span className="shrink-0 font-mono font-bold text-rose-300">{option})</span>
                        <span className="min-w-0 break-words-safe text-ink-muted">{reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {q.realWorldContext && (
                <div className="min-w-0 rounded-2xl border border-violet-400/15 bg-violet-400/[0.05] p-3">
                  <p className="mb-1 flex min-w-0 items-start gap-1.5 break-words-safe text-[10px] font-bold uppercase tracking-[0.14em] text-violet-300">
                    <Lightbulb className="mt-0.5 h-3 w-3 shrink-0" aria-hidden /> <span className="min-w-0 break-words-safe">Real-world context</span>
                  </p>
                  <p className="break-words-safe whitespace-pre-wrap text-sm leading-relaxed text-ink-muted">{q.realWorldContext}</p>
                </div>
              )}

              {(q.topicsToStudy?.length > 0 || q.resources?.length > 0) && (
                <div className="flex min-w-0 flex-col gap-4 border-t border-white/[0.06] pt-3 xs:flex-row xs:flex-wrap">
                  {q.topicsToStudy?.length > 0 && (
                    <div className="min-w-0">
                      <p className="mb-1 break-words-safe text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">Topics to study</p>
                      <div className="flex min-w-0 flex-wrap gap-1">
                        {q.topicsToStudy.map(topic => <Badge key={topic} tone="neutral" className="max-w-full break-words-safe">{topic}</Badge>)}
                      </div>
                    </div>
                  )}
                  {q.resources?.length > 0 && (
                    <div className="min-w-0">
                      <p className="mb-1 break-words-safe text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">Resources</p>
                      <div className="flex min-w-0 flex-wrap gap-1">
                        {q.resources.map((resource, i) => <Badge key={i} tone="cyan" className="max-w-full break-words-safe">{resource}</Badge>)}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  )
}
