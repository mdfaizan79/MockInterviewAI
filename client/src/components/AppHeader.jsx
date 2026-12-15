import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import Navbar from './layout/Navbar'
import Logo from './layout/Logo'
import ThemeToggle from './ui/ThemeToggle'
import { useAuth } from '../context/AuthContext'

/**
 * Header entry point used by every page.
 *
 * Signed-in pages get the compact floating Navbar. Signed-out visitors only
 * see the landing header and a Login link, never the feature menus.
 */
export default function AppHeader({ minimal = false }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <header className="sticky top-0 z-40 w-full pt-3">
        <div className="page-shell">
          <div className="flex h-[var(--nav-height)] items-center rounded-2xl border border-white/[0.06] bg-[color:var(--glass-bg)] px-4 backdrop-blur-md">
            <Logo size="sm" />
          </div>
        </div>
      </header>
    )
  }

  if (user) return <Navbar minimal={minimal} />

  return (
    <header className="sticky top-0 z-40 w-full pt-3 sm:pt-4">
      <div className="page-shell">
        <div className="flex h-[var(--nav-height)] items-center gap-3 rounded-2xl border border-white/[0.06] bg-[color:var(--glass-bg)] px-3 backdrop-blur-md sm:px-4">
          <Link to="/" className="shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]" aria-label="MockAI home">
            <Logo size="sm" />
          </Link>

          {!minimal && (
            <nav className="ml-4 hidden items-center gap-1 md:flex" aria-label="Landing">
              <a href="/#how" className="rounded-xl px-3 py-2 text-sm font-semibold text-ink-muted transition hover:bg-white/[0.05] hover:text-ink">How it works</a>
              <a href="/#features" className="rounded-xl px-3 py-2 text-sm font-semibold text-ink-muted transition hover:bg-white/[0.05] hover:text-ink">Features</a>
              <a href="/#faq" className="rounded-xl px-3 py-2 text-sm font-semibold text-ink-muted transition hover:bg-white/[0.05] hover:text-ink">FAQ</a>
            </nav>
          )}

          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle size="sm" />
            <Link
              to="/login"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-violet-400/30 bg-violet-400/10 px-3.5 text-xs font-bold text-violet-100 transition hover:border-violet-400/50 hover:bg-violet-400/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)] sm:px-4 sm:text-sm"
            >
              Log in <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    </header>
  )
}
