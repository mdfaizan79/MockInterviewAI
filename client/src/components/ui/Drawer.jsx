import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { X } from 'lucide-react'
import { cx } from './cx'

export default function Drawer({
  open,
  onClose,
  title,
  children,
  footer,
  side = 'right',
  className = '',
}) {
  const reduce = useReducedMotion()

  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => { if (event.key === 'Escape') onClose?.() }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [open, onClose])

  if (typeof document === 'undefined') return null

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[70]"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduce ? undefined : { opacity: 0 }}
        >
          <button
            type="button"
            aria-label="Close drawer"
            tabIndex={-1}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={reduce ? false : { x: side === 'right' ? '100%' : '-100%' }}
            animate={{ x: 0 }}
            exit={reduce ? undefined : { x: side === 'right' ? '100%' : '-100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            className={cx(
              'glass-strong absolute inset-y-0 flex w-[min(92vw,26rem)] flex-col p-5',
              side === 'right' ? 'right-0 rounded-l-3xl' : 'left-0 rounded-r-3xl',
              className,
            )}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              {title && <h2 className="font-display text-lg font-semibold text-ink">{title}</h2>}
              <button type="button" onClick={onClose} className="btn-icon h-9 w-9" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
            {footer && <div className="mt-4 border-t border-[var(--glass-border)] pt-4">{footer}</div>}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
