import { useEffect, useRef } from 'react'

// Markers whose overlay just closed via the UI and still need their synthetic
// history entry popped. Deferring the pop avoids racing an overlay that opens
// in the same commit (e.g. command palette → guide drawer), which would
// otherwise have its entry popped immediately and close before it is seen.
const closingMarkers = new Set()

/**
 * Lets the mobile/Android hardware back button close a modal, drawer or sheet
 * before leaving the page. While open a history entry is pushed; popping it
 * invokes onClose. Closing through the UI removes the pushed entry again.
 */
export function useBackClose(open, onClose) {
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    if (!open || typeof window === 'undefined') return undefined
    const marker = `mockai-overlay-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    let active = true
    try {
      const current = window.history.state?.__mockaiOverlay
      if (current && closingMarkers.has(current)) {
        // The previous overlay closed in the same commit; replace its entry
        // instead of stacking a second one that is about to be popped.
        closingMarkers.delete(current)
        window.history.replaceState({ ...(window.history.state || {}), __mockaiOverlay: marker }, '')
      } else {
        window.history.pushState({ ...(window.history.state || {}), __mockaiOverlay: marker }, '')
      }
    } catch { /* history may be unavailable */ }

    const onPop = () => {
      if (!active) return
      // A nested overlay above this one closed; our own entry is still current.
      if (window.history.state?.__mockaiOverlay === marker) return
      active = false
      closeRef.current?.()
    }
    window.addEventListener('popstate', onPop)
    return () => {
      window.removeEventListener('popstate', onPop)
      if (!active) return
      active = false
      // Closed via UI/effect: remove the synthetic history entry if it is still
      // current. Guarded because navigation may already have replaced it.
      closingMarkers.add(marker)
      window.setTimeout(() => {
        if (!closingMarkers.has(marker)) return
        closingMarkers.delete(marker)
        if (window.history.state?.__mockaiOverlay === marker) {
          try { window.history.back() } catch { /* no-op */ }
        }
      }, 0)
    }
  }, [open])
}

export default useBackClose
