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
      <header className="sticky top-0 z-40 w-full pt-2 sm:pt-3">
        <div className="page-shell">
          <div className="flex min-h-[var(--nav-height)] items-center rounded-2xl border border-white/[0.06] bg-[color:var(--glass-bg)] px-4 backdrop-blur-md">
            <Logo size="sm" />
          </div>
        </div>
      </header>
    )
  }

  if (user) return <Navbar minimal={minimal} />

  return (
    <header className="sticky top-0 z-40 w-full pt-2 sm:pt-4">
      <div className="page-shell">
        <div className="flex min-h-[var(--nav-height)] min-w-0 items-center gap-2 rounded-2xl border border-white/[0.06] bg-[color:var(--glass-bg)] px-2.5 backdrop-blur-md sm:gap-3 sm:px-4">
          <Link to="/" className="inline-flex min-h-11 shrink-0 items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]" aria-label="MockAI home">
            <Logo size="sm" />
          </Link>

          {!minimal && (
            <nav className="ml-4 hidden items-center gap-1 lg:flex" aria-label="Landing">
              <a href="/#how" className="inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold text-ink-muted transition hover:bg-white/[0.05] hover:text-ink">How it works</a>
              <a href="/#features" className="inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold text-ink-muted transition hover:bg-white/[0.05] hover:text-ink">Features</a>
              <a href="/#faq" className="inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold text-ink-muted transition hover:bg-white/[0.05] hover:text-ink">FAQ</a>
            </nav>
          )}

          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
            <ThemeToggle size="sm" />
            <Link
              to="/login"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-violet-400/30 bg-violet-400/10 px-3 text-xs font-bold text-violet-100 transition hover:border-violet-400/50 hover:bg-violet-400/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)] xs:px-3.5 sm:gap-2 sm:px-4 sm:text-sm"
            >
              Log in <ArrowRight className="hidden h-3.5 w-3.5 xs:block" aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    </header>
  )
}
