import { useMemo } from 'react'
import { useAuth } from '../context/AuthContext'

/**
 * The single session decision used by the `/dashboard` route.
 * `loading` stays true until the initial `/api/auth/me` probe resolves so the
 * guest guide and the authenticated dashboard never flash over each other.
 */
export default function useSession() {
  const { user, loading } = useAuth()
  return useMemo(() => {
    const isAuthenticated = Boolean(user)
    return {
      user,
      loading,
      isAuthenticated,
      isGuest: !loading && !isAuthenticated,
    }
  }, [user, loading])
}
