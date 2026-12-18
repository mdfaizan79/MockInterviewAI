import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Brain } from 'lucide-react'

const LoadingGate = () => (
  <div className="min-h-dvh bg-canvas flex flex-col items-center justify-center gap-5">
    <div className="w-16 h-16 rounded-2xl bg-violet-500/10 flex items-center justify-center animate-pulse motion-reduce:animate-none">
      <Brain className="w-8 h-8 text-violet-300" aria-hidden />
    </div>
    <div className="space-y-2 w-48 max-w-[70vw]">
      <div className="skeleton h-3 w-full" />
      <div className="skeleton h-3 w-2/3 mx-auto" />
    </div>
  </div>
)

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <LoadingGate />
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }
  return children
}
