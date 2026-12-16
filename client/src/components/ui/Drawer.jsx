import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { X } from 'lucide-react'
import { cx } from './cx'

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

export default function Drawer({
  open,
  onClose,
  title,
  children,
  footer,
  side = 'right',
  className = '',
  widthClass = 'w-[min(92vw,26rem)]',
}) {
  const reduce = useReducedMotion()
  const titleId = useId()
  const panelRef = useRef(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    if (!open) return undefined
    const previouslyFocused = document.activeElement
    const panel = panelRef.current
    const focusables = () => [...(panel?.querySelectorAll(FOCUSABLE) || [])]
      .filter(node => node.getAttribute('aria-hidden') !== 'true' && node.offsetParent !== null)

    const timer = window.setTimeout(() => {
      const first = focusables()[0]
      ;(first || panel)?.focus()
    }, 20)

    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeRef.current?.()
        return
      }
      if (event.key !== 'Tab' || !panel) return
      const items = focusables()
      if (!items.length) {
        event.preventDefault()
        panel.focus()
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      if (event.shiftKey && (active === first || !panel.contains(active))) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (active === last || !panel.contains(active))) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKey)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
      if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) {
        previouslyFocused.focus()
      }
    }
  }, [open])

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
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={title ? undefined : 'Drawer'}
            aria-labelledby={title ? titleId : undefined}
            tabIndex={-1}
            initial={reduce ? false : { x: side === 'right' ? '100%' : '-100%' }}
            animate={{ x: 0 }}
            exit={reduce ? undefined : { x: side === 'right' ? '100%' : '-100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            className={cx(
              'glass-strong absolute inset-y-0 flex flex-col p-5 outline-none',
              widthClass,
              side === 'right' ? 'right-0 rounded-l-3xl' : 'left-0 rounded-r-3xl',
              className,
            )}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              {title && <h2 id={titleId} className="font-display text-lg font-semibold text-ink">{title}</h2>}
              <button
                type="button"
                onClick={onClose}
                className="btn-icon ml-auto h-9 w-9 shrink-0"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-0.5">{children}</div>
            {footer && <div className="mt-4 border-t border-[var(--glass-border)] pt-4">{footer}</div>}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
