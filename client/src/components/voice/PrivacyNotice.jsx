import { Mic, ShieldCheck } from 'lucide-react'
import Button from '../ui/Button'
import Modal from '../ui/Modal'

export function VoicePrivacyCard({ acknowledged, onChange, compact = false }) {
  return (
    <div className={compact ? 'rounded-2xl border border-amber-400/20 bg-amber-400/[0.06] p-4' : 'card border-amber-400/20 bg-amber-400/[0.04] p-5'}>
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-400/25 bg-amber-400/10 text-amber-300">
          <Mic className="h-4 w-4" aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 className="font-display text-sm font-semibold text-ink">Before your first recording</h2>
          <p className="mt-1 text-xs leading-relaxed text-ink-muted">
            In Chrome, Edge, Safari, and some other browsers, speech recognition sends your audio to a
            third-party service (for example Google) to turn it into text. That depends on your browser
            and cannot be changed by MockAI. If your browser cannot reach that service, or drops a take,
            MockAI records that answer and transcribes it on our server instead.
            {' '}<strong className="font-semibold text-ink">MockAI never stores your audio:</strong> the
            recording is processed in memory and deleted immediately. Only the transcript you review is
            sent for scoring.
          </p>
          <label className="mt-3 flex cursor-pointer items-start gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-xs font-medium text-ink">
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={event => onChange?.(event.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-white/20 bg-white/10 text-violet-500 focus:ring-violet-400"
            />
            <span>I understand and want to use voice recording.</span>
          </label>
        </div>
      </div>
    </div>
  )
}

export function VoicePrivacyModal({ open, onClose, onAccept }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Your privacy before recording"
      description="Please read this once. It stays acknowledged on this device."
      footer={(
        <>
          <Button variant="ghost" onClick={onClose}>Not now</Button>
          <Button onClick={onAccept}><ShieldCheck className="h-4 w-4" /> I understand</Button>
        </>
      )}
    >
      <div className="space-y-4 text-sm leading-relaxed text-ink-muted">
        <p>
          Your browser&apos;s speech recognition feature turns your voice into text. In Chrome, Edge,
          Safari, and some other browsers, the audio may be processed by a third-party service such as
          Google. This depends on the browser and is outside MockAI&apos;s control.
        </p>
        <p>
          If your browser cannot reach that speech service, MockAI keeps recording that answer and
          sends it to our server for transcription. The audio is held in memory only while it is
          transcribed, then discarded. It is never written to disk or kept after your answer is
          processed.
        </p>
        <div className="rounded-2xl border border-lime-400/20 bg-lime-400/[0.06] p-4 text-ink">
          <p className="flex items-center gap-2 font-semibold"><ShieldCheck className="h-4 w-4 text-lime-300" aria-hidden /> MockAI never stores audio recordings.</p>
          <p className="mt-1 text-xs leading-relaxed text-ink-muted">
            The microphone is active only while you are recording. When you stop, leave the page, or
            hide the tab, recording stops and the microphone is released. Only the transcript you
            confirm is sent to MockAI for scoring.
          </p>
        </div>
        <p className="text-xs">
          You can keep the microphone blocked and type answers instead. The interview works either way.
        </p>
      </div>
    </Modal>
  )
}
