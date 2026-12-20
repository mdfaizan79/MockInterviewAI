import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Command, Search } from 'lucide-react'
import Logo from './Logo'
import MegaMenu from './MegaMenu'
import AiCreditsPill from './AiCreditsPill'
import NotificationBell from './NotificationBell'
import ProfileMenu from './ProfileMenu'
import HelpMenu from './HelpMenu'
import ThemeToggle from '../ui/ThemeToggle'
import Kbd from '../ui/Kbd'
import { cx } from '../ui/cx'
import { useDashboardData } from '../../context/DashboardContext'
import { NAV_ITEMS, featuresForMenu } from '../../lib/features'
import { prefetchRoute } from '../../lib/routePrefetch'

const openPalette = () => window.dispatchEvent(new CustomEvent('mockai:palette'))

const linkClass = (active) => cx(
  'inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-xl px-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)] xl:px-3',
  active
    ? 'bg-white/[0.08] text-ink shadow-[inset_0_1px_0_rgba(255,255,255,.08)]'
    : 'text-ink-muted hover:bg-white/[0.05] hover:text-ink',
)

export default function Navbar({ minimal = false }) {
  const location = useLocation()
  const dashboard = useDashboardData()
  const [openMenu, setOpenMenu] = useState(null)
  const [scrolled, setScrolled] = useState(false)
  const pathname = location.pathname

  const interviews = useMemo(() => featuresForMenu('interviews'), [])
  const practice = useMemo(() => featuresForMenu('practice'), [])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setOpenMenu(null)
  }, [pathname])

  useEffect(() => {
    const onKey = (event) => { if (event.key === 'Escape') setOpenMenu(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const dueCount = (dashboard?.data?.practice?.dueToday || 0) + (dashboard?.data?.practice?.overdue || 0)
  const isMenuActive = (items) => items.some(feature => feature.route && pathname.startsWith(feature.route))

  const navItem = (item) => {
    if (item.menu) {
      const items = item.menu === 'interviews' ? interviews : practice
      return (
        <MegaMenu
          key={item.id}
          id={item.menu}
          label={item.label}
          items={items}
          open={openMenu === item.menu}
          onOpenChange={setOpenMenu}
          isActive={isMenuActive(items)}
          countFor={feature => (feature.id === 'practice-mistakes' && dueCount > 0 ? dueCount : null)}
          align={item.menu === 'practice' ? 'center' : 'center'}
        />
      )
    }
    return (
      <Link
        key={item.id}
        to={item.to}
        className={linkClass(pathname === item.to || (item.to !== '/dashboard' && pathname.startsWith(`${item.to}/`)))}
        onMouseEnter={() => prefetchRoute(item.to)}
        onFocus={() => prefetchRoute(item.to)}
        aria-current={pathname === item.to ? 'page' : undefined}
      >
        {item.label}
      </Link>
    )
  }

  return (
    <header className={cx('sticky top-0 z-40 w-full transition-all duration-300', scrolled ? 'pt-2' : 'pt-2 sm:pt-4')}>
      <div className="page-shell">
        <div
          className={cx(
            'flex min-h-[var(--nav-height)] min-w-0 items-center gap-1.5 rounded-2xl px-2 transition-all duration-300 xs:gap-2 sm:gap-3 sm:px-4',
            scrolled
              ? 'glass-strong shadow-[0_18px_50px_-30px_rgba(0,0,0,.9)]'
              : 'border border-white/[0.06] bg-[color:var(--glass-bg)] backdrop-blur-md',
          )}
        >
          <Link
            to={dashboard?.signedIn ? '/dashboard' : '/'}
            className="inline-flex min-h-11 shrink-0 items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
          >
            <Logo size="sm" />
          </Link>

          {!minimal && (
            <nav className="ml-2 hidden shrink-0 items-center gap-0.5 lg:flex" aria-label="Main navigation">
              {NAV_ITEMS.map(navItem)}
            </nav>
          )}

          <div className="ml-auto flex min-w-0 shrink-0 items-center gap-1 xs:gap-1.5 sm:gap-2 lg:gap-1.5 xl:gap-2">
            <button
              type="button"
              onClick={openPalette}
              className="hidden min-h-11 items-center gap-2 whitespace-nowrap rounded-xl border border-[var(--glass-border)] bg-white/[0.04] px-3 py-2 text-xs font-medium text-ink-muted transition hover:border-violet-400/35 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)] 2xl:inline-flex"
              aria-label="Open command palette"
            >
              <Search className="h-3.5 w-3.5" aria-hidden />
              <span>Search</span>
              <span className="inline-flex items-center gap-0.5"><Kbd>⌘</Kbd><Kbd>K</Kbd></span>
            </button>
            <button
              type="button"
              onClick={openPalette}
              className="inline-flex h-11 w-11 min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--glass-border)] bg-white/[0.04] text-ink-muted transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)] 2xl:hidden"
              aria-label="Search"
            >
              <Command className="h-4 w-4" aria-hidden />
            </button>

            <HelpMenu className="hidden md:block lg:hidden xl:block" />
            <AiCreditsPill className="hidden sm:inline-flex" />
            <NotificationBell className="hidden md:block" />
            <ThemeToggle size="sm" className="hidden md:inline-flex" />
            <ProfileMenu compact />
          </div>
        </div>
      </div>
    </header>
  )
}
