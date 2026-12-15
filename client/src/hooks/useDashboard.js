import { useCallback, useEffect, useRef, useState } from 'react'
import { dashboardAPI, messageFrom } from '../services/api'

/**
 * Short-lived, per-user dashboard cache. The provider keeps one instance alive
 * across navigation; the dashboard page and navbar read the same data without
 * firing duplicate requests.
 */
const CACHE_TTL_MS = 30_000

const readCache = (userId) => {
  if (!userId) return null
  try {
    const raw = sessionStorage.getItem(`mockai_dashboard_${userId}`)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

const writeCache = (userId, data) => {
  if (!userId || !data) return
  try {
    sessionStorage.setItem(`mockai_dashboard_${userId}`, JSON.stringify({ data, savedAt: Date.now() }))
  } catch { /* storage may be blocked */ }
}

const clearCache = (userId) => {
  if (!userId) return
  try { sessionStorage.removeItem(`mockai_dashboard_${userId}`) } catch { /* noop */ }
}

export function useDashboard({ userId = null, enabled = true } = {}) {
  const [data, setData] = useState(() => (enabled ? readCache(userId)?.data || null : null))
  const [loading, setLoading] = useState(Boolean(enabled && userId))
  const [error, setError] = useState('')
  const [offline, setOffline] = useState(false)
  const [updatedAt, setUpdatedAt] = useState(() => (enabled ? readCache(userId)?.savedAt || null : null))
  const mountedRef = useRef(true)
  const inflightRef = useRef(false)
  const updatedRef = useRef(updatedAt)

  updatedRef.current = updatedAt

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  // Reset when the signed-in account changes so one user never sees another's cache.
  useEffect(() => {
    const cached = enabled ? readCache(userId) : null
    setData(cached?.data || null)
    setUpdatedAt(cached?.savedAt || null)
    setError('')
    setOffline(false)
    setLoading(Boolean(enabled && userId && !cached?.data))
  }, [userId, enabled])

  const load = useCallback(async ({ force = false, silent = false } = {}) => {
    if (!enabled || !userId || inflightRef.current) return null
    if (!force && updatedRef.current && Date.now() - updatedRef.current < CACHE_TTL_MS) return null

    inflightRef.current = true
    if (!silent) setLoading(current => (data ? current : true))
    try {
      const response = await dashboardAPI.get()
      const payload = response.data?.data || null
      if (!mountedRef.current) return payload
      setData(payload)
      setError('')
      setOffline(false)
      setUpdatedAt(Date.now())
      writeCache(userId, payload)
      return payload
    } catch (requestError) {
      if (!mountedRef.current) return null
      const message = messageFrom(requestError, 'Could not load your dashboard.')
      setError(message)
      if (!navigator.onLine || requestError?.code === 'ERR_NETWORK') setOffline(true)
      return null
    } finally {
      inflightRef.current = false
      if (mountedRef.current) setLoading(false)
    }
  }, [enabled, userId, data])

  // First load: use the cache when fresh, otherwise fetch.
  useEffect(() => {
    if (!enabled || !userId) return
    load({ force: false, silent: Boolean(data) })
    // Only react to identity changes here; `load` depends on `data` for the
    // loading flag and would refetch on every response.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, enabled])

  // Refetch when the tab regains focus and the cached copy is stale.
  useEffect(() => {
    if (!enabled || !userId) return undefined
    const onFocus = () => {
      if (document.visibilityState === 'visible') load({ silent: true })
    }
    const onOnline = () => load({ force: true, silent: true })
    window.addEventListener('focus', onFocus)
    window.addEventListener('online', onOnline)
    document.addEventListener('visibilitychange', onFocus)
    return () => {
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('online', onOnline)
      document.removeEventListener('visibilitychange', onFocus)
    }
  }, [enabled, userId, load])

  const refresh = useCallback(async () => {
    clearCache(userId)
    return load({ force: true })
  }, [load, userId])

  return {
    data,
    loading,
    error,
    offline,
    updatedAt,
    refresh,
    retry: refresh,
  }
}

export default useDashboard
