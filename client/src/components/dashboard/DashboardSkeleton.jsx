import { cx } from '../ui/cx'

const Block = ({ className = '' }) => (
  <div className={cx('skeleton rounded-2xl', className)} aria-hidden />
)

/** Shape-matched loading state so the dashboard does not jump on hydration. */
export default function DashboardSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-busy="true"><span className="sr-only">Loading your dashboard</span>
      <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <div className="card space-y-4 p-5 sm:p-6">
          <Block className="h-4 w-24" />
          <Block className="h-9 w-3/4" />
          <Block className="h-4 w-2/3" />
          <div className="flex flex-wrap gap-2 pt-2">
            <Block className="h-11 w-full max-w-40 rounded-xl xs:w-40" />
            <Block className="h-11 w-full max-w-32 rounded-xl xs:w-32" />
          </div>
        </div>
        <div className="card space-y-4 p-5 sm:p-6">
          <div className="flex items-center gap-4">
            <Block className="h-20 w-20 rounded-full" />
            <div className="flex-1 space-y-2">
              <Block className="h-4 w-28" />
              <Block className="h-2.5 w-full" />
              <Block className="h-3 w-20" />
            </div>
          </div>
          <Block className="h-16 w-full" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 xs:grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className="card space-y-3 p-4">
            <Block className="h-3 w-16" />
            <Block className="h-7 w-20" />
            <Block className="h-2.5 w-full" />
          </div>
        ))}
      </div>

      <div className="space-y-3">
        <Block className="h-4 w-32" />
        <div className="grid grid-cols-1 gap-3 xs:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className="card space-y-3 p-4">
              <Block className="h-10 w-10 rounded-xl" />
              <Block className="h-4 w-28" />
              <Block className="h-3 w-full" />
              <Block className="h-3 w-3/4" />
              <Block className="h-9 w-full rounded-xl" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
