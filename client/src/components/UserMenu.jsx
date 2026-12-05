import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { History, LogOut, User, Play, ChevronDown } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import Avatar from './Avatar'

const itemClass = 'flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors'

export default function UserMenu() {
  const { user, loading, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (event) => {
      if (!wrapRef.current?.contains(event.target)) setOpen(false)
    }
    const onKey = (event) => { if (event.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (loading) {
    return <div className="skeleton w-10 h-10 rounded-2xl" aria-label="Loading account" />
  }

  if (!user) {
    return (
      <Link to="/login" className="btn-secondary text-sm py-2.5 px-4 flex items-center gap-2">
        <User className="w-4 h-4" /> <span className="hidden sm:inline">Log in</span>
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
        onClick={() => setOpen(value => !value)}
        className="flex items-center gap-2 p-1.5 pr-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 hover:border-primary-300 dark:hover:border-primary-700 transition-colors shadow-sm"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Open account menu"
      >
        <Avatar avatar={user.avatar} name={user.name} size="sm" />
        <span className="hidden sm:block text-sm font-bold text-slate-700 dark:text-slate-200 max-w-[9rem] truncate">{user.name}</span>
        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 mt-3 w-64 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-2xl shadow-slate-900/10 dark:shadow-black/40 p-2 z-50"
            role="menu"
          >
            <div className="px-3 py-2.5 border-b border-slate-100 dark:border-slate-800 mb-1.5">
              <p className="text-sm font-black text-slate-900 dark:text-white truncate">{user.name}</p>
              <p className="text-xs text-slate-400 dark:text-slate-500 truncate">{user.email || user.mobile}</p>
            </div>
            <Link to="/profile" onClick={() => setOpen(false)} className={itemClass} role="menuitem">
              <User className="w-4 h-4 text-primary-500" /> Profile
            </Link>
            <Link to="/history" onClick={() => setOpen(false)} className={itemClass} role="menuitem">
              <History className="w-4 h-4 text-violet-500" /> Interview history
            </Link>
            <Link to="/upload" onClick={() => setOpen(false)} className={itemClass} role="menuitem">
              <Play className="w-4 h-4 text-emerald-500" /> New interview
            </Link>
            <div className="h-px bg-slate-100 dark:bg-slate-800 my-1.5" />
            <button onClick={handleLogout} className={`${itemClass} w-full text-red-500 hover:text-red-600 dark:text-red-400`} role="menuitem">
              <LogOut className="w-4 h-4" /> Log out
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
