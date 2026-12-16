import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import ErrorBoundary from './components/ErrorBoundary'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ToastProvider } from './components/ui/Toast'
import { RouteSkeleton } from './components/ui/Skeleton'
import AppShell from './components/layout/AppShell'
import useSession from './hooks/useSession'
import { getFeature, hubFeatures } from './lib/features'

const Landing = lazy(() => import('./pages/Landing'))
const Upload = lazy(() => import('./pages/Upload'))
const Test = lazy(() => import('./pages/Test'))
const Results = lazy(() => import('./pages/Results'))
const Login = lazy(() => import('./pages/Login'))
const Profile = lazy(() => import('./pages/Profile'))
const History = lazy(() => import('./pages/History'))
const ATSChecker = lazy(() => import('./pages/ATSChecker'))
const Practice = lazy(() => import('./pages/Practice'))
const JobInterview = lazy(() => import('./pages/JobInterview'))
const ProjectDeepDive = lazy(() => import('./pages/ProjectDeepDive'))
const HRRound = lazy(() => import('./pages/HRRound'))
const VoiceInterview = lazy(() => import('./pages/VoiceInterview'))
const FollowUpInterview = lazy(() => import('./pages/FollowUpInterview'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const GuestDashboard = lazy(() => import('./pages/GuestDashboard'))
const NotFound = lazy(() => import('./pages/NotFound'))
const DesignSystem = lazy(() => import('./pages/DesignSystem'))
const Maintenance = lazy(() => import('./pages/Maintenance'))

/** Warm the most common authenticated routes once the browser is idle. */
const prefetchRoutes = {
  dashboard: () => import('./pages/Dashboard'),
  upload: () => import('./pages/Upload'),
  history: () => import('./pages/History'),
  followup: () => import('./pages/FollowUpInterview'),
}

function useRoutePrefetch(enabled) {
  useEffect(() => {
    if (!enabled) return undefined
    let cancelled = false
    const run = () => {
      if (cancelled) return
      prefetchRoutes.dashboard().catch(() => {})
      prefetchRoutes.upload().catch(() => {})
      prefetchRoutes.history().catch(() => {})
      prefetchRoutes.followup().catch(() => {})
    }
    if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(run, { timeout: 3000 })
      return () => {
        cancelled = true
        if (typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(id)
      }
    }
    if (typeof window === 'undefined') return undefined
    const id = window.setTimeout(run, 1800)
    return () => {
      cancelled = true
      window.clearTimeout(id)
    }
  }, [enabled])
}

function HomeRoute() {
  const location = useLocation()
  const match = location.hash.match(/^#feature-([a-z0-9-]+)$/)
  const feature = match ? getFeature(match[1]) : null
  if (feature && hubFeatures().some(item => item.id === feature.id)) {
    return <Navigate to={`/dashboard${location.search}${location.hash}`} replace />
  }
  return <Landing />
}

function DashboardRoute() {
  const { loading, isAuthenticated } = useSession()
  if (loading) return <RouteSkeleton />
  return isAuthenticated ? <Dashboard /> : <GuestDashboard />
}

function AnimatedRoutes() {
  const location = useLocation()
  const reduceMotion = useReducedMotion()
  const { user, loading } = useAuth()
  const isTest = location.pathname.startsWith('/test/')
  useRoutePrefetch(!loading && Boolean(user))

  return (
    <motion.div
      key={location.pathname}
      initial={reduceMotion || isTest ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.38, ease: [0.16, 1, 0.3, 1] }}
    >
      <Routes location={location}>
        <Route path="/" element={<HomeRoute />} />
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<DashboardRoute />} />
        <Route path="/upload" element={<ProtectedRoute><Upload /></ProtectedRoute>} />
        <Route path="/ats" element={<ProtectedRoute><ATSChecker /></ProtectedRoute>} />
        <Route path="/test/:sessionId" element={<ProtectedRoute><Test /></ProtectedRoute>} />
        <Route path="/results/:sessionId" element={<ProtectedRoute><Results /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/history" element={<ProtectedRoute><History /></ProtectedRoute>} />
        <Route path="/practice" element={<ProtectedRoute><Practice /></ProtectedRoute>} />
        <Route path="/jd-interview" element={<ProtectedRoute><JobInterview /></ProtectedRoute>} />
        <Route path="/project-deepdive" element={<ProtectedRoute><ProjectDeepDive /></ProtectedRoute>} />
        <Route path="/hr-round" element={<ProtectedRoute><HRRound /></ProtectedRoute>} />
        <Route path="/voice-interview" element={<ProtectedRoute><VoiceInterview /></ProtectedRoute>} />
        <Route path="/voice-interview/:id" element={<ProtectedRoute><VoiceInterview /></ProtectedRoute>} />
        <Route path="/followup" element={<ProtectedRoute><FollowUpInterview /></ProtectedRoute>} />
        <Route path="/followup/:id" element={<ProtectedRoute><FollowUpInterview /></ProtectedRoute>} />
        <Route path="/maintenance" element={<Maintenance />} />
        {import.meta.env.DEV && <Route path="/design" element={<DesignSystem />} />}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </motion.div>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ToastProvider>
          <Router>
            <AppShell>
              <Suspense fallback={<RouteSkeleton />}>
                <AnimatedRoutes />
              </Suspense>
            </AppShell>
          </Router>
        </ToastProvider>
      </AuthProvider>
    </ErrorBoundary>
  )
}
