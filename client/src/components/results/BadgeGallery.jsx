import { Award, Sparkles, Trophy, Zap } from 'lucide-react'
import StickerBadge from '../StickerBadge'
import EmptyState from '../ui/EmptyState'
import { levelFromXp } from '../../lib/formatters'
import { cx } from '../ui/cx'

export default function BadgeGallery({ badges = [], xp = 0, className = '' }) {
  const level = levelFromXp(xp)

  return (
    <section className={cx('card relative overflow-hidden p-5 sm:p-6', className)} aria-labelledby="badges-title">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -right-20 -top-24 h-56 w-56 rounded-full bg-amber-500/10 blur-[90px]" />
      </div>

      <div className="relative">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-amber-300">
              <Trophy className="h-3.5 w-3.5" aria-hidden /> Achievements
            </p>
            <h2 id="badges-title" className="mt-1 font-display text-xl font-semibold tracking-tight text-ink">Badges &amp; progress</h2>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-ink-muted">
              Earned for strong scores, clean sweeps and fast finishes. Keep collecting.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[linear-gradient(135deg,rgba(124,92,255,.4),rgba(34,211,238,.2))] text-violet-100">
              <Zap className="h-4 w-4" aria-hidden />
            </span>
            <div>
              <p className="font-mono text-sm font-bold leading-none text-ink">{xp} XP</p>
              <p className="mt-0.5 text-[10px] font-medium text-ink-muted">Level {level.level} · {level.title}</p>
            </div>
          </div>
        </div>

        {badges.length > 0 ? (
          <div className="mt-5 grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-5">
            {badges.map((badge, index) => (
              <StickerBadge key={`${badge.kind || badge.title || 'badge'}-${index}`} badge={badge} index={index} size={84} />
            ))}
          </div>
        ) : (
          <div className="mt-5">
            <EmptyState
              icon={Award}
              title="No badges this round"
              description="Score 80%+ or sweep a category to unlock your first sticker. They stack up fast."
              tone="amber"
              className="py-10"
            />
          </div>
        )}

        {level.next && (
          <div className="mt-5 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3">
            <div className="flex items-center justify-between gap-3 text-[11px]">
              <span className="flex items-center gap-1.5 font-semibold text-ink">
                <Sparkles className="h-3 w-3 text-violet-300" aria-hidden /> Next: {level.next.title}
              </span>
              <span className="font-mono text-ink-muted">{Math.max(0, level.next.min - xp)} XP to go</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
              <div
                className="h-full rounded-full bg-[linear-gradient(90deg,#7c5cff,#22d3ee,#a3e635)]"
                style={{ width: `${Math.round(level.progress * 100)}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
