import { cx } from './cx'
import { LoaderGlyph } from './LoadingScreen'

export default function Skeleton({ className = '' }) {
  return <div aria-hidden className={cx('skeleton h-4 w-full', className)} />
}

export function SkeletonText({ lines = 3, className = '' }) {
  return (
    <div className={cx('space-y-2.5', className)} aria-hidden>
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton key={index} className={index === lines - 1 ? 'w-2/3' : 'w-full'} />
      ))}
    </div>
  )
}

export function SkeletonCard({ className = '' }) {
  return (
    <div className={cx('card space-y-4', className)} aria-hidden>
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-xl" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3 w-1/3" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </div>
      <SkeletonText lines={3} />
    </div>
  )
}

export function RouteSkeleton() {
  return (
    <div className="relative min-h-[72dvh] overflow-hidden py-14 sm:py-20" role="status" aria-live="polite" aria-busy="true">
      <div aria-hidden className="bg-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
      <div className="page-shell relative">
        <div className="mx-auto flex max-w-md flex-col items-center text-center">
          <LoaderGlyph size="sm" />
          <p className="mt-5 font-mono text-[10px] font-semibold uppercase tracking-[0.26em] text-violet-300">
            MockAI / Loading view
          </p>
          <p className="mt-2 font-display text-lg font-semibold tracking-tight text-ink">Preparing your workspace</p>
          <p className="mt-1 text-sm text-ink-muted">Loading the next part of your interview studio.</p>
          <div className="mt-4 h-1 w-32 overflow-hidden rounded-full bg-[rgba(148,163,184,.2)]" aria-hidden>
            <span className="signal-loader__bar block h-full w-1/2 rounded-full bg-[linear-gradient(90deg,#7c5cff,#22d3ee)]" />
          </div>
        </div>

        <div aria-hidden className="mx-auto mt-10 max-w-4xl rounded-[28px] border border-[var(--glass-border)] bg-[color:var(--glass-bg)] p-4 shadow-[var(--shadow-md)] sm:p-6">
          <div className="flex items-center gap-3">
            <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-3 w-1/3" />
              <Skeleton className="h-2.5 w-1/2" />
            </div>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <Skeleton className="h-28 rounded-2xl" />
            <Skeleton className="h-28 rounded-2xl" />
            <Skeleton className="h-28 rounded-2xl" />
          </div>
          <SkeletonText lines={3} className="mt-5" />
        </div>
      </div>
    </div>
  )
}
