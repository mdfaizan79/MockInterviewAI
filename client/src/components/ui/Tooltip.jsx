import { useId, useState } from 'react'
import { cx } from './cx'

export default function Tooltip({ content, children, className = '', side = 'top' }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const positions = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    left: 'right-full top-1/2 -translate-y-1/2 mr-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2',
  }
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
          className={cx(
            'glass-strong pointer-events-none absolute z-[80] w-max max-w-[16rem] rounded-xl px-2.5 py-1.5 text-xs font-medium text-ink shadow-xl',
            positions[side] || positions.top,
          )}
        >
          {content}
        </span>
      )}
    </span>
  )
}
