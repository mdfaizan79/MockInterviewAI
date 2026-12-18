import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { BookOpen, CircleHelp } from 'lucide-react'
import { cx } from '../ui/cx'

const openGuide = () => window.dispatchEvent(new CustomEvent('mockai:feature-guide'))

/** Logged-in Help menu. Feature guide opens the shared guide drawer. */
export default function HelpMenu({ className = '' }) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)
  const triggerRef = useRef(null)
  const reduce = useReducedMotion()

  useEffect(() => {
    if (!open) return undefined
    const onPointer = (event) => { if (!wrapRef.current?.contains(event.target)) setOpen(false) }
    const onKey = (event) => {
      if (event.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const choose = () => {
    setOpen(false)
    openGuide()
  }

  return (
    <div ref={wrapRef} className={cx('relative shrink-0', className)}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(value => !value)}
        className={cx(
          'inline-flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-xl border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
          open
            ? 'border-violet-400/40 bg-violet-400/10 text-ink'
            : 'border-[var(--glass-border)] bg-white/[0.04] text-ink-muted hover:border-violet-400/35 hover:text-ink',
        )}
        aria-label="Help"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <CircleHelp className="h-4 w-4" aria-hidden />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={reduce ? false : { opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: reduce ? 0 : 0.16 }}
            role="menu"
            aria-label="Help menu"
            className="glass-strong absolute right-0 top-full z-[60] mt-2 max-h-[min(72dvh,20rem)] w-[min(16rem,calc(100vw-1.5rem))] overflow-y-auto overscroll-contain rounded-2xl p-2 shadow-2xl"
          >
            <p className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-ink-muted">Help</p>
            <button
              type="button"
              role="menuitem"
              onClick={choose}
              className="flex min-h-11 w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
            >
              <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-violet-300" aria-hidden />
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-ink">Feature guide</span>
                <span className="mt-0.5 block text-[11px] leading-snug text-ink-muted">Read what each round does and how it works.</span>
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
