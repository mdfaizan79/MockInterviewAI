import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Countdown timer that reports thresholds once and calls onExpire once.
 * Uses wall-clock deltas so background tabs don't gain extra time.
 */
export function useTimer({
  initialSeconds = 0,
  running = true,
  onExpire,
  onWarning,
  warningThresholds = [0.5, 0.2, 0.05],
} = {}) {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds)
  const initialRef = useRef(initialSeconds)
  const firedWarnings = useRef(new Set())
  const expiredRef = useRef(false)
  const onExpireRef = useRef(onExpire)
  const onWarningRef = useRef(onWarning)
  const deadlineRef = useRef(null)
  onExpireRef.current = onExpire
  onWarningRef.current = onWarning

  useEffect(() => {
    initialRef.current = initialSeconds
    setSecondsLeft(initialSeconds)
    expiredRef.current = false
    firedWarnings.current = new Set()
    deadlineRef.current = running && initialSeconds > 0 ? Date.now() + initialSeconds * 1000 : null
  }, [initialSeconds, running])

  useEffect(() => {
    if (!running || !deadlineRef.current) return undefined
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000))
      setSecondsLeft(remaining)

      const total = initialRef.current || 1
      const ratio = remaining / total
      for (const threshold of warningThresholds) {
        if (ratio <= threshold && !firedWarnings.current.has(threshold)) {
          firedWarnings.current.add(threshold)
          onWarningRef.current?.(Math.round(threshold * 100), remaining)
        }
      }

      if (remaining <= 0 && !expiredRef.current) {
        expiredRef.current = true
        onExpireRef.current?.()
      }
    }
    tick()
    const id = window.setInterval(tick, 250)
    return () => window.clearInterval(id)
  }, [running, warningThresholds])

  const reset = useCallback((seconds = initialRef.current) => {
    initialRef.current = seconds
    expiredRef.current = false
    firedWarnings.current = new Set()
    deadlineRef.current = Date.now() + seconds * 1000
    setSecondsLeft(seconds)
  }, [])

  return {
    secondsLeft,
    secondsElapsed: Math.max(0, initialRef.current - secondsLeft),
    progress: initialRef.current ? Math.max(0, Math.min(1, secondsLeft / initialRef.current)) : 0,
    reset,
  }
}

export default useTimer
