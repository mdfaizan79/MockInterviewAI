import { useEffect, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  Briefcase, ChevronDown, FileSearch, History, MessageSquare, Menu, Mic, PlusCircle,
  Search, Sparkles, User, X, Brain, Command,
} from 'lucide-react'
import ThemeToggle from './ThemeToggle'
import UserMenu from './UserMenu'
import Logo from './layout/Logo'
import { cx } from './ui/cx'
import Kbd from './ui/Kbd'

const TOOL_LINKS = [
  { to: '/ats', label: 'ATS Resume Check', desc: 'Score your resume for real ATS filters', icon: FileSearch },
  { to: '/voice-interview', label: 'Voice Interview', desc: 'Answer out loud with a live transcript', icon: Mic },
  { to: '/practice', label: 'Practice Mistakes', desc: 'Revisit questions you got wrong', icon: Brain },
  { to: '/jd-interview', label: 'Job Description Interview', desc: 'Target a specific role', icon: Briefcase },
  { to: '/project-deepdive', label: 'Project Deep Dive', desc: 'Get grilled on your own projects', icon: Sparkles },
  { to: '/hr-round', label: 'HR Round', desc: 'Behavioral and culture-fit practice', icon: MessageSquare },
]

function ToolMenu() {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const onClick = (event) => { if (!ref.current?.contains(event.target)) setOpen(false) }
    const onKey = (event) => { if (event.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onClick); document.removeEventListener('keydown', onKey) }
  }, [open])

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(value => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={cx(
          'inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition',
          open ? 'bg-white/[0.07] text-ink' : 'text-ink-muted hover:bg-white/[0.05] hover:text-ink',
        )}
      >
        Tools <ChevronDown className={cx('h-3.5 w-3.5 transition-transform', open && 'rotate-180')} aria-hidden />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            role="menu"
            className="glass-strong absolute left-0 top-full z-50 mt-2 w-80 rounded-2xl p-2 shadow-2xl"
          >
            {TOOL_LINKS.map(item => {
              const Icon = item.icon
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setOpen(false)}
                  role="menuitem"
                  className="flex items-start gap-3 rounded-xl px-3 py-2.5 transition hover:bg-white/[0.06]"
                >
                  <span className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-violet-300">
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-ink">{item.label}</span>
                    <span className="block text-xs text-ink-muted">{item.desc}</span>
                  </span>
                </Link>
              )
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

const navClass = ({ isActive }) => cx(
  'rounded-xl px-3 py-2 text-sm font-semibold transition',
  isActive ? 'bg-white/[0.08] text-ink shadow-[inset_0_1px_0_rgba(255,255,255,.08)]' : 'text-ink-muted hover:bg-white/[0.05] hover:text-ink',
)

export default function AppHeader({ title, minimal = false }) {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const reduce = useReducedMotion()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  const openPalette = () => window.dispatchEvent(new CustomEvent('mockai:palette'))

  return (
    <header className={cx('sticky top-0 z-40 w-full transition-all duration-300', scrolled ? 'pt-2' : 'pt-4')}>
      <div className="page-shell">
        <div
          className={cx(
            'flex h-[var(--nav-height)] items-center gap-3 rounded-2xl px-3 transition-all duration-300 sm:px-4',
            scrolled ? 'glass-strong shadow-[0_18px_50px_-30px_rgba(0,0,0,.9)]' : 'border border-transparent bg-transparent',
          )}
        >
          <Link to="/" className="shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]" aria-label="MockAI home">
            <Logo size="sm" />
          </Link>

          {title && !minimal && (
            <div className="ml-1 hidden items-center gap-2 border-l border-white/10 pl-3 lg:flex">
              <span className="max-w-[12rem] truncate text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">{title}</span>
            </div>
          )}

          {!minimal && (
            <nav className="ml-2 hidden items-center gap-0.5 lg:flex" aria-label="Main">
              <NavLink to="/upload" className={navClass}>
                <span className="inline-flex items-center gap-1.5"><PlusCircle className="h-3.5 w-3.5" aria-hidden /> New interview</span>
              </NavLink>
              <NavLink to="/history" className={navClass}>
                <span className="inline-flex items-center gap-1.5"><History className="h-3.5 w-3.5" aria-hidden /> History</span>
              </NavLink>
              <NavLink to="/profile" className={navClass}>
                <span className="inline-flex items-center gap-1.5"><User className="h-3.5 w-3.5" aria-hidden /> Profile</span>
              </NavLink>
              <ToolMenu />
            </nav>
          )}

          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={openPalette}
              className="hidden items-center gap-2 rounded-xl border border-[var(--glass-border)] bg-white/[0.04] px-3 py-2 text-xs font-medium text-ink-muted transition hover:border-violet-400/35 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)] sm:inline-flex"
              aria-label="Open command palette"
            >
              <Search className="h-3.5 w-3.5" aria-hidden />
              <span className="hidden md:inline">Search</span>
              <span className="hidden items-center gap-0.5 md:inline-flex"><Kbd>⌘</Kbd><Kbd>K</Kbd></span>
            </button>
            <ThemeToggle size="sm" />
            <div className="hidden sm:block"><UserMenu /></div>
            {!minimal && (
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="btn-icon h-9 w-9 lg:hidden"
                aria-label="Open navigation menu"
                aria-expanded={open}
              >
                <Menu className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduce ? undefined : { opacity: 0 }}
            className="fixed inset-0 z-[80] lg:hidden"
          >
            <button type="button" aria-label="Close navigation" tabIndex={-1} className="absolute inset-0 bg-black/65 backdrop-blur-sm" onClick={() => setOpen(false)} />
            <motion.div
              initial={reduce ? false : { x: '100%' }}
              animate={{ x: 0 }}
              exit={reduce ? undefined : { x: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 34 }}
              className="glass-strong absolute inset-y-0 right-0 flex w-[min(88vw,22rem)] flex-col p-5"
            >
              <div className="mb-6 flex items-center justify-between">
                <Logo size="sm" />
                <button type="button" onClick={() => setOpen(false)} className="btn-icon h-9 w-9" aria-label="Close menu">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <nav className="flex flex-col gap-1" aria-label="Mobile">
                {[
                  { to: '/upload', label: 'New interview', icon: PlusCircle },
                  { to: '/history', label: 'Interview history', icon: History },
                  { to: '/profile', label: 'Profile', icon: User },
                  ...TOOL_LINKS,
                ].map(item => {
                  const Icon = item.icon
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-ink-muted transition hover:bg-white/[0.06] hover:text-ink"
                    >
                      <Icon className="h-4 w-4 text-violet-300" aria-hidden /> {item.label}
                    </Link>
                  )
                })}
              </nav>
              <div className="mt-auto flex items-center justify-between gap-3 border-t border-[var(--glass-border)] pt-4">
                <div className="sm:hidden"><UserMenu /></div>
                <button type="button" onClick={() => { setOpen(false); openPalette() }} className="btn-secondary px-3 py-2 text-xs">
                  <Command className="h-3.5 w-3.5" /> Command palette
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
