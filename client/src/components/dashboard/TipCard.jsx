import { useState } from 'react'
import { ChevronLeft, ChevronRight, Lightbulb } from 'lucide-react'

const TIPS = [
  { title: 'Use the STAR spine', body: 'For behavioural answers, state the situation, your task, the action you personally took, and the result with a number.' },
  { title: 'Say the trade-off out loud', body: 'Interviewers hear seniority when you name what your solution costs, not only why it works.' },
  { title: 'Clear due reviews first', body: 'Five minutes on a question you got wrong is worth more than a fresh random round.' },
  { title: 'One measurable result per project', body: 'Latency, users, revenue or time saved. A number makes a claim believable.' },
  { title: 'Explain the why before the how', body: 'Start with the constraint and the decision, then walk through the implementation.' },
  { title: 'Record one answer a day', body: 'The voice round surfaces filler words and pace that typed practice can hide.' },
  { title: 'Target the weakest skill', body: 'The dashboard recommendation is rule-based on your own accuracy, so trust the reason it gives.' },
]

const seed = () => {
  const now = new Date()
  const start = Date.UTC(now.getUTCFullYear(), 0, 0)
  return Math.floor((now.getTime() - start) / 86_400_000) % TIPS.length
}

export default function TipCard() {
  const [index, setIndex] = useState(seed)
  const tip = TIPS[index % TIPS.length]

  return (
    <div className="card relative h-full min-w-0 overflow-hidden p-4 sm:p-5">
      <span aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-amber-400/10 blur-2xl" />
      <div className="relative flex flex-wrap items-start justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-200">
          <Lightbulb className="h-3.5 w-3.5" aria-hidden /> Tip {index + 1} of {TIPS.length}
        </p>
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => setIndex(current => (current - 1 + TIPS.length) % TIPS.length)} className="inline-flex h-11 w-11 items-center justify-center rounded-md text-ink-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]" aria-label="Previous tip">
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => setIndex(current => (current + 1) % TIPS.length)} className="inline-flex h-11 w-11 items-center justify-center rounded-md text-ink-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]" aria-label="Next tip">
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      <h3 className="relative mt-2 break-words-safe font-display text-sm font-semibold text-ink">{tip.title}</h3>
      <p className="relative mt-1 break-words-safe text-xs leading-relaxed text-ink-muted" aria-live="polite">{tip.body}</p>
    </div>
  )
}
