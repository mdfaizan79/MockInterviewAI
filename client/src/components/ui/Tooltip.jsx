import { useEffect, useId, useRef, useState } from 'react'
import { cx } from './cx'
import { useMediaQuery } from '../../hooks/useMediaQuery'

export default function Tooltip({ content, children, className = '', side = 'top' }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)
  const fineHover = useMediaQuery('(hover: hover) and (pointer: fine)')

  useEffect(() => {
    if (!open) return undefined
    const onPointer = (event) => { if (!wrapRef.current?.contains(event.target)) setOpen(false) }
    const onKey = (event) => { if (event.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const positions = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    left: 'right-full top-1/2 -translate-y-1/2 mr-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2',
  }

  return (
    <span
      ref={wrapRef}
      className={cx('relative inline-flex max-w-full', className)}
      onMouseEnter={fineHover ? () => setOpen(true) : undefined}
      onMouseLeave={fineHover ? () => setOpen(false) : undefined}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      onClick={() => setOpen(value => !value)}
    >
      <span aria-describedby={open ? id : undefined} className="inline-flex max-w-full">
        {children}
      </span>
      {open && (
        <span
          id={id}
          role="tooltip"
          className={cx(
            'glass-strong pointer-events-none absolute z-[80] w-max max-w-[min(18rem,calc(100vw-2rem))] break-words-safe rounded-xl px-3 py-2 text-xs font-medium text-ink shadow-xl',
            positions[side] || positions.top,
          )}
        >
          {content}
        </span>
      )}
    </span>
  )
}
