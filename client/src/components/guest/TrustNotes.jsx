import { Clock, Lock, Mic, ShieldAlert, ShieldCheck } from 'lucide-react'
import Badge from '../ui/Badge'

const CARDS = [
  {
    id: 'privacy',
    tag: 'Privacy',
    icon: Lock,
    title: 'Your data stays yours',
    body: 'Your resume, answers, reports and profile are tied to your account and scoped to you. This public guide is static and loads no personal data. You can delete your saved resume or your account from Profile; deleting your account removes your saved data.',
    tone: 'border-violet-400/20 bg-violet-400/[0.04] text-violet-200',
  },
  {
    id: 'audio',
    tag: 'Audio',
    icon: Mic,
    title: 'No audio stored',
    body: "Voice Interview audio is processed for transcription and is not stored by MockAI. Some browsers process speech with their own speech service; if browser recognition is unavailable, the recording is sent to MockAI and transcribed with Google Gemini without being saved. You can review and edit the transcript before submitting, and typing is always available as a fallback.",
    tone: 'border-cyan-400/20 bg-cyan-400/[0.04] text-cyan-200',
  },
  {
    id: 'fair-use',
    tag: 'Fair use',
    icon: ShieldAlert,
    title: 'Fair practice, not a guarantee',
    body: 'Scores, Resume Proof labels and job-match estimates are preparation signals, not official ATS scores or hiring predictions. AI feedback can be imperfect — read the explanations and treat them as guidance for what to study next.',
    tone: 'border-amber-400/20 bg-amber-400/[0.04] text-amber-200',
  },
]

/** Safety, privacy and fair-use notes for the public guide. */
export default function TrustNotes() {
  return (
    <section id="safety" className="page-shell scroll-mt-24 py-12 sm:py-16" aria-labelledby="safety-title">
      <div className="mb-5 max-w-2xl">
        <p className="eyebrow"><ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Safety &amp; fair use</p>
        <h2 id="safety-title" className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Privacy, safety and fair use
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          Clear boundaries before you share a resume: what is stored, what is processed, and what the scores do and do not mean.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {CARDS.map(card => {
          const Icon = card.icon
          return (
            <article key={card.id} className={`rounded-3xl border p-5 ${card.tone}`}>
              <div className="flex items-center justify-between gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--glass-border)] bg-white/[0.04]">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <Badge tone="neutral">{card.tag}</Badge>
              </div>
              <h3 className="mt-4 break-words-safe font-display text-base font-semibold text-ink">{card.title}</h3>
              <p className="mt-2 break-words-safe text-xs leading-relaxed text-ink-muted">{card.body}</p>
            </article>
          )
        })}
      </div>

      <div className="mt-3 flex flex-col gap-2 rounded-2xl border border-[var(--glass-border)] bg-white/[0.02] px-4 py-3 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between">
        <span className="inline-flex items-start gap-2">
          <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-300" aria-hidden />
          The daily AI quota applies to AI Follow-up Interview and Voice transcription requests and resets at midnight India Standard Time (Asia/Kolkata). The remaining quota is shown once you sign in.
        </span>
        <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap font-semibold text-ink">
          <ShieldCheck className="h-3.5 w-3.5 text-lime-300" aria-hidden /> Safety notes
        </span>
      </div>
    </section>
  )
}
