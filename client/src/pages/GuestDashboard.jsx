import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import GuestHeader from '../components/guest/GuestHeader'
import GuestHero from '../components/guest/GuestHero'
import FeatureFinder from '../components/guest/FeatureFinder'
import FeatureGuideGrid from '../components/guest/FeatureGuideGrid'
import HowItWorksStepper from '../components/guest/HowItWorksStepper'
import CompareTable from '../components/guest/CompareTable'
import SampleReport from '../components/guest/SampleReport'
import SampleDashboardPreview from '../components/guest/SampleDashboardPreview'
import TrustNotes from '../components/guest/TrustNotes'
import FaqAccordion from '../components/guest/FaqAccordion'
import FinalCta from '../components/guest/FinalCta'
import LoginModal from '../components/auth/LoginModal'
import FeatureDrawer from '../components/dashboard/FeatureDrawer'
import { useReducedMotion } from '../hooks/useReducedMotion'
import {
  DEFAULT_RETURN_TO, featureAnchor, featureReturnTo, hubFeatures, sanitizeReturnTo,
} from '../lib/features'
import { applyGuideSeo } from '../lib/seo'

const CLOSED_LOGIN = { open: false, returnTo: DEFAULT_RETURN_TO, featureName: '' }

/**
 * Public read-only Feature Guide rendered on /dashboard for logged-out
 * visitors. It never calls dashboard or AI endpoints; every preview is static.
 */

export default function GuestDashboard() {
  const location = useLocation()
  const navigate = useNavigate()
  const reduce = useReducedMotion()
  const features = useMemo(() => hubFeatures(), [])
  const [login, setLogin] = useState(CLOSED_LOGIN)
  const [drawerId, setDrawerId] = useState(null)
  const [highlightedId, setHighlightedId] = useState(null)

  const drawerFeature = useMemo(
    () => features.find(feature => feature.id === drawerId) || null,
    [features, drawerId],
  )
  const drawerIndex = drawerFeature ? features.findIndex(feature => feature.id === drawerFeature.id) : -1

  // Guide SEO, Open Graph and FAQ JSON-LD are applied only while the guest view
  // is mounted and restored before the signed-in dashboard takes over.
  
  useEffect(() => applyGuideSeo(), [])

  const clearFeatureHash = useCallback(() => {
    if (location.hash.startsWith('#feature-')) {
      navigate({ pathname: location.pathname, search: location.search }, { replace: true })
    }
  }, [location.hash, location.pathname, location.search, navigate])

  const openFeature = useCallback((feature) => {
    if (!feature?.id) return
    setDrawerId(feature.id)
    const hash = `#${featureAnchor(feature)}`
    if (location.hash !== hash) {
      navigate({ pathname: location.pathname, search: location.search, hash }, { replace: true })
    }
  }, [location.hash, location.pathname, location.search, navigate])

  const closeDrawer = useCallback(() => {
    setDrawerId(null)
    clearFeatureHash()
  }, [clearFeatureHash])

  const openLogin = useCallback(() => {
    setLogin({ open: true, returnTo: DEFAULT_RETURN_TO, featureName: '' })
  }, [])

  const loginForFeature = useCallback((feature) => {
    if (!feature) return
    setDrawerId(null)
    clearFeatureHash()
    setLogin({
      open: true,
      returnTo: sanitizeReturnTo(featureReturnTo(feature)),
      featureName: feature.name,
    })
  }, [clearFeatureHash])

  const closeLogin = useCallback(() => {
    setLogin(current => ({ ...current, open: false }))
  }, [])

  const handleLoggedIn = useCallback((destination) => {
    const safe = sanitizeReturnTo(destination, DEFAULT_RETURN_TO)
    navigate(safe, { replace: true })
  }, [navigate])

  // Open the guide drawer for /dashboard#feature-<id> and for hash changes.
  useEffect(() => {
    const raw = location.hash.replace(/^#/, '')
    if (!raw.startsWith('feature-')) return
    const id = raw.slice('feature-'.length)
    if (!features.some(feature => feature.id === id)) return
    setDrawerId(current => (current === id ? current : id))
  }, [location.hash, features])

  // Deep links such as /dashboard#how-it-works or palette jumps scroll to non-drawer sections.
  useEffect(() => {
    if (!location.hash || location.hash.startsWith('#feature-')) return undefined
    const id = location.hash.slice(1)
    const timer = window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({
        behavior: reduce ? 'auto' : 'smooth',
        block: 'start',
      })
    }, 140)
    return () => window.clearTimeout(timer)
  }, [location.hash, reduce])

  // Scroll the recommended card into view after the finder highlights it.
  useEffect(() => {
    if (!highlightedId) return undefined
    const timer = window.setTimeout(() => {
      document.getElementById(`feature-${highlightedId}`)?.scrollIntoView({
        behavior: reduce ? 'auto' : 'smooth',
        block: 'center',
      })
    }, 90)
    return () => window.clearTimeout(timer)
  }, [highlightedId, reduce])

  const handleHighlight = useCallback((feature) => {
    if (feature?.id) setHighlightedId(feature.id)
  }, [])

  return (
    <div className="min-h-dvh">
      <GuestHeader onLogin={openLogin} onFeature={openFeature} />

      <main>
        <GuestHero onLogin={openLogin} />

        <div className="space-y-8 sm:space-y-12">
          <FeatureFinder onHighlight={handleHighlight} />

          <FeatureGuideGrid
            key={highlightedId || 'feature-guide'}
            highlightedId={highlightedId}
            onDetails={openFeature}
            onLogin={loginForFeature}
          />

          <HowItWorksStepper />

          <CompareTable />

          <SampleReport />

          <SampleDashboardPreview onLogin={openLogin} />

          <TrustNotes />

          <FaqAccordion />

          <FinalCta onLogin={openLogin} />
        </div>
      </main>

      <FeatureDrawer
        feature={drawerFeature}
        mode="guest"
        open={Boolean(drawerFeature)}
        onClose={closeDrawer}
        onLogin={loginForFeature}
        onPrevious={() => { if (drawerIndex > 0) openFeature(features[drawerIndex - 1]) }}
        onNext={() => { if (drawerIndex >= 0 && drawerIndex < features.length - 1) openFeature(features[drawerIndex + 1]) }}
        hasPrevious={drawerIndex > 0}
        hasNext={drawerIndex >= 0 && drawerIndex < features.length - 1}
      />

      <LoginModal
        open={login.open}
        onClose={closeLogin}
        returnTo={login.returnTo}
        featureName={login.featureName}
        onLoggedIn={handleLoggedIn}
      />
    </div>
  )
}
