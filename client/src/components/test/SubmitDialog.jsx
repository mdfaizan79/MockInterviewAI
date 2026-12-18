import { AlertCircle, AlertTriangle, CheckCircle2, Clock, Flag, Send } from 'lucide-react'
import Button from '../ui/Button'
import Modal from '../ui/Modal'
import { cx } from '../ui/cx'

const Row = ({ icon: Icon, label, value, tone }) => (
  <div className={cx('flex min-h-11 items-center justify-between gap-3 rounded-2xl border px-3.5 py-3', tone)}>
    <span className="flex min-w-0 items-center gap-2.5 text-sm font-semibold">
      <Icon className="h-4 w-4" aria-hidden /> {label}
    </span>
    <span className="font-mono text-sm font-bold">{value}</span>
  </div>
)

export default function SubmitDialog({
  open,
  onClose,
  onConfirm,
  answered = 0,
  flagged = 0,
  total = 0,
  submitting = false,
  error = '',
  expired = false,
}) {
  const unanswered = Math.max(0, total - answered)

  return (
    <Modal
      open={open}
      onClose={() => { if (!submitting) onClose?.() }}
      title="Submit this interview?"
      description={expired ? 'Time is up — your current answers will be submitted.' : 'You can still go back and change answers after reviewing this summary.'}
      size="sm"
      closeOnBackdrop={!submitting}
      hideClose={submitting}
      footer={(
        <div className="flex flex-col gap-2">
          <Button onClick={onConfirm} loading={submitting} size="lg" className="w-full">
            {!submitting && <Send className="h-4 w-4" />}
            {submitting ? 'Submitting…' : expired ? 'Submit now' : 'Finish & evaluate'}
          </Button>
          <Button variant="ghost" onClick={onClose} disabled={submitting} className="w-full">
            Keep working
          </Button>
        </div>
      )}
    >
      <div className="space-y-2">
        <Row
          icon={CheckCircle2}
          label="Answered"
          value={`${answered}/${total}`}
          tone="border-lime-400/25 bg-lime-400/[0.07] text-lime-200"
        />
        <Row
          icon={Flag}
          label="Flagged for review"
          value={flagged}
          tone="border-amber-400/25 bg-amber-400/[0.07] text-amber-200"
        />
        {unanswered > 0 && (
          <Row
            icon={AlertTriangle}
            label="Still unanswered"
            value={unanswered}
            tone="border-rose-400/25 bg-rose-400/[0.07] text-rose-200"
          />
        )}
      </div>

      {unanswered > 0 && !expired && (
        <p className="mt-3 flex items-start gap-2 break-words-safe rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-[11px] leading-relaxed text-ink-muted">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden />
          Unanswered questions score zero. Use the question map to jump back before submitting.
        </p>
      )}

      {expired && (
        <p className="mt-3 flex items-start gap-2 break-words-safe rounded-xl border border-rose-400/25 bg-rose-400/10 px-3 py-2 text-[11px] font-medium leading-relaxed text-rose-200">
          <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          The timer has ended. Answers are locked in and will be evaluated now.
        </p>
      )}

      {error && (
        <p role="alert" className="mt-3 flex items-start gap-2 break-words-safe rounded-xl border border-rose-400/25 bg-rose-400/10 px-3 py-2 text-[11px] font-medium leading-relaxed text-rose-200">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> {error}
        </p>
      )}
    </Modal>
  )
}
