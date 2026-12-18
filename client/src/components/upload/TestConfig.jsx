import { Clock, Gauge, ListChecks, Sparkles, Timer } from 'lucide-react'
import {
  DIFFICULTY_PRESETS, INTERVIEW_STYLES, QUESTION_COUNTS, QUESTION_TYPES, TIME_PER_QUESTION,
} from '../../lib/constants'
import { formatDuration } from '../../lib/formatters'
import { Toggle } from '../ui'
import { cx } from '../ui/cx'

const Section = ({ icon: Icon, title, hint, children }) => (
  <div>
    <div className="mb-2.5 flex items-start gap-2">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-violet-300" aria-hidden />
      <div>
        <p className="text-sm font-semibold text-ink">{title}</p>
        {hint && <p className="text-[11px] leading-snug text-ink-muted">{hint}</p>}
      </div>
    </div>
    {children}
  </div>
)

export default function TestConfig({
  qCount,
  onQCount,
  qTypes = [],
  onToggleType,
  difficulty,
  onDifficulty,
  tone,
  onTone,
  timed,
  onTimed,
  timePerQ,
  onTimePerQ,
  className = '',
}) {
  const totalSeconds = timed ? qCount * timePerQ : 0
  const presetActive = (preset) => difficulty
    && preset.value.easy === difficulty.easy
    && preset.value.medium === difficulty.medium
    && preset.value.hard === difficulty.hard

  return (
    <div className={cx('space-y-6', className)}>
      <Section icon={ListChecks} title="How many questions?" hint="10 is a quick pulse check, 20 is a full round.">
        <div className="grid grid-cols-3 gap-2">
          {QUESTION_COUNTS.map(count => (
            <button
              key={count}
              type="button"
              aria-pressed={qCount === count}
              onClick={() => onQCount(count)}
              className={cx(
                'min-h-11 min-w-0 rounded-2xl border px-2 py-3 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
                qCount === count
                  ? 'border-violet-400/60 bg-violet-400/12 text-ink shadow-[0_14px_34px_-20px_rgba(124,92,255,.9)]'
                  : 'border-white/10 bg-white/[0.03] text-ink-muted hover:border-violet-400/30 hover:text-ink',
              )}
            >
              <span className="block font-display text-xl font-semibold">{count}</span>
              <span className="mt-0.5 block text-[10px] font-bold uppercase tracking-[0.14em] opacity-70">
                {count === 10 ? 'Quick' : count === 15 ? 'Standard' : 'Deep'}
              </span>
            </button>
          ))}
        </div>
      </Section>

      <Section icon={Sparkles} title="Question formats" hint="Keep at least one selected.">
        <div className="flex flex-wrap gap-1.5">
          {QUESTION_TYPES.map(type => {
            const active = qTypes.includes(type.id)
            const lastOne = active && qTypes.length === 1
            return (
              <button
                key={type.id}
                type="button"
                aria-pressed={active}
                title={lastOne ? 'At least one format must stay selected' : type.sub}
                onClick={() => onToggleType(type.id)}
                className={cx(
                  'inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
                  active
                    ? 'border-violet-400/50 bg-violet-400/15 text-violet-100'
                    : 'border-white/10 bg-white/[0.03] text-ink-muted hover:border-violet-400/30 hover:text-ink',
                  lastOne && 'cursor-not-allowed opacity-80',
                )}
              >
                <span className={cx('h-1.5 w-1.5 rounded-full', active ? 'bg-violet-300' : 'bg-white/20')} aria-hidden />
                {type.label}
              </button>
            )
          })}
        </div>
      </Section>

      <Section icon={Gauge} title="Difficulty mix" hint="Tune how hard the round should feel.">
        <div className="grid grid-cols-1 gap-2 xs:grid-cols-3">
          {DIFFICULTY_PRESETS.map(preset => {
            const active = presetActive(preset)
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                onClick={() => onDifficulty(preset.value)}
                className={cx(
                  'min-h-11 min-w-0 rounded-2xl border px-2 py-2.5 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
                  active
                    ? 'border-cyan-400/50 bg-cyan-400/10 text-ink'
                    : 'border-white/10 bg-white/[0.03] text-ink-muted hover:border-cyan-400/30 hover:text-ink',
                )}
              >
                <span className="block text-xs font-semibold">{preset.label}</span>
                <span className="mt-1.5 flex h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                  <span className="h-full bg-lime-400" style={{ width: `${preset.value.easy}%` }} />
                  <span className="h-full bg-amber-400" style={{ width: `${preset.value.medium}%` }} />
                  <span className="h-full bg-rose-400" style={{ width: `${preset.value.hard}%` }} />
                </span>
                <span className="mt-1 block font-mono text-[10px] opacity-70">{preset.sub}</span>
              </button>
            )
          })}
        </div>
      </Section>

      <Section icon={Sparkles} title="Interview style" hint="Sets the tone and edge of the questions.">
        <div className="grid gap-2 sm:grid-cols-2">
          {INTERVIEW_STYLES.map(style => {
            const active = tone === style.id
            return (
              <button
                key={style.id}
                type="button"
                aria-pressed={active}
                onClick={() => onTone(style.id)}
                className={cx(
                  'rounded-2xl border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
                  active
                    ? 'border-violet-400/50 bg-violet-400/10'
                    : 'border-white/10 bg-white/[0.03] hover:border-violet-400/30',
                )}
              >
                <span className={cx('block text-xs font-semibold', active ? 'text-violet-100' : 'text-ink')}>{style.label}</span>
                <span className="mt-0.5 block text-[11px] leading-snug text-ink-muted">{style.desc}</span>
              </button>
            )
          })}
        </div>
      </Section>

      <div className="rounded-2xl border border-[var(--glass-border)] bg-white/[0.03] p-4">
        <Toggle
          id="timed-test"
          checked={timed}
          onChange={() => onTimed(!timed)}
          label="Timed focus mode"
          description={timed ? 'Auto-submits when the clock hits zero.' : 'No clock — practice at your own pace.'}
        />
        {timed && (
          <div className="mt-4 border-t border-white/[0.06] pt-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
                <Timer className="h-3.5 w-3.5 text-cyan-300" aria-hidden /> Time per question
              </p>
              <span className="font-mono text-xs font-semibold text-cyan-200">
                {formatDuration(totalSeconds)} total
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Time per question">
              {TIME_PER_QUESTION.map(option => (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={timePerQ === option.value}
                  onClick={() => onTimePerQ(option.value)}
                  className={cx(
                    'min-h-11 min-w-0 rounded-xl border py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
                    timePerQ === option.value
                      ? 'border-cyan-400/50 bg-cyan-400/10 text-cyan-100'
                      : 'border-white/10 bg-white/[0.02] text-ink-muted hover:text-ink',
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <p className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-ink-muted">
              <Clock className="h-3 w-3" aria-hidden /> {qCount} × {timePerQ}s = {formatDuration(totalSeconds)} of focused practice
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
