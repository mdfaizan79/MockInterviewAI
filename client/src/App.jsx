import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import Landing  from './pages/Landing'
import Upload   from './pages/Upload'
import Test     from './pages/Test'
import Results  from './pages/Results'
import Login    from './pages/Login'
import Profile  from './pages/Profile'
import History  from './pages/History'
import ErrorBoundary from './components/ErrorBoundary'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider } from './context/AuthContext'

function AnimatedRoutes() {
  const location = useLocation()
  const reduceMotion = useReducedMotion()

  // Fade the new page in. We deliberately avoid exit animations because they
  // keep the previous route mounted, which makes redirecting routes (like
  // ProtectedRoute) fire their navigation repeatedly.
  return (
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
        <Route path="/test/:sessionId"     element={<ProtectedRoute><Test /></ProtectedRoute>} />
        <Route path="/results/:sessionId"  element={<ProtectedRoute><Results /></ProtectedRoute>} />
        <Route path="/profile"             element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/history"             element={<ProtectedRoute><History /></ProtectedRoute>} />
        <Route path="*"                    element={<Navigate to="/" replace />} />
      </Routes>
    </motion.div>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <Router>
          <AnimatedRoutes />
        </Router>
      </AuthProvider>
    </ErrorBoundary>
  )
}
