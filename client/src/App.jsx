import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import Landing    from './pages/Landing'
import Upload     from './pages/Upload'
import Test       from './pages/Test'
import Results    from './pages/Results'
import Login      from './pages/Login'
import Profile    from './pages/Profile'
import History    from './pages/History'
import ATSChecker from './pages/ATSChecker'
import Practice from './pages/Practice'
import JobInterview from './pages/JobInterview'
import ProjectDeepDive from './pages/ProjectDeepDive'
import HRRound from './pages/HRRound'
import ErrorBoundary from './components/ErrorBoundary'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider } from './context/AuthContext'
import BackgroundOrbs from './components/visuals/BackgroundOrbs'
import { ToastProvider } from './components/ui/Toast'

function AnimatedRoutes() {
  const location = useLocation()
  const reduceMotion = useReducedMotion()
  const showBackground = !location.pathname.startsWith('/test/')

  // Fade the new page in. We deliberately avoid exit animations because they
  // keep the previous route mounted, which makes redirecting routes (like
  // ProtectedRoute) fire their navigation repeatedly.
  return (
    <>
      {showBackground && <BackgroundOrbs />}
      <motion.div
        key={location.pathname}
        initial={reduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.2 }}
      >
        <Routes location={location}>
        <Route path="/"                    element={<Landing />} />
        <Route path="/login"               element={<Login />} />
        <Route path="/upload"              element={<ProtectedRoute><Upload /></ProtectedRoute>} />
        <Route path="/ats"                 element={<ProtectedRoute><ATSChecker /></ProtectedRoute>} />
        <Route path="/test/:sessionId"     element={<ProtectedRoute><Test /></ProtectedRoute>} />
        <Route path="/results/:sessionId"  element={<ProtectedRoute><Results /></ProtectedRoute>} />
        <Route path="/profile"             element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/history"             element={<ProtectedRoute><History /></ProtectedRoute>} />
        <Route path="/practice"            element={<ProtectedRoute><Practice /></ProtectedRoute>} />
        <Route path="/jd-interview"        element={<ProtectedRoute><JobInterview /></ProtectedRoute>} />
        <Route path="/project-deepdive"    element={<ProtectedRoute><ProjectDeepDive /></ProtectedRoute>} />
        <Route path="/hr-round"            element={<ProtectedRoute><HRRound /></ProtectedRoute>} />
        <Route path="*"                    element={<Navigate to="/" replace />} />
      </Routes>
      </motion.div>
    </>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ToastProvider>
          <Router>
            <AnimatedRoutes />
          </Router>
        </ToastProvider>
      </AuthProvider>
    </ErrorBoundary>
  )
}
