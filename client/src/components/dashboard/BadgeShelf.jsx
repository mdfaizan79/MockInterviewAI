import { Award, Lock, Trophy } from 'lucide-react'
import { ProgressBar } from '../ui/Progress'
import { cx } from '../ui/cx'

export default function BadgeShelf({ badges }) {
  const unlocked = badges?.unlocked || []
  const locked = badges?.locked || []
  const visibleLocked = locked.slice(0, 4)

  return (
    <div className="card h-full min-w-0 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-display text-sm font-semibold text-ink">Badges &amp; goals</h3>
          <p className="mt-0.5 text-xs text-ink-muted">Earned from real sessions, never from logins.</p>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-muted">
          <Trophy className="h-3.5 w-3.5 text-amber-300" aria-hidden /> {unlocked.length} earned
        </span>
      </div>

      {unlocked.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-[var(--glass-border)] px-3 py-6 text-center text-xs text-ink-muted">
          Finish your first interview to earn the First Steps badge.
        </p>
      ) : (
        <div className="mt-3 grid grid-cols-1 gap-2 xs:grid-cols-2 sm:grid-cols-3">
          {unlocked.slice(0, 6).map(badge => (
            <div key={badge.id} className="rounded-xl border border-amber-400/25 bg-amber-400/[0.06] px-2.5 py-2">
              <Award className="h-4 w-4 text-amber-300" aria-hidden />
              <p className="mt-1 break-words-safe text-xs font-semibold text-ink">{badge.title}</p>
              <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-ink-muted">{badge.description}</p>
            </div>
          ))}
        </div>
      )}

      {visibleLocked.length > 0 && (
        <div className="mt-3 space-y-2 border-t border-[var(--glass-border)] pt-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">Next up</p>
          {visibleLocked.map(badge => {
            const percent = badge.goal ? Math.min(100, Math.round((badge.progress / badge.goal) * 100)) : 0
            return (
              <div key={badge.id} className="flex min-w-0 items-center gap-2.5">
                <Lock className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="min-w-0 break-words-safe text-xs font-semibold text-ink">{badge.title}</p>
                    <p className="shrink-0 font-mono text-[10px] text-ink-muted">{badge.progress}/{badge.goal}</p>
                  </div>
                  <ProgressBar value={percent} tone="violet" size="sm" className="mt-1" />
                </div>
              </div>
            )
          })}
          {locked.length > visibleLocked.length && (
            <p className="text-[10px] text-ink-muted">+{locked.length - visibleLocked.length} more badges to unlock</p>
          )}
        </div>
      )}
    </div>
  )
}
