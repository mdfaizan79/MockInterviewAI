import { useMemo } from 'react'
import {
  Award, BookOpenCheck, CalendarCheck2, Flame, Gauge, TrendingDown, TrendingUp,
} from 'lucide-react'
import { Sparkline } from '../charts/ProgressLine'
import { cx } from '../ui/cx'

const deltaLabel = (value, suffix = '') => {
  const number = Number(value) || 0
  if (!number) return `No change${suffix ? ` ${suffix}` : ''}`
  return `${number > 0 ? '+' : ''}${number}${suffix}`
}

const tile = (delta) => (delta > 0 ? 'text-lime-300' : delta < 0 ? 'text-rose-300' : 'text-ink-muted')

function StatCard({ label, value, suffix = '', delta, spark, sparkColor, footnote, icon: Icon, tone = 'violet' }) {
  const TrendIcon = Number(delta) > 0 ? TrendingUp : Number(delta) < 0 ? TrendingDown : null
  const tones = {
    violet: 'border-violet-400/25 bg-violet-400/10 text-violet-200',
    cyan: 'border-cyan-400/25 bg-cyan-400/10 text-cyan-200',
    lime: 'border-lime-400/25 bg-lime-400/10 text-lime-200',
    amber: 'border-amber-400/25 bg-amber-400/10 text-amber-200',
  }
  return (
    <div className="card flex min-w-0 flex-col p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 break-words-safe text-[11px] font-bold uppercase tracking-[0.12em] text-ink-muted">{label}</p>
        {Icon && (
          <span className={cx('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border', tones[tone] || tones.violet)}>
            <Icon className="h-3.5 w-3.5" aria-hidden />
          </span>
        )}
      </div>
      <p className="mt-2 break-words-safe font-display text-2xl font-bold tracking-tight text-ink">
        {value}{suffix && <span className="ml-0.5 text-sm font-semibold text-ink-muted">{suffix}</span>}
      </p>
      <div className="mt-auto flex items-end justify-between gap-2 pt-2">
        <div className="min-w-0">
          {delta !== undefined && (
            <p className={cx('inline-flex flex-wrap items-center gap-1 text-[11px] font-semibold', tile(delta))}>
              {TrendIcon && <TrendIcon className="h-3 w-3" aria-hidden />}
              {deltaLabel(delta)}
              <span className="font-normal text-ink-muted">vs prev. 30d</span>
            </p>
          )}
          {footnote && <p className="text-[11px] leading-snug text-ink-muted">{footnote}</p>}
        </div>
        {spark?.length > 0 && <span className="hidden shrink-0 xs:inline-flex"><Sparkline data={spark} width={70} height={26} color={sparkColor || '#22d3ee'} /></span>}
      </div>
    </div>
  )
}

export default function QuickStats({ stats, trend = [], heatmap = [] }) {
  const sparks = useMemo(() => {
    const scores = trend.map(entry => entry.score).filter(Number.isFinite)
    const cumulative = trend.map((_, index) => index + 1)
    let best = 0
    const runningBest = trend.map(entry => {
      best = Math.max(best, Number(entry.score) || 0)
      return best
    })
    const recentDays = heatmap.slice(-14).map(day => day.count)
    return { scores, cumulative, runningBest, recentDays }
  }, [trend, heatmap])

  if (!stats) return null

  return (
    <div className="grid grid-cols-1 gap-3 xs:grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 [&>*]:min-w-0">
      <StatCard
        label="Interviews"
        value={stats.totalInterviews}
        delta={stats.deltas?.totalInterviews}
        spark={sparks.cumulative}
        sparkColor="#a78bfa"
        icon={BookOpenCheck}
        tone="violet"
      />
      <StatCard
        label="Average score"
        value={stats.averageScore}
        suffix="%"
        delta={stats.deltas?.averageScore}
        spark={sparks.scores}
        sparkColor="#22d3ee"
        icon={Gauge}
        tone="cyan"
      />
      <StatCard
        label="Best score"
        value={stats.bestScore}
        suffix="%"
        delta={stats.deltas?.bestScore}
        spark={sparks.runningBest}
        sparkColor="#a3e635"
        icon={Award}
        tone="lime"
      />
      <StatCard
        label="Day streak"
        value={stats.currentStreak}
        suffix="d"
        spark={sparks.recentDays}
        sparkColor="#fbbf24"
        icon={Flame}
        tone="amber"
        footnote="Counted in IST. Activity in the last 14 days."
      />
      <StatCard
        label="Questions practised"
        value={stats.questionsPracticed}
        footnote="Across tests, follow-ups and reviews."
        icon={CalendarCheck2}
        tone="violet"
      />
    </div>
  )
}
