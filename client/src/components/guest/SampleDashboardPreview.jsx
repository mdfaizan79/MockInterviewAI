import { ArrowUpRight, Brain, Clock, Flame, Lock, Sparkles, Target } from 'lucide-react'
import Badge from '../ui/Badge'
import { cx } from '../ui/cx'

const SAMPLE_STATS = [
  { label: 'Interviews done', value: '12', icon: Brain, tone: 'text-violet-300' },
  { label: 'Average score', value: '78%', icon: Target, tone: 'text-cyan-300' },
  { label: 'Day streak', value: '4', icon: Flame, tone: 'text-lime-300' },
  { label: 'Time practised', value: '3h 20m', icon: Clock, tone: 'text-amber-300' },
]

const SAMPLE_BARS = [42, 58, 51, 66, 72, 64, 80, 76]

/**
 * Locked dashboard preview. All content is hard-coded demo markup behind a
 * blur — no dashboard hook, no API request and no user data is rendered.
 */
export default function SampleDashboardPreview({ onLogin }) {
  return (
    <section id="sample-dashboard" className="page-shell scroll-mt-24 py-12 sm:py-16" aria-labelledby="sample-dashboard-title">
      <div className="mb-5 max-w-2xl">
        <p className="eyebrow"><Lock className="h-3.5 w-3.5" aria-hidden /> Signed-in preview</p>
        <h2 id="sample-dashboard-title" className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Your dashboard keeps the plan in one place
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          Once you sign in, your dashboard tracks scores, weak skills, due reviews and recent interviews. Here is a locked sample preview.
        </p>
      </div>

      <div className="card relative min-h-[28rem] overflow-hidden p-0">
        <Badge tone="amber" className="absolute left-4 top-4 z-20">Sample preview</Badge>

        <div aria-hidden className="pointer-events-none select-none p-5 pt-14 blur-[5px] opacity-70 sm:p-7 sm:pt-16">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="h-5 w-48 rounded-lg bg-white/20" />
              <div className="mt-2 h-3 w-64 rounded bg-white/10" />
            </div>
            <div className="h-9 w-28 rounded-xl bg-violet-400/30" />
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {SAMPLE_STATS.map(stat => {
              const Icon = stat.icon
              return (
                <div key={stat.label} className="rounded-2xl border border-[var(--glass-border)] bg-white/[0.04] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-ink-muted">{stat.label}</span>
                    <Icon className={`h-4 w-4 ${stat.tone}`} />
                  </div>
                  <p className="mt-2 font-display text-2xl font-bold text-ink">{stat.value}</p>
                </div>
              )
            })}
          </div>

          <div className="mt-4 grid gap-3 lg:grid-cols-[1.4fr_1fr]">
            <div className="rounded-2xl border border-[var(--glass-border)] bg-white/[0.03] p-4">
              <p className="text-xs font-semibold text-ink">Score trend · last 8 sessions</p>
              <div className="mt-5 flex h-36 items-end gap-2">
                {SAMPLE_BARS.map((height, index) => (
                  <div key={index} className="flex-1 rounded-t-lg bg-[linear-gradient(180deg,#a78bfa,#22d3ee)]" style={{ height: `${height}%` }} />
                ))}
              </div>
            </div>
            <div className="space-y-3">
              <div className="rounded-2xl border border-[var(--glass-border)] bg-white/[0.03] p-4">
                <p className="text-xs font-semibold text-ink">Recommended next</p>
                <p className="mt-1.5 text-[11px] text-ink-muted">Rule-based on weakest skill and due reviews.</p>
                <div className="mt-3 h-8 w-40 rounded-xl bg-violet-400/30" />
              </div>
              <div className="rounded-2xl border border-[var(--glass-border)] bg-white/[0.03] p-4">
                <p className="text-xs font-semibold text-ink">Due reviews today</p>
                <div className="mt-2 flex items-center gap-2">
                  <span className="h-7 w-7 rounded-lg bg-amber-400/30" />
                  <div className="h-3 flex-1 rounded bg-white/10" />
                </div>
                <div className="mt-2 h-3 w-2/3 rounded bg-white/10" />
              </div>
            </div>
          </div>
        </div>

        <div className="absolute inset-0 z-10 flex items-center justify-center bg-[radial-gradient(ellipse_at_center,rgba(7,10,18,.55),rgba(7,10,18,.88))] p-4 sm:p-8">
          <div className="glass-strong w-full max-w-md rounded-3xl p-5 text-center shadow-2xl sm:p-7">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-400/30 bg-violet-400/10 text-violet-200">
              <Lock className="h-5 w-5" aria-hidden />
            </span>
            <h3 className="mt-4 font-display text-xl font-bold tracking-tight text-ink">Log in to unlock yours.</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Your real dashboard shows your own scores, active interviews, weak skills and due reviews. This blurred preview is static sample data.
            </p>
            <button type="button" onClick={onLogin} className="btn-primary mt-5 min-h-11 w-full gap-2 text-sm">
              <Sparkles className="h-4 w-4" aria-hidden /> Log in to start
            </button>
            <p className="mt-3 inline-flex items-center gap-1.5 text-[11px] text-ink-muted">
              <ArrowUpRight className="h-3 w-3" aria-hidden /> No data is loaded while you are logged out.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
