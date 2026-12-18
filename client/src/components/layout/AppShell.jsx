import { lazy, Suspense, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import GridSpotlight from './GridSpotlight'
import ScrollProgress from './ScrollProgress'
import CursorGlow from './CursorGlow'
import OfflineBanner from './OfflineBanner'
import BottomTabBar from './BottomTabBar'
import CommandPalette from '../ui/CommandPalette'
import { DashboardProvider } from '../../context/DashboardContext'
import { useAuth } from '../../context/AuthContext'
import { useDeviceCapabilities } from '../../hooks/useDeviceCapabilities'
import { hubFeatures } from '../../lib/features'

const FeatureGuideDrawer = lazy(() => import('../guest/FeatureGuideDrawer'))

/**
 * Global, non-visual page shell. It owns the ambient layers, the dashboard data
 * provider, the mobile tab bar and the single command palette instance; pages
 * render their own AppHeader/Footer so legacy pages keep working unchanged.
 */
export default function AppShell({ children }) {
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)
  const [guideFeatureId, setGuideFeatureId] = useState(null)
  const location = useLocation()
  const navigate = useNavigate()
  const { user, loading } = useAuth()
  const guestGuide = !loading && !user && location.pathname === '/dashboard'

  // Detects touch/hover/reduced-motion/WebGL/deviceMemory/Save-Data and keeps
  // <html data-low-power> in sync for the global CSS downgrade rules.
  useDeviceCapabilities()

  useEffect(() => {
    const open = () => setPaletteOpen(true)
    window.addEventListener('mockai:palette', open)
    return () => window.removeEventListener('mockai:palette', open)
  }, [])

  useEffect(() => {
    const openGuide = () => {
      if (!user) return
      setGuideFeatureId(null)
      setGuideOpen(true)
    }
    window.addEventListener('mockai:feature-guide', openGuide)
    return () => window.removeEventListener('mockai:feature-guide', openGuide)
  }, [user])

  // Signed-in visitors following a public/#feature-<id> deep link still get
  // the shared guide drawer on top of their Dashboard.
  useEffect(() => {
    if (!user) return
    const match = location.hash.match(/^#feature-([a-z0-9-]+)$/)
    if (!match || !hubFeatures().some(feature => feature.id === match[1])) return
    setGuideFeatureId(match[1])
    setGuideOpen(true)
  }, [user, location.hash])

  useEffect(() => {
    if (!user && guideOpen) setGuideOpen(false)
  }, [user, guideOpen])

  const closeGuide = () => {
    setGuideOpen(false)
    setGuideFeatureId(null)
    if (location.hash.startsWith('#feature-')) {
      navigate({ pathname: location.pathname, search: location.search }, { replace: true })
    }
  }

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' })
  }, [location.pathname])

  return (
    <DashboardProvider>
      <div className="relative min-h-dvh overflow-x-clip">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:border focus:border-violet-400/40 focus:bg-[#0b1220] focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-ink focus:shadow-xl focus:outline-none"
        >
          Skip to content
        </a>
        <GridSpotlight intensity={location.pathname.startsWith('/test/') ? 0.35 : 1} />
        <ScrollProgress />
        <CursorGlow />
        <OfflineBanner guestMode={guestGuide} />
        <div id="main-content" tabIndex={-1} className="relative z-10 min-w-0 outline-none">{children}</div>
        <BottomTabBar />
        <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
        {user && guideOpen && (
          <Suspense fallback={null}>
            <FeatureGuideDrawer open={guideOpen} initialFeatureId={guideFeatureId} onClose={closeGuide} />
          </Suspense>
        )}
      </div>
    </DashboardProvider>
  )
}
