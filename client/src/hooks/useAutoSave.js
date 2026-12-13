import { useEffect, useRef } from 'react'

/**
 * Debounced localStorage autosave. Writes only when the snapshot changes,
 * and never on unmount without a final flush.
 */
export function useAutoSave(key, value, { delay = 400, enabled = true } = {}) {
  const first = useRef(true)
  const latest = useRef(value)
  latest.current = value

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return undefined
    if (first.current) { first.current = false; return undefined }
    const id = window.setTimeout(() => {
      try {
        window.localStorage.setItem(key, JSON.stringify(latest.current))
      } catch { /* quota or private mode */ }
    }, delay)
    return () => window.clearTimeout(id)
  }, [key, value, delay, enabled])

  useEffect(() => () => {
    if (!enabled || typeof window === 'undefined') return
    try { window.localStorage.setItem(key, JSON.stringify(latest.current)) } catch { /* noop */ }
  }, [key, enabled])
}

export const readAutoSave = (key) => {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export const clearAutoSave = (key) => {
  try { window.localStorage.removeItem(key) } catch { /* noop */ }
}

export default useAutoSave
