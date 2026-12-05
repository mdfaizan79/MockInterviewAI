import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import Landing  from './pages/Landing'
import Upload   from './pages/Upload'
import Test     from './pages/Test'
import Results  from './pages/Results'
import ErrorBoundary from './components/ErrorBoundary'

export default function App() {
  return (
    <ErrorBoundary>
      <Router>
        <Routes>
          <Route path="/"                    element={<Landing />} />
          <Route path="/upload"              element={<Upload />} />
          <Route path="/test/:sessionId"     element={<Test />} />
          <Route path="/results/:sessionId"  element={<Results />} />
          <Route path="*"                    element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </ErrorBoundary>
  )
}
