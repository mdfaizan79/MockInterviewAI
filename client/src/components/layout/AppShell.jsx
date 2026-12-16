import { lazy, Suspense, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import GridSpotlight from './GridSpotlight'
import ScrollProgress from './ScrollProgress'
import CursorGlow from './CursorGlow'
import OfflineBanner from './OfflineBanner'
import BottomTabBar from './BottomTabBar'
import CommandPalette from '../ui/CommandPalette'
import { DashboardProvider } from '../../context/DashboardContext'
import { useAuth } from '../../context/AuthContext'

const FeatureGuideDrawer = lazy(() => import('../guest/FeatureGuideDrawer'))

/**
 * Global, non-visual page shell. It owns the ambient layers, the dashboard data
 * provider, the mobile tab bar and the single command palette instance; pages
 * render their own AppHeader/Footer so legacy pages keep working unchanged.
 */
export default function AppShell({ children }) {
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)
  const location = useLocation()
  const { user } = useAuth()

  useEffect(() => {
    const open = () => setPaletteOpen(true)
    window.addEventListener('mockai:palette', open)
    return () => window.removeEventListener('mockai:palette', open)
  }, [])

  useEffect(() => {
    const openGuide = () => { if (user) setGuideOpen(true) }
    window.addEventListener('mockai:feature-guide', openGuide)
    return () => window.removeEventListener('mockai:feature-guide', openGuide)
  }, [user])

  useEffect(() => {
    if (!user && guideOpen) setGuideOpen(false)
  }, [user, guideOpen])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' })
  }, [location.pathname])

  return (
    <DashboardProvider>
      <div className="relative min-h-screen">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:border focus:border-violet-400/40 focus:bg-[#0b1220] focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-ink focus:shadow-xl focus:outline-none"
        >
          Skip to content
        </a>
        <GridSpotlight intensity={location.pathname.startsWith('/test/') ? 0.35 : 1} />
        <ScrollProgress />
        <CursorGlow />
        <OfflineBanner />
        <div id="main-content" tabIndex={-1} className="relative z-10 outline-none">{children}</div>
        <BottomTabBar />
        <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
        {user && guideOpen && (
          <Suspense fallback={null}>
            <FeatureGuideDrawer open={guideOpen} onClose={() => setGuideOpen(false)} />
          </Suspense>
        )}
      </div>
    </DashboardProvider>
  )
}
