import { useEffect, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import Button from '../ui/Button'
import Modal from '../ui/Modal'
import { cx } from '../ui/cx'

const clamp = (next) => Math.min(20, Math.max(1, next))

/**
 * Weekly-goal editor. The hero already shows the ring and progress, so this
 * dialog is the only place the goal is changed. It stays a child of the page so
 * saving can refresh the aggregate payload.
 */
export default function GoalModal({ open, week, onClose, onSave, saving = false }) {
  const [value, setValue] = useState(week?.goal || 3)

  useEffect(() => {
    if (open) setValue(week?.goal || 3)
  }, [open, week?.goal])

  const submit = async () => {
    const saved = await onSave?.(value)
    if (saved !== false) onClose?.()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Weekly goal"
      description="How many sessions do you want to finish each week? Counted in IST."
      size="sm"
    >
      <div className="flex flex-wrap items-center justify-center gap-4 py-4">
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
              'inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
              value === preset
                ? 'border-violet-400/45 bg-violet-400/15 text-violet-100'
                : 'border-[var(--glass-border)] text-ink-muted hover:text-ink',
            )}
          >
            {preset}
          </button>
        ))}
      </div>
      <div className="mt-5 flex flex-col-reverse gap-2 xs:flex-row xs:justify-end">
        <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
        <Button size="sm" loading={saving} onClick={submit}>Save goal</Button>
      </div>
    </Modal>
  )
}
