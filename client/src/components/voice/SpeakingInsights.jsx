import { Activity, Info, Mic, Timer } from 'lucide-react'
import Badge from '../ui/Badge'
import {
  COMFORTABLE_WPM_MAX,
  COMFORTABLE_WPM_MIN,
  wpmStatus,
} from '../../lib/speaking'
import { cx } from '../ui/cx'

const TONE_TEXT = {
  lime: 'text-lime-300',
  cyan: 'text-cyan-300',
  amber: 'text-amber-300',
  neutral: 'text-ink-muted',
}

function MetricTile({ label, value, hint, tone = 'neutral' }) {
  return (
    <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3.5">
      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">{label}</p>
      <p className={cx('mt-1.5 font-display text-2xl font-semibold leading-none', TONE_TEXT[tone])}>{value}</p>
      {hint && <p className="mt-1.5 text-[11px] text-ink-muted">{hint}</p>}
    </div>
  )
}

export default function SpeakingInsights({ speaking, turns = [] }) {
  const voiceTurns = turns.filter(turn => turn.mode === 'voice')

  if (!speaking?.voiceAnswers) {
    return (
      <div className="card p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Mic className="h-4 w-4 text-violet-300" aria-hidden />
          <h3 className="font-display text-base font-semibold text-ink">Speaking insights</h3>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          {voiceTurns.length
            ? 'Your voice answers did not include usable timing data, so pace and filler statistics are not available.'
            : 'This interview used typed answers, so there are no pace or filler statistics. Speak your answers next time to see them.'}
        </p>
      </div>
    )
  }

  const status = wpmStatus(speaking.avgWpm)

  return (
    <div className="card relative overflow-hidden p-5 sm:p-6">
      <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full bg-cyan-500/10 blur-3xl" />
      <div className="relative">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-300">
              <Activity className="h-3.5 w-3.5" aria-hidden /> Speaking insights
            </p>
            <h3 className="mt-1 font-display text-lg font-semibold text-ink">Pace and filler words</h3>
            <p className="mt-1 text-xs text-ink-muted">Comfortable interview pace is about {COMFORTABLE_WPM_MIN}–{COMFORTABLE_WPM_MAX} WPM.</p>
          </div>
          <Badge tone={status.tone}>{status.label}</Badge>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <MetricTile
            label="Average pace"
            value={`${speaking.avgWpm} WPM`}
            hint={`${COMFORTABLE_WPM_MIN}–${COMFORTABLE_WPM_MAX} is comfortable`}
            tone={status.tone}
          />
          <MetricTile label="Voice answers" value={speaking.voiceAnswers} hint="Answers with speaking metrics" tone="violet" />
          <MetricTile label="Fillers" value={speaking.totalFillers} hint="Across all voice answers" tone="amber" />
        </div>

        {speaking.fillerWords?.length > 0 && (
          <div className="mt-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">Most used fillers</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {speaking.fillerWords.map(item => (
                <span key={item.word} className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/20 bg-amber-400/[0.07] px-2.5 py-1 text-xs font-semibold text-amber-200">
                  {item.word}
                  <span className="rounded-full bg-amber-400/15 px-1.5 font-mono text-[10px]">{item.count}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {speaking.perQuestion?.length > 0 && (
          <div className="mt-4 space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">Per answer</p>
            {speaking.perQuestion.map((item, index) => {
              const itemStatus = wpmStatus(item.wpm)
              return (
                <div key={`${item.questionId}-${index}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2">
                  <p className="min-w-0 flex-1 truncate text-xs text-ink-muted">
                    <span className="font-semibold text-ink">Q{index + 1}.</span> {item.question}
                  </p>
                  <div className="flex shrink-0 items-center gap-2 text-[11px]">
                    <span className={cx('inline-flex items-center gap-1 font-mono font-semibold', TONE_TEXT[itemStatus.tone])}>
                      <Timer className="h-3 w-3" aria-hidden /> {item.wpm} WPM
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-ink-muted">
                      <Mic className="h-3 w-3" aria-hidden /> {item.fillerCount} filler{item.fillerCount === 1 ? '' : 's'}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <p className="mt-4 flex items-start gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 text-[11px] leading-relaxed text-ink-muted">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-300" aria-hidden />
          Pace and filler counts are estimates. Speech recognition may drop words or remove fillers
          such as &ldquo;um&rdquo;, so counts can be lower than what you actually said. Content scores
          are based only on the transcript, not on accent or pronunciation.
        </p>
      </div>
    </div>
  )
}
