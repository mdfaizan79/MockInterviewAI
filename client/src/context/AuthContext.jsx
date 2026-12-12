import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { authAPI, profileAPI } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    try {
      const response = await authAPI.me()
      setUser(response.data?.user || null)
      return response.data?.user || null
    } catch {
      setUser(null)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const response = await authAPI.me()
        if (active) setUser(response.data?.user || null)
      } catch {
        if (active) setUser(null)
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => { active = false }
  }, [])

  const requestOtp = useCallback(async (identifier, name) => {
    const response = await authAPI.requestOtp({ identifier, name })
    return response.data
  }, [])

  const verifyOtp = useCallback(async (identifier, otp, name) => {
    const response = await authAPI.verifyOtp({ identifier, otp, name })
    setUser(response.data?.user || null)
    return response.data
  }, [])

  const logout = useCallback(async () => {
    try {
      await authAPI.logout()
    } finally {
      setUser(null)
    }
  }, [])

  const updateProfile = useCallback(async (updates) => {
    const response = await profileAPI.update(updates)
    setUser(response.data?.user || null)
    return response.data?.user || null
  }, [])

  const value = useMemo(() => ({
    user,
    loading,
    requestOtp,
    verifyOtp,
    logout,
    updateProfile,
    refresh,
    isAuthenticated: Boolean(user),
  }), [user, loading, requestOtp, verifyOtp, logout, updateProfile, refresh])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within an AuthProvider')
  return context
}
