import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, History, LogOut, Play, Settings, User, Sparkles } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import Avatar from './ui/Avatar'
import { cx } from './ui/cx'

const itemClass = 'flex min-h-11 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink-muted transition hover:bg-white/[0.06] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]'

export default function UserMenu() {
  const { user, loading, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const onPointer = (event) => { if (!wrapRef.current?.contains(event.target)) setOpen(false) }
    const onKey = (event) => { if (event.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onPointer); document.removeEventListener('keydown', onKey) }
  }, [open])

  if (loading) {
    return <div role="status" className="skeleton h-11 w-11 rounded-xl"><span className="sr-only">Loading account</span></div>
  }

  if (!user) {
    return (
      <Link
        to="/login"
        className="btn-secondary inline-flex min-h-11 items-center gap-2 px-3.5 py-2 text-xs"
      >
        <User className="h-3.5 w-3.5" aria-hidden /> <span>Log in</span>
      </Link>
    )
  }

  const handleLogout = async () => {
    setOpen(false)
    await logout()
    navigate('/')
  }

  return (
    <div className="relative" ref={wrapRef}>
      <button
        type="button"
        onClick={() => setOpen(value => !value)}
        className={cx(
          'flex min-h-11 items-center gap-2 rounded-xl border p-1 pr-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
          open ? 'border-violet-400/40 bg-violet-400/10' : 'border-[var(--glass-border)] bg-white/[0.04] hover:border-violet-400/35',
        )}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Open account menu"
      >
        <Avatar avatar={user.avatar} name={user.name} size="sm" />
        <span className="hidden max-w-[8rem] truncate text-xs font-bold text-ink sm:block">{user.name?.split(' ')[0] || 'You'}</span>
        <ChevronDown className={cx('h-3.5 w-3.5 text-ink-muted transition-transform', open && 'rotate-180')} aria-hidden />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.16 }}
            className="glass-strong absolute right-0 z-[60] mt-2 max-h-[min(72dvh,26rem)] w-[min(16rem,calc(100vw-1.5rem))] overflow-y-auto overscroll-contain rounded-2xl p-2 shadow-2xl"
            role="menu"
          >
            <div className="mb-1.5 border-b border-[var(--glass-border)] px-3 py-2.5">
              <p className="break-words-safe text-sm font-semibold text-ink">{user.name}</p>
              <p className="break-words-safe text-xs text-ink-muted">{user.email || user.mobile}</p>
            </div>
            <Link to="/profile" onClick={() => setOpen(false)} className={itemClass} role="menuitem">
              <User className="h-4 w-4 shrink-0 text-violet-300" aria-hidden /> Profile
            </Link>
            <Link to="/history" onClick={() => setOpen(false)} className={itemClass} role="menuitem">
              <History className="h-4 w-4 shrink-0 text-cyan-300" aria-hidden /> Interview history
            </Link>
            <Link to="/upload" onClick={() => setOpen(false)} className={itemClass} role="menuitem">
              <Play className="h-4 w-4 shrink-0 text-lime-300" aria-hidden /> New interview
            </Link>
            <Link to="/profile#settings" onClick={() => setOpen(false)} className={itemClass} role="menuitem">
              <Settings className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden /> Settings
            </Link>
            <div className="my-1.5 h-px bg-[var(--glass-border)]" />
            <button type="button" onClick={handleLogout} className={cx(itemClass, 'w-full text-rose-300 hover:text-rose-200')} role="menuitem">
              <LogOut className="h-4 w-4 shrink-0" aria-hidden /> Log out
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
