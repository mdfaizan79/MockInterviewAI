import { motion, useReducedMotion } from 'framer-motion'
import {
  Code2, Flag, ListChecks, MessageSquareText, ShieldCheck, ToggleLeft, Type,
} from 'lucide-react'
import Badge from '../ui/Badge'
import CodeBlock from '../ui/CodeBlock'
import { cx } from '../ui/cx'

const TYPE_META = {
  mcq: { label: 'Multiple choice', icon: ListChecks, tone: 'violet' },
  true_false: { label: 'True / False', icon: ToggleLeft, tone: 'cyan' },
  fill_blank: { label: 'Fill the blank', icon: Type, tone: 'amber' },
  short_answer: { label: 'Explain', icon: MessageSquareText, tone: 'magenta' },
  code_output: { label: 'Code output', icon: Code2, tone: 'lime' },
}

const DIFF_TONE = { easy: 'easy', medium: 'medium', hard: 'hard' }

const optionLetter = (option, index) =>
  option.match(/^([A-D])\)/)?.[1] || String.fromCharCode(65 + index)

export default function QuestionView({
  question,
  answer = '',
  onAnswer,
  flagged = false,
  onToggleFlag,
  index = 0,
  total = 0,
  showKeyboardHints = true,
}) {
  const reduce = useReducedMotion()
  if (!question) return null

  const meta = TYPE_META[question.type] || { label: question.type, icon: ListChecks, tone: 'neutral' }
  const TypeIcon = meta.icon
  const raw = typeof question.question === 'string' ? question.question : ''
  const codeMatch = raw.match(/```[\s\S]*?```/)
  const questionText = raw.replace(/```[\s\S]*?```/, '').trim()
  const codeContent = codeMatch ? codeMatch[0].replace(/```\w*\n?/, '').replace(/```/, '').trim() : null
  const isChoice = ['mcq', 'true_false', 'code_output'].includes(question.type)

  return (
    <motion.article
      key={question.id}
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduce ? undefined : { opacity: 0, y: -10 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      className="card relative min-w-0 w-full overflow-hidden p-4 xs:p-5 sm:p-7 lg:p-9"
      aria-labelledby={`question-${question.id}`}
    >
      <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-violet-500/[0.07] blur-3xl" />

      <div className="relative">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={meta.tone} icon={TypeIcon}>{meta.label}</Badge>
            {question.difficulty && (
              <Badge tone={DIFF_TONE[question.difficulty] || 'neutral'} className="capitalize">
                {question.difficulty}
              </Badge>
            )}
            {question.tech && <Badge tone="neutral">{question.tech}</Badge>}
            {question.proofSkill && (
              <Badge tone="violet" icon={ShieldCheck}>
                Proof · {question.proofSkill} · D{question.proofDepth}
              </Badge>
            )}
          </div>
          <button
            type="button"
            onClick={onToggleFlag}
            aria-pressed={flagged}
            className={cx(
              'inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
              flagged
                ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                : 'border-white/10 bg-white/[0.03] text-ink-muted hover:border-amber-400/30 hover:text-ink',
            )}
          >
            <Flag className={cx('h-3.5 w-3.5', flagged && 'fill-current')} aria-hidden />
            {flagged ? 'Flagged' : 'Flag for review'}
          </button>
        </div>

        <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-ink-muted">
          Question {index + 1}{total ? ` of ${total}` : ''}
        </p>
        <h2 id={`question-${question.id}`} className="break-words-safe font-display text-base font-semibold leading-relaxed text-ink xs:text-lg sm:text-xl lg:text-[1.4rem] lg:leading-[1.55]">
          {questionText}
        </h2>

        {codeContent && (
          <div className="mt-5">
            <CodeBlock code={codeContent} language="javascript" filename="snippet.js" maxHeight="22rem" />
          </div>
        )}

        {isChoice && question.options?.length > 0 && (
          <div className="mt-6 grid gap-2" role="group" aria-label="Answer options">
            {question.options.map((option, optionIndex) => {
              const key = optionLetter(option, optionIndex)
              const selected = answer === key || answer === option
              const display = option.replace(/^[A-D]\)\s*/, '')
              const badge = question.type === 'true_false'
                ? (optionIndex === 0 ? 'T' : 'F')
                : key
              return (
                <button
                  key={`${key}-${optionIndex}`}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onAnswer?.(question.type === 'true_false' ? option : key)}
                  className={cx(
                    'group flex min-h-14 w-full min-w-0 items-start gap-3 rounded-2xl border px-3.5 py-3.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)] sm:px-4',
                    selected
                      ? 'border-violet-400/60 bg-violet-400/12 shadow-[0_16px_40px_-24px_rgba(124,92,255,.9)]'
                      : 'border-white/10 bg-white/[0.025] hover:border-violet-400/30 hover:bg-white/[0.045]',
                  )}
                >
                  <span className={cx(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-xs font-bold transition',
                    selected
                      ? 'border-violet-300/50 bg-violet-500 text-white'
                      : 'border-white/10 bg-white/[0.04] text-ink-muted group-hover:text-ink',
                  )}>
                    {badge}
                  </span>
                  <span className={cx('min-w-0 flex-1 break-words-safe pt-0.5 text-base font-medium leading-relaxed', selected ? 'text-ink' : 'text-ink-muted group-hover:text-ink')}>
                    {display}
                  </span>
                </button>
              )
            })}
          </div>
        )}

        {question.type === 'fill_blank' && (
          <div className="mt-6">
            <label htmlFor={`answer-${question.id}`} className="mb-1.5 block text-xs font-semibold text-ink-muted">
              Your answer
            </label>
            <input
              id={`answer-${question.id}`}
              value={answer}
              onChange={event => onAnswer?.(event.target.value)}
              placeholder="Type the missing word or phrase…"
              autoComplete="off"
              enterKeyHint="done"
              className="input min-h-11 text-base font-semibold"
            />
          </div>
        )}

        {question.type === 'short_answer' && (
          <div className="mt-6">
            <label htmlFor={`answer-${question.id}`} className="mb-1.5 block text-xs font-semibold text-ink-muted">
              Explain your answer
            </label>
            <textarea
              id={`answer-${question.id}`}
              value={answer}
              onChange={event => onAnswer?.(event.target.value)}
              placeholder="Explain in 2–3 sentences. Be specific about trade-offs and real-world impact."
              rows={5}
              maxLength={500}
              enterKeyHint="done"
              className="input resize-y text-base leading-relaxed"
            />
            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-ink-muted">
                AI grades accuracy and clarity
              </p>
              <p className={cx('font-mono text-[11px]', answer.length > 450 ? 'text-amber-300' : 'text-ink-muted')}>
                {answer.length}/500
              </p>
            </div>
          </div>
        )}

        {showKeyboardHints && (
          <div className="mt-6 hidden flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-white/[0.06] pt-3 text-[10px] font-medium text-ink-muted/80 sm:flex">
          <span className="inline-flex items-center gap-1.5"><kbd className="rounded border border-white/15 bg-white/[0.04] px-1.5 py-0.5 font-mono">J</kbd><kbd className="rounded border border-white/15 bg-white/[0.04] px-1.5 py-0.5 font-mono">K</kbd> move</span>
          <span className="inline-flex items-center gap-1.5"><kbd className="rounded border border-white/15 bg-white/[0.04] px-1.5 py-0.5 font-mono">F</kbd> flag</span>
          {isChoice && <span className="inline-flex items-center gap-1.5"><kbd className="rounded border border-white/15 bg-white/[0.04] px-1.5 py-0.5 font-mono">1–4</kbd> choose</span>}
          <span className="inline-flex items-center gap-1.5"><kbd className="rounded border border-white/15 bg-white/[0.04] px-1.5 py-0.5 font-mono">⌘↵</kbd> submit</span>
          </div>
        )}
      </div>
    </motion.article>
  )
}
