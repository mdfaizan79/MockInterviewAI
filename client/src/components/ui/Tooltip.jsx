import { useId, useState } from 'react'
import { cx } from './cx'

export default function Tooltip({ content, children, className = '' }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  return (
    <span
      className={cx('relative inline-flex', className)}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      <span aria-describedby={open ? id : undefined} className="inline-flex">
        {children}
      </span>
      {open && (
        <span
          id={id}
          role="tooltip"
          className="pointer-events-none absolute bottom-full left-1/2 z-40 mb-2 w-max max-w-[16rem] -translate-x-1/2 rounded-xl border border-ink/10 bg-ink px-2.5 py-1.5 text-xs font-medium text-ink-dark shadow-lg dark:border-white/10 dark:bg-panel-dark dark:text-ink-dark"
        >
          {content}
        </span>
      )}
    </span>
  )
}
