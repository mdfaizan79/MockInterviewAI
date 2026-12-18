import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { X } from 'lucide-react'
import { cx } from './cx'
import { lockScroll, unlockScroll } from '../../lib/scrollLock'
import { useBackClose } from '../../hooks/useBackClose'
import { useMediaQuery } from '../../hooks/useMediaQuery'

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
  widthClass = 'sm:w-[min(92vw,26rem)]',
}) {
  const reduce = useReducedMotion()
  const mobile = useMediaQuery('(max-width: 639px)')
  const titleId = useId()
  const panelRef = useRef(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useBackClose(open, onClose)

  useEffect(() => {
    if (!open) return undefined
    const previouslyFocused = document.activeElement
    const panel = panelRef.current
    const focusables = () => [...(panel?.querySelectorAll(FOCUSABLE) || [])]
      .filter(node => node.getAttribute('aria-hidden') !== 'true' && node.offsetParent !== null)

    const timer = window.setTimeout(() => {
      const first = focusables()[0]
      ;(first || panel)?.focus()
    }, 40)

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
    lockScroll()
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('keydown', onKey)
      unlockScroll()
      if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) {
        previouslyFocused.focus()
      }
    }
  }, [open])

  if (typeof document === 'undefined') return null

  const initial = reduce
    ? false
    : mobile
      ? { y: '100%' }
      : { x: side === 'right' ? '100%' : '-100%' }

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
            className="absolute inset-0 cursor-default bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.aside
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={title ? undefined : 'Drawer'}
            aria-labelledby={title ? titleId : undefined}
            tabIndex={-1}
            initial={initial}
            animate={mobile ? { y: 0, x: 0 } : { x: 0, y: 0 }}
            exit={reduce ? undefined : mobile ? { y: '100%' } : { x: side === 'right' ? '100%' : '-100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            className={cx(
              'glass-strong absolute flex flex-col overflow-hidden p-4 pb-[max(1rem,env(safe-area-inset-bottom))] outline-none sm:inset-y-0 sm:max-h-dvh sm:p-5 sm:pb-5',
              'inset-x-0 bottom-0 max-h-[90vh] max-h-[90dvh] rounded-t-3xl',
              'sm:w-[min(92vw,26rem)]',
              widthClass,
              // mobile always bottom sheet; above sm restore side placement
              side === 'right' ? 'sm:right-0 sm:left-auto sm:rounded-l-3xl sm:rounded-tr-none' : 'sm:left-0 sm:right-auto sm:rounded-r-3xl sm:rounded-tl-none',
              className,
            )}
          >
            <div aria-hidden className="mx-auto mb-1 h-1.5 w-11 shrink-0 rounded-full bg-white/20 sm:hidden" />
            <div className="mb-3 flex shrink-0 items-center justify-between gap-3">
              {title && <h2 id={titleId} className="min-w-0 font-display text-lg font-semibold text-ink">{title}</h2>}
              <button
                type="button"
                onClick={onClose}
                className="btn-icon ml-auto h-11 w-11 shrink-0"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-0.5">{children}</div>
            {footer && <div className="mt-4 shrink-0 border-t border-[var(--glass-border)] pt-4">{footer}</div>}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
