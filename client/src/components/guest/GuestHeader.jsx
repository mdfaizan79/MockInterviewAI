import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ChevronDown, Command, LogIn, Menu, Search, Sparkles, X } from 'lucide-react'
import Logo from '../layout/Logo'
import ThemeToggle from '../ui/ThemeToggle'
import Badge from '../ui/Badge'
import { cx } from '../ui/cx'
import { hubFeatures, statusLabel } from '../../lib/features'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { useBackClose } from '../../hooks/useBackClose'
import { lockScroll, unlockScroll } from '../../lib/scrollLock'

const openPalette = () => window.dispatchEvent(new CustomEvent('mockai:palette'))

const badgeTone = (status) => (
  status === 'new' ? 'lime' : status === 'beta' ? 'cyan' : status === 'coming-soon' ? 'neutral' : 'violet'
)

const anchorClass = 'inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold text-ink-muted transition hover:bg-white/[0.05] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]'

const scrollToSection = (hash) => {
  if (typeof document === 'undefined') return
  const target = document.getElementById(hash.replace('#', ''))
  if (!target) return
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  window.history.replaceState(null, '', hash)
}

/**
 * Logged-out header for the public Feature Guide on /dashboard.
 * No dashboard data hooks or user widgets are rendered here.
 */
export default function GuestHeader({ onLogin, onFeature }) {
  const reduce = useReducedMotion()
  const fineHover = useMediaQuery('(hover: hover) and (pointer: fine)')
  const features = useMemo(() => hubFeatures(), [])
  const [featuresOpen, setFeaturesOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const wrapRef = useRef(null)
  const triggerRef = useRef(null)
  const itemRefs = useRef([])
  const openedByKeyboard = useRef(false)
  const openedByHover = useRef(false)

  useEffect(() => {
    if (!featuresOpen) openedByHover.current = false
  }, [featuresOpen])

  useEffect(() => {
    if (!featuresOpen) return undefined
    const onPointer = (event) => {
      if (!wrapRef.current?.contains(event.target)) {
        openedByHover.current = false
        setFeaturesOpen(false)
      }
    }
    const onKey = (event) => {
      if (event.key === 'Escape') {
        openedByHover.current = false
        setFeaturesOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [featuresOpen])

  useEffect(() => {
    if (featuresOpen && openedByKeyboard.current) {
      const id = window.setTimeout(() => itemRefs.current[0]?.focus(), 30)
      openedByKeyboard.current = false
      return () => window.clearTimeout(id)
    }
    return undefined
  }, [featuresOpen])

  useBackClose(mobileOpen, () => setMobileOpen(false))

  useEffect(() => {
    if (!mobileOpen) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') setMobileOpen(false)
    }
    document.addEventListener('keydown', onKey)
    lockScroll()
    return () => {
      document.removeEventListener('keydown', onKey)
      unlockScroll()
    }
  }, [mobileOpen])

  const onTriggerKeyDown = (event) => {
    if (['ArrowDown', 'Enter', ' '].includes(event.key)) {
      event.preventDefault()
      openedByKeyboard.current = true
      openedByHover.current = false
      setFeaturesOpen(true)
    }
  }

  // A mouse click arrives after mouseenter already opened the menu. Treat that
  // first click as "stay open" instead of toggling straight back to closed.
  const onTriggerClick = () => {
    if (openedByHover.current) {
      openedByHover.current = false
      setFeaturesOpen(true)
      return
    }
    setFeaturesOpen(value => !value)
  }

  const onMenuKeyDown = (event) => {
    const nodes = itemRefs.current.filter(Boolean)
    const current = nodes.indexOf(document.activeElement)
    if (event.key === 'Escape') {
      event.preventDefault()
      setFeaturesOpen(false)
      triggerRef.current?.focus()
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      nodes[(current + 1 + nodes.length) % nodes.length]?.focus()
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      nodes[(current - 1 + nodes.length) % nodes.length]?.focus()
    } else if (event.key === 'Home') {
      event.preventDefault()
      nodes[0]?.focus()
    } else if (event.key === 'End') {
      event.preventDefault()
      nodes[nodes.length - 1]?.focus()
    }
  }

  const selectFeature = (feature) => {
    setFeaturesOpen(false)
    setMobileOpen(false)
    onFeature?.(feature)
  }

  const jump = (hash, event) => {
    event?.preventDefault()
    setMobileOpen(false)
    scrollToSection(hash)
  }

  return (
    <>
      <header className="sticky top-0 z-40 w-full pt-2 sm:pt-3">
        <div className="page-shell">
          <div className="flex min-h-[var(--nav-height)] min-w-0 items-center gap-1.5 rounded-2xl border border-[var(--glass-border)] bg-[color:var(--glass-bg-strong)] px-2.5 shadow-[var(--glass-inner),0_18px_50px_-34px_rgba(0,0,0,.9)] backdrop-blur-xl sm:gap-2 sm:px-4">
            <Link
              to="/dashboard"
              className="inline-flex min-h-11 shrink-0 items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
              aria-label="MockAI feature guide home"
            >
              <Logo size="sm" />
            </Link>

            <nav className="ml-2 hidden items-center gap-0.5 lg:flex" aria-label="Feature guide">
              <div
                ref={wrapRef}
                className="relative"
                onMouseEnter={fineHover ? () => {
                  if (!featuresOpen) {
                    openedByHover.current = true
                    setFeaturesOpen(true)
                  }
                } : undefined}
                onMouseLeave={fineHover ? () => {
                  if (!wrapRef.current?.contains(document.activeElement)) {
                    openedByHover.current = false
                    setFeaturesOpen(false)
                  }
                } : undefined}
              >
                <button
                  ref={triggerRef}
                  type="button"
                  onClick={onTriggerClick}
                  onKeyDown={onTriggerKeyDown}
                  aria-haspopup="true"
                  aria-expanded={featuresOpen}
                  aria-controls="guest-features-menu"
                  className={cx(
                    'inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
                    featuresOpen ? 'bg-white/[0.08] text-ink' : 'text-ink-muted hover:bg-white/[0.05] hover:text-ink',
                  )}
                >
                  Features <ChevronDown className={cx('h-3.5 w-3.5 transition-transform', featuresOpen && 'rotate-180')} aria-hidden />
                </button>

                <AnimatePresence>
                  {featuresOpen && (
                    <motion.div
                      id="guest-features-menu"
                      initial={reduce ? false : { opacity: 0, y: -8, scale: 0.985 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={reduce ? undefined : { opacity: 0, y: -6 }}
                      transition={{ duration: reduce ? 0 : 0.16 }}
                      role="group"
                      aria-label="All features"
                      onKeyDown={onMenuKeyDown}
                      className="glass-strong absolute left-0 top-full z-[60] mt-3 max-h-[min(72dvh,34rem)] w-[min(44rem,calc(100vw-2rem))] overflow-y-auto overscroll-contain rounded-2xl p-2 shadow-2xl sm:rounded-3xl sm:p-2.5"
                    >
                      <div className="grid gap-1 sm:grid-cols-2">
                        {features.map((feature, index) => {
                          const Icon = feature.icon
                          const badge = statusLabel(feature)
                          return (
                            <button
                              key={feature.id}
                              ref={node => { itemRefs.current[index] = node }}
                              type="button"
                              onClick={() => selectFeature(feature)}
                              className="flex min-h-11 w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
                            >
                              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-400/25 bg-violet-400/10 text-violet-200">
                                <Icon className="h-4 w-4" aria-hidden />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="flex items-center gap-2">
                                  <span className="truncate text-sm font-semibold text-ink">{feature.name}</span>
                                  {badge && <Badge tone={badgeTone(feature.status)} className="shrink-0">{badge}</Badge>}
                                </span>
                                <span className="mt-0.5 block text-xs leading-snug text-ink-muted">{feature.description}</span>
                              </span>
                            </button>
                          )
                        })}
                      </div>
                      <p className="mt-1 border-t border-[var(--glass-border)] px-3 pt-2.5 text-[11px] text-ink-muted">
                        Open any feature to read its guide — no account required.
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <a href="#how-it-works" onClick={event => jump('#how-it-works', event)} className={anchorClass}>How it works</a>
              <a href="#sample-report" onClick={event => jump('#sample-report', event)} className={anchorClass}>Sample report</a>
              <a href="#faq" onClick={event => jump('#faq', event)} className={anchorClass}>FAQ</a>
            </nav>

            <div className="ml-auto hidden items-center gap-2 lg:flex">
              <ThemeToggle size="sm" />
              <button
                type="button"
                onClick={openPalette}
                className="inline-flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-xl border border-[var(--glass-border)] bg-white/[0.04] text-ink-muted transition hover:border-violet-400/35 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
                aria-label="Open command palette"
                title="Search features (⌘K)"
              >
                <Search className="h-4 w-4" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => onLogin?.()}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-ink-muted transition hover:bg-white/[0.05] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden /> Log in
              </button>
              <button
                type="button"
                onClick={() => onLogin?.()}
                className="btn-primary min-h-11 gap-1.5 rounded-xl px-4 py-2 text-xs font-bold shadow-[0_0_32px_-8px_rgba(124,92,255,.95),0_14px_34px_-12px_rgba(124,92,255,.8)]"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden /> Get started free
              </button>
            </div>

            {/* Mobile top bar: logo + Log in + menu */}
            <div className="ml-auto flex items-center gap-1.5 lg:hidden">
              <button
                type="button"
                onClick={() => onLogin?.()}
                className="inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold text-ink-muted transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--glass-border)] bg-white/[0.04] text-ink transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
                aria-label="Open menu"
                aria-expanded={mobileOpen}
                aria-controls="guest-mobile-menu"
              >
                <Menu className="h-5 w-5" aria-hidden />
              </button>
            </div>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            className="fixed inset-0 z-[80] lg:hidden"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduce ? undefined : { opacity: 0 }}
          >
            <button
              type="button"
              tabIndex={-1}
              aria-label="Close menu"
              className="absolute inset-0 bg-black/65 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              id="guest-mobile-menu"
              role="dialog"
              aria-modal="true"
              aria-label="Feature guide menu"
              initial={reduce ? false : { x: '100%' }}
              animate={{ x: 0 }}
              exit={reduce ? undefined : { x: '100%' }}
              transition={{ type: 'spring', stiffness: 340, damping: 34 }}
              className="glass-strong absolute inset-y-0 right-0 flex w-[min(92vw,22rem)] flex-col overflow-y-auto overscroll-contain p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]"
            >
              <div className="flex items-center justify-between gap-3">
                <Logo size="sm" />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--glass-border)] text-ink"
                  aria-label="Close menu"
                  autoFocus
                >
                  <X className="h-5 w-5" aria-hidden />
                </button>
              </div>

              <nav className="mt-5 space-y-1" aria-label="Feature guide links">
                {[
                  ['#feature-guide', 'Features'],
                  ['#how-it-works', 'How it works'],
                  ['#sample-report', 'Sample report'],
                  ['#faq', 'FAQ'],
                ].map(([href, label]) => (
                  <a
                    key={href}
                    href={href}
                    onClick={event => jump(href, event)}
                    className="flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold text-ink-muted transition hover:bg-white/[0.06] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
                  >
                    {label}
                  </a>
                ))}
              </nav>

              <div className="mt-4 border-t border-[var(--glass-border)] pt-4">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">All features</p>
                <div className="space-y-1">
                  {features.map(feature => {
                    const Icon = feature.icon
                    const badge = statusLabel(feature)
                    return (
                      <button
                        key={feature.id}
                        type="button"
                        onClick={() => selectFeature(feature)}
                        className="flex min-h-11 w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-violet-400/25 bg-violet-400/10 text-violet-200">
                          <Icon className="h-4 w-4" aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1 truncate text-xs font-semibold text-ink">{feature.name}</span>
                        {badge && <Badge tone={badgeTone(feature.status)} className="shrink-0">{badge}</Badge>}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2 border-t border-[var(--glass-border)] pt-4">
                <ThemeToggle size="lg" />
                <button
                  type="button"
                  onClick={() => { setMobileOpen(false); openPalette() }}
                  className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--glass-border)] px-3 text-xs font-semibold text-ink-muted"
                >
                  <Command className="h-4 w-4" aria-hidden /> Search features
                </button>
              </div>
              <button
                type="button"
                onClick={() => { setMobileOpen(false); onLogin?.() }}
                className="btn-primary mt-3 min-h-11 w-full gap-2 text-sm"
              >
                <Sparkles className="h-4 w-4" aria-hidden /> Get started free
              </button>
              <p className="mt-3 text-center text-[11px] text-ink-muted">Reading the guide is free. Sign in to start.</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile bottom bar with safe-area padding */}
      <nav
        aria-label="Feature guide quick links"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--glass-border)] bg-[color:var(--glass-bg-strong)] pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-4">
          <a href="#feature-guide" onClick={event => jump('#feature-guide', event)} className="flex min-h-[3.25rem] items-center justify-center px-1 text-center text-[11px] font-semibold text-ink-muted transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--violet)]">Features</a>
          <a href="#how-it-works" onClick={event => jump('#how-it-works', event)} className="flex min-h-[3.25rem] items-center justify-center px-1 text-center text-[11px] font-semibold text-ink-muted transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--violet)]">How it works</a>
          <a href="#sample-report" onClick={event => jump('#sample-report', event)} className="flex min-h-[3.25rem] items-center justify-center px-1 text-center text-[11px] font-semibold text-ink-muted transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--violet)]">Sample</a>
          <button type="button" onClick={() => onLogin?.()} className="flex min-h-[3.25rem] items-center justify-center px-1 text-center text-[11px] font-bold text-violet-200 transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--violet)]">Log in</button>
        </div>
      </nav>
    </>
  )
}
