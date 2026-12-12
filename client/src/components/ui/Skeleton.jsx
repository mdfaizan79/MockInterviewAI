import { cx } from './cx'

export default function Skeleton({ className = '' }) {
  return <div aria-hidden className={cx('skeleton h-4 w-full', className)} />
}

export function SkeletonText({ lines = 3, className = '' }) {
  return (
    <div className={cx('space-y-2', className)} aria-hidden>
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton key={index} className={index === lines - 1 ? 'w-2/3' : 'w-full'} />
      ))}
    </div>
  )
}
