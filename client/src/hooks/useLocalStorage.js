import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * localStorage-backed state with a stable Setter API.
 * Storage failures (private mode, quota) degrade to in-memory state.
 */
export function useLocalStorage(key, initialValue, { serialize = JSON.stringify, deserialize = JSON.parse } = {}) {
  const initialRef = useRef(initialValue)
  const [value, setValue] = useState(() => {
    if (typeof window === 'undefined') return initialValue
    try {
      const raw = window.localStorage.getItem(key)
      return raw === null ? initialValue : deserialize(raw)
    } catch {
      return initialValue
    }
  })

  const setStored = useCallback((next) => {
    setValue(prev => {
      const resolved = typeof next === 'function' ? next(prev) : next
      try {
        if (resolved === undefined || resolved === null) window.localStorage.removeItem(key)
        else window.localStorage.setItem(key, serialize(resolved))
      } catch { /* storage may be blocked */ }
      return resolved
    })
  }, [key, serialize])

  const remove = useCallback(() => {
    try { window.localStorage.removeItem(key) } catch { /* noop */ }
    setValue(initialRef.current)
  }, [key])

  useEffect(() => {
    const onStorage = (event) => {
      if (event.key !== key) return
      try {
        setValue(event.newValue === null ? initialRef.current : deserialize(event.newValue))
      } catch { /* ignore malformed external writes */ }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [key, deserialize])

  return [value, setStored, remove]
}

export default useLocalStorage
