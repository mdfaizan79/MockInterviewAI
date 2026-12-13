import { cx } from './cx'

export default function Kbd({ children, className = '' }) {
  return <kbd className={cx('kbd', className)}>{children}</kbd>
}

export function KbdGroup({ keys = [] }) {
  return (
    <span className="inline-flex items-center gap-1">
      {keys.map((key, index) => (
        <Kbd key={`${key}-${index}`}>{key}</Kbd>
      ))}
    </span>
  )
}
