import { useEffect, useState } from 'react'
import { CalendarCheck2, Minus, Plus, Target } from 'lucide-react'
import Button from '../ui/Button'
import Modal from '../ui/Modal'
import { ProgressRing } from '../ui/Progress'
import { cx } from '../ui/cx'

export default function GoalCard({ week, onSave, saving = false }) {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState(week?.goal || 3)

  useEffect(() => { setValue(week?.goal || 3) }, [week?.goal])

  const safeWeek = week || { completed: 0, goal: 3, percent: 0 }
  const clamp = (next) => Math.min(20, Math.max(1, next))

  const submit = async () => {
    const saved = await onSave?.(value)
    if (saved !== false) setOpen(false)
  }

  return (
    <div className="card h-full p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow"><Target className="h-3.5 w-3.5" aria-hidden /> Weekly goal</p>
          <p className="mt-1 font-display text-base font-semibold text-ink">
            {safeWeek.completed} of {safeWeek.goal} sessions
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">Resets every Monday, counted in IST.</p>
        </div>
        <ProgressRing value={safeWeek.percent} size={68} strokeWidth={6} />
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-[var(--glass-border)] bg-white/[0.03] px-3 py-2.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
          <CalendarCheck2 className="h-3.5 w-3.5 text-lime-300" aria-hidden />
          {safeWeek.completed >= safeWeek.goal ? 'Goal reached' : `${Math.max(0, safeWeek.goal - safeWeek.completed)} to go`}
        </span>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-lg border border-[var(--glass-border)] px-2.5 py-1 text-[11px] font-semibold text-ink-muted transition hover:border-violet-400/35 hover:text-ink"
        >
          Edit goal
        </button>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Weekly goal" description="How many sessions do you want to finish each week?" size="sm">
        <div className="flex items-center justify-center gap-4 py-4">
          <button
            type="button"
            onClick={() => setValue(current => clamp(current - 1))}
            className="btn-icon h-11 w-11"
            aria-label="Decrease weekly goal"
          >
            <Minus className="h-4 w-4" />
          </button>
          <div className="text-center">
            <p className="font-display text-4xl font-bold text-ink">{value}</p>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">sessions / week</p>
          </div>
          <button
            type="button"
            onClick={() => setValue(current => clamp(current + 1))}
            className="btn-icon h-11 w-11"
            aria-label="Increase weekly goal"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
        <div className="flex flex-wrap justify-center gap-1.5">
          {[2, 3, 4, 5, 7].map(preset => (
            <button
              key={preset}
              type="button"
              onClick={() => setValue(preset)}
              aria-pressed={value === preset}
              className={cx(
                'rounded-full border px-3 py-1.5 text-xs font-semibold transition',
                value === preset
                  ? 'border-violet-400/45 bg-violet-400/15 text-violet-100'
                  : 'border-[var(--glass-border)] text-ink-muted hover:text-ink',
              )}
            >
              {preset}
            </button>
          ))}
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={() => setOpen(false)} disabled={saving}>Cancel</Button>
          <Button size="sm" loading={saving} onClick={submit}>Save goal</Button>
        </div>
      </Modal>
    </div>
  )
}
