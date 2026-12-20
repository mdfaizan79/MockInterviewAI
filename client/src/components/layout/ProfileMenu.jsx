import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { BookOpen, ChevronDown, History, LogOut, Settings, User } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useDashboardData } from '../../context/DashboardContext'
import Avatar from '../ui/Avatar'
import { cx } from '../ui/cx'

const itemClass = 'flex min-h-11 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink-muted transition hover:bg-white/[0.06] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]'

export default function ProfileMenu({ className = '', compact = false }) {
  const { user, loading, logout } = useAuth()
  const dashboard = useDashboardData()
  const navigate = useNavigate()
  const reduce = useReducedMotion()
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const onPointer = (event) => { if (!wrapRef.current?.contains(event.target)) setOpen(false) }
    const onKey = (event) => { if (event.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (loading) return <span role="status" className="skeleton block h-11 w-11 rounded-xl"><span className="sr-only">Loading account</span></span>
  if (!user) {
    return (
      <Link to="/login" className="btn-secondary inline-flex min-h-11 items-center gap-2 px-3.5 py-2 text-xs">
        <User className="h-3.5 w-3.5" aria-hidden /> Log in
      </Link>
    )
  }

  const handleLogout = async () => {
    setOpen(false)
    await logout()
    navigate('/')
  }

  const level = dashboard?.data?.user

  return (
    <div className={cx('relative min-w-0', className)} ref={wrapRef}>
      <button
        type="button"
        onClick={() => setOpen(value => !value)}
        className={cx(
          'flex h-11 min-h-11 items-center gap-1.5 rounded-xl border p-1 pr-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)] sm:gap-2',
          open ? 'border-violet-400/40 bg-violet-400/10' : 'border-[var(--glass-border)] bg-white/[0.04] hover:border-violet-400/35',
        )}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Open profile menu"
      >
        <Avatar avatar={user.avatar} name={user.name} size="sm" />
        <span className={cx('min-w-0 max-w-[7rem] truncate text-sm font-semibold text-ink', compact ? 'hidden 2xl:block' : 'hidden sm:block')}>
          {String(user.name || 'You').split(' ')[0]}
        </span>
        <ChevronDown className={cx('h-3.5 w-3.5 shrink-0 text-ink-muted transition-transform', open && 'rotate-180')} aria-hidden />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={reduce ? false : { opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: reduce ? 0 : 0.16 }}
            className="glass-strong absolute right-0 top-full z-[60] mt-2 max-h-[min(72dvh,26rem)] w-[min(17rem,calc(100vw-1.5rem))] overflow-y-auto overscroll-contain rounded-2xl p-2 shadow-2xl"
            role="menu"
          >
            <div className="mb-1.5 border-b border-[var(--glass-border)] px-3 py-2.5">
              <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
              <p className="truncate text-xs text-ink-muted">{user.email || user.mobile}</p>
              {level ? (
                <p className="mt-1.5 inline-flex max-w-full items-center gap-1.5 truncate rounded-full border border-violet-400/25 bg-violet-400/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-violet-200">
                  Level {level.level} · {level.title}
                </p>
              ) : null}
            </div>
            <Link to="/profile" onClick={() => setOpen(false)} className={itemClass} role="menuitem">
              <User className="h-4 w-4 shrink-0 text-violet-300" aria-hidden /> Profile
            </Link>
            <Link to="/history" onClick={() => setOpen(false)} className={itemClass} role="menuitem">
              <History className="h-4 w-4 shrink-0 text-cyan-300" aria-hidden /> History
            </Link>
            <Link to="/profile#settings" onClick={() => setOpen(false)} className={itemClass} role="menuitem">
              <Settings className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden /> Settings
            </Link>
            <button
              type="button"
              onClick={() => { setOpen(false); window.dispatchEvent(new CustomEvent('mockai:feature-guide')) }}
              className={cx(itemClass, 'w-full text-left')}
              role="menuitem"
            >
              <BookOpen className="h-4 w-4 shrink-0 text-violet-300" aria-hidden /> Feature guide
            </button>
            <div className="my-1.5 h-px bg-[var(--glass-border)]" />
            <button type="button" onClick={handleLogout} className={cx(itemClass, 'w-full text-rose-300 hover:text-rose-200')} role="menuitem">
              <LogOut className="h-4 w-4 shrink-0" aria-hidden /> Logout
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
