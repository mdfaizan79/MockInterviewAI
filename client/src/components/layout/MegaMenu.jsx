import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ChevronDown, Clock } from 'lucide-react'
import Badge from '../ui/Badge'
import { cx } from '../ui/cx'
import { featureTone, featureTo, isFeatureAvailable, statusLabel } from '../../lib/features'
import { prefetchRoute } from '../../lib/routePrefetch'
import { useMediaQuery } from '../../hooks/useMediaQuery'

/**
 * Desktop mega-menu. Controlled by Navbar so only one menu can be open.
 * Supports pointer hover on fine-pointer devices, tap/click everywhere, Esc,
 * outside click, arrow keys and a Tab focus loop. Panel position is clamped to
 * the viewport and scrolls internally on short screens.
 */
export default function MegaMenu({
  id,
  label,
  items = [],
  open,
  onOpenChange,
  isActive = false,
  countFor,
  align = 'center',
}) {
  const reduce = useReducedMotion()
  const fineHover = useMediaQuery('(hover: hover) and (pointer: fine)')
  const wrapRef = useRef(null)
  const triggerRef = useRef(null)
  const itemRefs = useRef([])
  const openedByKeyboard = useRef(false)
  const [panelLeft, setPanelLeft] = useState(null)

  const focusItem = useCallback((index) => {
    const nodes = itemRefs.current.filter(Boolean)
    if (!nodes.length) return
    const next = ((index % nodes.length) + nodes.length) % nodes.length
    nodes[next]?.focus()
  }, [])

  const close = useCallback((restoreFocus = false) => {
    onOpenChange(null)
    if (restoreFocus) triggerRef.current?.focus()
  }, [onOpenChange])

  const positionPanel = useCallback(() => {
    const wrap = wrapRef.current
    if (!wrap) return
    const trigger = triggerRef.current?.getBoundingClientRect()
    if (!trigger) return
    const wrapRect = wrap.getBoundingClientRect()
    const panel = wrap.querySelector('[role="menu"]')
    const panelWidth = Math.min(panel?.offsetWidth || (items.length > 4 ? 704 : 320), window.innerWidth - 32)
    const gap = 16
    let left
    if (align === 'right') {
      left = trigger.right - wrapRect.left - panelWidth
    } else if (align === 'left') {
      left = trigger.left - wrapRect.left
    } else {
      left = trigger.left - wrapRect.left + trigger.width / 2 - panelWidth / 2
    }
    const minLeft = gap - wrapRect.left
    const maxLeft = window.innerWidth - gap - panelWidth - wrapRect.left
    left = Math.max(minLeft, Math.min(maxLeft, left))
    setPanelLeft(Math.round(left))
  }, [align, items.length])

  useLayoutEffect(() => {
    if (!open) return undefined
    positionPanel()
    const onResize = () => positionPanel()
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [open, positionPanel])

  useEffect(() => {
    if (!open) return undefined
    const onPointer = (event) => {
      if (!wrapRef.current?.contains(event.target)) close()
    }
    document.addEventListener('mousedown', onPointer)
    return () => document.removeEventListener('mousedown', onPointer)
  }, [open, close])

  useEffect(() => {
    if (open && openedByKeyboard.current) {
      const timer = window.setTimeout(() => focusItem(0), 40)
      openedByKeyboard.current = false
      return () => window.clearTimeout(timer)
    }
    return undefined
  }, [open, focusItem])

  const openMenu = (keyboard = false) => {
    openedByKeyboard.current = keyboard
    onOpenChange(id)
  }

  const onTriggerKeyDown = (event) => {
    if (['ArrowDown', 'Enter', ' '].includes(event.key)) {
      event.preventDefault()
      openMenu(true)
    }
    if (event.key === 'Escape' && open) close(true)
  }

  const onPanelKeyDown = (event) => {
    const nodes = itemRefs.current.filter(Boolean)
    const current = nodes.indexOf(document.activeElement)
    if (event.key === 'Escape') {
      event.preventDefault()
      close(true)
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      focusItem(current + 1)
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      focusItem(current - 1)
      return
    }
    if (event.key === 'Home') {
      event.preventDefault()
      focusItem(0)
      return
    }
    if (event.key === 'End') {
      event.preventDefault()
      focusItem(nodes.length - 1)
      return
    }
    if (event.key === 'Tab' && nodes.length) {
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
  }

  const wide = items.length > 4

  return (
    <div
      ref={wrapRef}
      className="relative shrink-0"
      onMouseEnter={fineHover ? () => onOpenChange(id) : undefined}
      onMouseLeave={fineHover ? () => { if (!wrapRef.current?.contains(document.activeElement)) onOpenChange(null) } : undefined}
    >
      <button
        ref={triggerRef}
        type="button"
        onClick={() => (open ? close() : openMenu(false))}
        onKeyDown={onTriggerKeyDown}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={`mega-${id}`}
        className={cx(
          'inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)] xl:px-3',
          open || isActive
            ? 'bg-white/[0.07] text-ink shadow-[inset_0_1px_0_rgba(255,255,255,.08)]'
            : 'text-ink-muted hover:bg-white/[0.05] hover:text-ink',
        )}
      >
        {label}
        <ChevronDown className={cx('h-3.5 w-3.5 transition-transform', open && 'rotate-180')} aria-hidden />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id={`mega-${id}`}
            role="menu"
            aria-label={`${label} menu`}
            onKeyDown={onPanelKeyDown}
            initial={reduce ? false : { opacity: 0, y: -8, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, y: -6, scale: 0.985 }}
            transition={{ duration: reduce ? 0 : 0.18, ease: [0.16, 1, 0.3, 1] }}
            style={panelLeft != null ? { left: panelLeft } : undefined}
            className={cx(
              'glass-strong absolute top-full z-[60] mt-3 max-h-[min(72dvh,34rem)] overflow-y-auto overscroll-contain rounded-2xl p-2 shadow-2xl sm:rounded-3xl sm:p-2.5',
              wide ? 'w-[min(44rem,calc(100vw-2rem))]' : 'w-[min(20rem,calc(100vw-2rem))]',
              panelLeft == null && 'left-0',
            )}
          >
            <div className={cx('grid gap-1', wide && 'sm:grid-cols-2')}>
              {items.map((feature, index) => {
                const Icon = feature.icon
                const tone = featureTone(feature)
                const available = isFeatureAvailable(feature)
                const to = featureTo(feature)
                const badge = statusLabel(feature)
                const badgeTone = feature.status === 'new' ? 'lime' : feature.status === 'beta' ? 'cyan' : feature.status === 'coming-soon' ? 'neutral' : 'violet'

                const content = (
                  <>
                    <span className={cx('mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border sm:h-9 sm:w-9', tone.border, tone.bg, tone.text)}>
                      <Icon className="h-4 w-4" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <span className="min-w-0 truncate text-sm font-semibold text-ink">{feature.name}</span>
                        {badge && <Badge tone={badgeTone} className="shrink-0">{badge}</Badge>}
                      </span>
                      <span className="mt-0.5 block text-xs leading-snug text-ink-muted">{feature.description}</span>
                    </span>
                  </>
                )

                const className = cx(
                  'flex min-h-11 w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
                  available ? 'hover:bg-white/[0.06]' : 'cursor-not-allowed opacity-60',
                )

                if (!available) {
                  return (
                    <div
                      key={feature.id}
                      ref={node => { itemRefs.current[index] = node }}
                      role="menuitem"
                      aria-disabled="true"
                      tabIndex={0}
                      className={className}
                      title={feature.disabledReason || 'Coming soon'}
                    >
                      {content}
                      <Clock className="mt-1 h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden />
                    </div>
                  )
                }

                const count = countFor?.(feature)
                return (
                  <Link
                    key={feature.id}
                    to={to}
                    ref={node => { itemRefs.current[index] = node }}
                    role="menuitem"
                    tabIndex={0}
                    className={className}
                    onClick={() => close()}
                    onMouseEnter={() => prefetchRoute(feature.route)}
                    onFocus={() => prefetchRoute(feature.route)}
                  >
                    {content}
                    {count ? (
                      <Badge tone="amber" className="mt-1 shrink-0">{count}</Badge>
                    ) : null}
                  </Link>
                )
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
