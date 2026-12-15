import { createContext, useContext, useMemo } from 'react'
import { useAuth } from './AuthContext'
import { useDashboard } from '../hooks/useDashboard'

const DashboardContext = createContext(null)

/**
 * One dashboard request shared by the navbar, mobile tab bar and dashboard.
 * Pages outside the provider can still call the hook directly.
 */
export function DashboardProvider({ children }) {
  const { user } = useAuth()
  const dashboard = useDashboard({ userId: user?.id || null, enabled: Boolean(user?.id) })
  const value = useMemo(() => ({ ...dashboard, signedIn: Boolean(user?.id) }), [dashboard, user?.id])
  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>
}

export const useDashboardData = () => {
  const context = useContext(DashboardContext)
  return context
}

export default DashboardContext
