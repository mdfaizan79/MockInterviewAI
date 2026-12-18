import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { X } from 'lucide-react'
import { cx } from './cx'
import { lockScroll, unlockScroll } from '../../lib/scrollLock'
import { useBackClose } from '../../hooks/useBackClose'

const sizes = {
  sm: 'sm:max-w-sm',
  md: 'sm:max-w-lg',
  lg: 'sm:max-w-2xl',
  xl: 'sm:max-w-4xl',
}

export default function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  className = '',
  labelledBy,
  size = 'md',
  closeOnBackdrop = true,
  hideClose = false,
}) {
  const reduce = useReducedMotion()
  const titleId = useId()
  const descId = useId()
  const dialogRef = useRef(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const label = labelledBy || titleId

  useBackClose(open, onClose)

  useEffect(() => {
    if (!open) return undefined
    const previouslyFocused = document.activeElement
    const node = dialogRef.current
    const focusable = () => node?.querySelectorAll(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )
    const first = focusable()?.[0]
    const timer = window.setTimeout(() => (first || node)?.focus(), 40)

    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current?.()
        return
      }
      if (event.key !== 'Tab' || !node) return
      const items = [...(focusable() || [])].filter(el => el.offsetParent !== null)
      if (!items.length) { event.preventDefault(); return }
      const firstItem = items[0]
      const lastItem = items[items.length - 1]
      if (event.shiftKey && document.activeElement === firstItem) {
        event.preventDefault(); lastItem.focus()
      } else if (!event.shiftKey && document.activeElement === lastItem) {
        event.preventDefault(); firstItem.focus()
      }
    }

    document.addEventListener('keydown', onKey)
    lockScroll()
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('keydown', onKey)
      unlockScroll()
      if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) previouslyFocused.focus()
    }
  }, [open])

  if (typeof document === 'undefined') return null

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduce ? undefined : { opacity: 0 }}
        >
          <button
            type="button"
            aria-label="Close dialog"
            tabIndex={-1}
            className="absolute inset-0 cursor-default bg-[rgba(2,4,10,.72)] backdrop-blur-md"
            onClick={closeOnBackdrop ? onClose : undefined}
          />
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? label : undefined}
            aria-describedby={description ? descId : undefined}
            tabIndex={-1}
            initial={reduce ? false : { opacity: 0, y: 28, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, y: 20, scale: 0.99 }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className={cx(
              'glass-strong relative z-10 flex max-h-[90vh] max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-3xl pb-[env(safe-area-inset-bottom)] outline-none sm:rounded-3xl sm:pb-0',
              sizes[size] || sizes.md,
              className,
            )}
          >
            <div aria-hidden className="mx-auto mt-2.5 h-1.5 w-11 shrink-0 rounded-full bg-white/20 sm:hidden" />
            {(title || !hideClose) && (
              <div className="flex shrink-0 items-start justify-between gap-4 px-4 pb-3 pt-3 sm:px-6 sm:pt-6">
                <div className="min-w-0">
                  {title && <h2 id={label} className="font-display text-lg font-semibold tracking-tight text-ink sm:text-xl">{title}</h2>}
                  {description && <p id={descId} className="mt-1 text-sm text-ink-muted">{description}</p>}
                </div>
                {!hideClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    className="btn-icon h-11 w-11 shrink-0 rounded-xl"
                    aria-label="Close"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 sm:px-6 sm:pb-6">
              {children}
            </div>
            {footer && (
              <div className="flex shrink-0 flex-wrap justify-end gap-3 border-t border-[var(--glass-border)] px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
