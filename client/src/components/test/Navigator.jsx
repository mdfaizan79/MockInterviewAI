import { Flag, Grid3X3, ListChecks } from 'lucide-react'
import { cx } from '../ui/cx'

export default function Navigator({
  questions = [],
  currentIdx = 0,
  answers = {},
  flagged = new Set(),
  onSelect,
  variant = 'sidebar',
}) {
  if (!questions.length) return null

  const answeredCount = questions.filter(question => Boolean(answers[question.id])).length
  const flaggedCount = questions.filter(question => flagged.has(question.id)).length
  const percent = Math.round((answeredCount / questions.length) * 100)

  const stateOf = (question, index) => {
    if (index === currentIdx) return 'current'
    if (flagged.has(question.id)) return 'flagged'
    if (answers[question.id]) return 'answered'
    return 'todo'
  }

  const btnClass = (state) => cx(
    'relative flex items-center justify-center rounded-xl border text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
    state === 'current' && 'border-violet-400/70 bg-violet-500 text-white shadow-[0_0_24px_-8px_rgba(124,92,255,.9)]',
    state === 'answered' && 'border-lime-400/25 bg-lime-400/10 text-lime-300 hover:border-lime-400/50',
    state === 'flagged' && 'border-amber-400/35 bg-amber-400/10 text-amber-300 hover:border-amber-400/60',
    state === 'todo' && 'border-white/10 bg-white/[0.03] text-ink-muted hover:border-violet-400/30 hover:text-ink',
  )

  if (variant === 'bar') {
    return (
      <div className="card min-w-0 p-3.5">
        <div className="mb-2.5 flex items-center justify-between gap-3">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-ink-muted">
            <Grid3X3 className="h-3.5 w-3.5" aria-hidden /> Question map
          </p>
          <p className="text-[11px] font-medium text-ink-muted">
            <span className="font-mono font-semibold text-ink">{answeredCount}</span>/{questions.length} answered
          </p>
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Questions">
          {questions.map((question, index) => (
            <button
              key={question.id}
              type="button"
              role="tab"
              aria-selected={index === currentIdx}
              aria-label={`Question ${index + 1}${answers[question.id] ? ', answered' : ''}${flagged.has(question.id) ? ', flagged' : ''}`}
              onClick={() => onSelect(index)}
              className={cx(btnClass(stateOf(question, index)), 'h-11 w-11 shrink-0')}
            >
              {index + 1}
              {flagged.has(question.id) && index !== currentIdx && (
                <span className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden />
              )}
            </button>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="card min-w-0 p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-ink-muted">
          <Grid3X3 className="h-3.5 w-3.5" aria-hidden /> Question map
        </p>
        <span className="font-mono text-[11px] font-semibold text-ink">{currentIdx + 1}/{questions.length}</span>
      </div>

      <div className="grid grid-cols-5 gap-1.5 xs:grid-cols-6 sm:grid-cols-5" role="tablist" aria-label="Questions">
        {questions.map((question, index) => (
          <button
            key={question.id}
            type="button"
            role="tab"
            aria-selected={index === currentIdx}
            aria-label={`Question ${index + 1}${answers[question.id] ? ', answered' : ''}${flagged.has(question.id) ? ', flagged' : ''}`}
            onClick={() => onSelect(index)}
            className={cx(btnClass(stateOf(question, index)), 'aspect-square w-full')}
          >
            {index + 1}
            {flagged.has(question.id) && index !== currentIdx && (
              <Flag className="absolute right-0.5 top-0.5 h-2 w-2 fill-current text-amber-400" aria-hidden />
            )}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-2 border-t border-white/[0.06] pt-3">
        <div className="flex items-center justify-between text-[10px]">
          <span className="flex items-center gap-1.5 text-ink-muted"><span className="h-2 w-2 rounded-full bg-violet-500" /> Current</span>
          <span className="flex items-center gap-1.5 text-ink-muted"><span className="h-2 w-2 rounded-full bg-lime-400" /> Answered</span>
          <span className="flex items-center gap-1.5 text-ink-muted"><span className="h-2 w-2 rounded-full bg-amber-400" /> Flagged</span>
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between text-[10px] font-medium text-ink-muted">
            <span className="flex items-center gap-1"><ListChecks className="h-3 w-3" aria-hidden /> Completion</span>
            <span className="font-mono font-semibold text-ink">{percent}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
            <div className="h-full rounded-full bg-[linear-gradient(90deg,#a3e635,#22d3ee)] transition-all duration-500" style={{ width: `${percent}%` }} />
          </div>
        </div>
        {flaggedCount > 0 && (
          <p className="flex items-center gap-1.5 text-[10px] font-medium text-amber-300">
            <Flag className="h-3 w-3" aria-hidden /> {flaggedCount} flagged for review
          </p>
        )}
      </div>
    </div>
  )
}
