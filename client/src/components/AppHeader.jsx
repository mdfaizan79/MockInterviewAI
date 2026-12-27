import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import Navbar from './layout/Navbar'
import Logo from './layout/Logo'
import ThemeToggle from './ui/ThemeToggle'
import { useAuth } from '../context/AuthContext'

const LANDING_LINKS = [
  { label: 'How it works', href: '/#how' },
  { label: 'Features', href: '/#features' },
  { label: 'Proof score', href: '/#proof' },
  { label: 'FAQ', href: '/#faq' },
]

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
      <header className="sticky top-0 z-40 w-full pt-2 sm:pt-4">
        <div className="page-shell">
          <div className="flex min-h-[var(--nav-height)] items-center justify-between rounded-2xl border border-[var(--glass-border)] bg-[color:var(--glass-bg)] px-3 shadow-[var(--glass-inner),var(--shadow-sm)] backdrop-blur-xl sm:px-4">
            <Logo size="sm" />
            <span className="skeleton h-9 w-24 rounded-xl" aria-hidden />
          </div>
        </div>
      </header>
    )
  }

  if (user) return <Navbar minimal={minimal} />

  return (
    <header className="sticky top-0 z-40 w-full pt-2 sm:pt-4">
      <div className="page-shell">
        <div className="relative flex min-h-[var(--nav-height)] min-w-0 items-center gap-2 overflow-hidden rounded-2xl border border-[var(--glass-border)] bg-[color:var(--glass-bg)] px-2.5 shadow-[var(--glass-inner),var(--shadow-md)] backdrop-blur-xl sm:gap-3 sm:px-4">
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-8 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(124,92,255,.55),rgba(34,211,238,.4),transparent)]"
          />
          <Link
            to="/"
            className="inline-flex min-h-11 shrink-0 items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
          >
            <Logo size="sm" />
          </Link>

          {!minimal && (
            <nav
              className="mx-auto hidden items-center gap-0.5 rounded-xl border border-[var(--glass-border)] bg-[color:var(--glass-bg)] p-1 lg:flex"
              aria-label="Landing"
            >
              {LANDING_LINKS.map(link => (
                <a
                  key={link.href}
                  href={link.href}
                  className="inline-flex min-h-9 items-center rounded-lg px-3 text-[13px] font-semibold text-ink-muted transition hover:bg-white/[0.05] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
                >
                  {link.label}
                </a>
              ))}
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
