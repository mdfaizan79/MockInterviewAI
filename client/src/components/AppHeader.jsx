import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Brain, History, PlusCircle, User, Menu, X, FileText, RotateCcw, Briefcase, MessageSquare } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import ThemeToggle from './ThemeToggle'
import UserMenu from './UserMenu'

const linkClass = ({ isActive }) =>
  `relative px-3 py-2 rounded-xl text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
    isActive
      ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-white/[0.06]'
  }`

export default function AppHeader({ title }) {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const reduce = useReducedMotion()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className={`sticky top-0 z-40 transition-all duration-300 border-b ${scrolled ? 'bg-white/82 dark:bg-[#0a0d1a]/82 backdrop-blur-xl border-slate-200/70 dark:border-white/10 shadow-[0_10px_30px_-20px_rgba(0,0,0,.45)]' : 'bg-white/60 dark:bg-[#0a0d1a]/50 backdrop-blur-md border-transparent'}`}>
      <div className={`max-w-6xl mx-auto px-4 flex items-center justify-between gap-3 transition-all duration-300 ${scrolled ? 'h-14' : 'h-16'}`}>
        <Link to="/" className="flex items-center gap-2.5 flex-shrink-0 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-xl">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Brain className="w-4 h-4 text-white" />
          </div>
          <span className="font-display font-bold text-slate-900 dark:text-white text-lg tracking-tight">MockAI</span>
          {title && <span className="hidden md:inline text-sm text-slate-400 dark:text-slate-500 font-medium truncate">/ {title}</span>}
        </Link>

        <nav className="hidden sm:flex items-center gap-1">
          <NavLink to="/upload" className={linkClass}><span className="inline-flex items-center gap-1.5"><PlusCircle className="w-4 h-4" /> New</span></NavLink>
          <NavLink to="/jd-interview" className={linkClass}><span className="inline-flex items-center gap-1.5"><Briefcase className="w-4 h-4" /> JD</span></NavLink>
          <NavLink to="/ats" className={linkClass}><span className="inline-flex items-center gap-1.5"><FileText className="w-4 h-4" /> ATS</span></NavLink>
          <NavLink to="/practice" className={linkClass}><span className="inline-flex items-center gap-1.5"><RotateCcw className="w-4 h-4" /> Practice</span></NavLink>
          <NavLink to="/hr-round" className={linkClass}><span className="inline-flex items-center gap-1.5"><MessageSquare className="w-4 h-4" /> HR</span></NavLink>
          <NavLink to="/history" className={linkClass}><span className="inline-flex items-center gap-1.5"><History className="w-4 h-4" /> History</span></NavLink>
          <NavLink to="/profile" className={linkClass}><span className="inline-flex items-center gap-1.5"><User className="w-4 h-4" /> Profile</span></NavLink>
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <div className="hidden sm:block"><UserMenu /></div>
          <motion.button
            whileTap={reduce ? undefined : { scale: 0.95 }}
            onClick={() => setOpen(v => !v)}
            className="sm:hidden p-2.5 rounded-xl border border-slate-200/80 dark:border-white/10 text-slate-600 dark:text-slate-300 bg-white/70 dark:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            aria-label="Toggle menu"
            aria-expanded={open}
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </motion.button>
        </div>
      </div>
      {open && (
        <div className="sm:hidden border-t border-slate-200/70 dark:border-white/10 bg-white/95 dark:bg-[#0a0d1a]/95 backdrop-blur-xl px-4 py-3 space-y-1">
          <NavLink to="/upload" onClick={() => setOpen(false)} className={linkClass}><span className="inline-flex items-center gap-2"><PlusCircle className="w-4 h-4" /> New interview</span></NavLink>
          <NavLink to="/jd-interview" onClick={() => setOpen(false)} className={linkClass}><span className="inline-flex items-center gap-2"><Briefcase className="w-4 h-4" /> Job Description Interview</span></NavLink>
          <NavLink to="/ats" onClick={() => setOpen(false)} className={linkClass}><span className="inline-flex items-center gap-2"><FileText className="w-4 h-4" /> ATS Resume Checker</span></NavLink>
          <NavLink to="/practice" onClick={() => setOpen(false)} className={linkClass}><span className="inline-flex items-center gap-2"><RotateCcw className="w-4 h-4" /> Practice mistakes</span></NavLink>
          <NavLink to="/hr-round" onClick={() => setOpen(false)} className={linkClass}><span className="inline-flex items-center gap-2"><MessageSquare className="w-4 h-4" /> HR Round</span></NavLink>
          <NavLink to="/history" onClick={() => setOpen(false)} className={linkClass}><span className="inline-flex items-center gap-2"><History className="w-4 h-4" /> History</span></NavLink>
          <NavLink to="/profile" onClick={() => setOpen(false)} className={linkClass}><span className="inline-flex items-center gap-2"><User className="w-4 h-4" /> Profile</span></NavLink>
          <div className="pt-2 border-t border-slate-200/70 dark:border-white/10"><UserMenu /></div>
        </div>
      )}
    </header>
  )
}
