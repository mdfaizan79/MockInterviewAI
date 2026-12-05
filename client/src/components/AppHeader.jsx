import { Link, NavLink } from 'react-router-dom'
import { Brain, History, PlusCircle, User } from 'lucide-react'
import ThemeToggle from './ThemeToggle'
import UserMenu from './UserMenu'

const linkClass = ({ isActive }) =>
  `px-3 py-2 rounded-xl text-sm font-bold transition-colors ${
    isActive
      ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
  }`

export default function AppHeader({ title }) {
  return (
    <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-950/80 backdrop-blur-xl border-b border-slate-100 dark:border-slate-800">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2 flex-shrink-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-600 to-indigo-500 flex items-center justify-center">
            <Brain className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-slate-900 dark:text-white text-lg">MockAI</span>
          {title && <span className="hidden md:inline text-sm text-slate-400 dark:text-slate-500 font-medium">/ {title}</span>}
        </Link>

        <nav className="hidden sm:flex items-center gap-1">
          <NavLink to="/upload" className={linkClass}><span className="inline-flex items-center gap-1.5"><PlusCircle className="w-4 h-4" /> New</span></NavLink>
          <NavLink to="/history" className={linkClass}><span className="inline-flex items-center gap-1.5"><History className="w-4 h-4" /> History</span></NavLink>
          <NavLink to="/profile" className={linkClass}><span className="inline-flex items-center gap-1.5"><User className="w-4 h-4" /> Profile</span></NavLink>
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <UserMenu />
        </div>
      </div>
    </header>
  )
}
