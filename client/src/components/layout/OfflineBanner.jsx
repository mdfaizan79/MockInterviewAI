import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { WifiOff, RefreshCw, ServerCrash } from 'lucide-react'
import { API_HEALTH_URL } from '../../services/api.js'

const HEALTH_TIMEOUT_MS = 8000

export default function OfflineBanner({ guestMode = false }) {
  const [offline, setOffline] = useState(() => typeof navigator !== 'undefined' ? !navigator.onLine : false)
  const [apiDown, setApiDown] = useState(false)
  const [checking, setChecking] = useState(false)
  const mounted = useRef(true)
  const reduce = useReducedMotion()

  const probeApi = useCallback(async () => {
    if (typeof fetch !== 'function') return
    setChecking(true)
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS)
    try {
      const response = await fetch(API_HEALTH_URL, {
        method: 'GET',
        cache: 'no-store',
        credentials: 'omit',
        signal: controller.signal,
      })
      if (mounted.current) setApiDown(!response.ok)
    } catch {
      if (mounted.current) setApiDown(true)
    } finally {
      clearTimeout(timer)
      if (mounted.current) setChecking(false)
    }
  }, [])

  useEffect(() => {
    mounted.current = true
    const onOnline = () => { setOffline(false); probeApi() }
    const onOffline = () => setOffline(true)
    const onVisible = () => { if (document.visibilityState === 'visible') probeApi() }
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    document.addEventListener('visibilitychange', onVisible)

    probeApi()
    const interval = setInterval(() => {
      if (navigator.onLine) probeApi()
    }, 30000)

    return () => {
      mounted.current = false
      clearInterval(interval)
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [probeApi])

  const visible = offline || apiDown

  const retry = () => {
    if (!navigator.onLine) return
    probeApi()
  }

  let message = 'You are offline. Answers are saved locally and submission will retry when the connection returns.'
  if (offline && guestMode) message = 'You are offline. The feature guide still works; signing in needs a connection.'
  else if (!offline && apiDown) {
    message = guestMode
      ? 'The MockAI service is unreachable right now. Browsing still works; signing in will retry automatically.'
      : 'The MockAI service is unreachable right now. Your work is kept locally; we will reconnect automatically.'
  }

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={reduce ? false : { y: -60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={reduce ? undefined : { y: -60, opacity: 0 }}
          className="fixed inset-x-0 top-0 z-[92] border-b border-amber-400/25 bg-[#1a1408]/95 px-3 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] backdrop-blur sm:px-4"
        >
          <p className="mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-xs font-semibold text-amber-200 sm:text-sm">
            {apiDown && !offline
              ? <ServerCrash className="h-3.5 w-3.5 shrink-0" aria-hidden />
              : <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden />}
            <span className="min-w-0 break-words-safe">{message}</span>
            <button
              type="button"
              onClick={retry}
              disabled={checking || offline}
              className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 font-semibold underline underline-offset-2 hover:text-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} aria-hidden /> Retry
            </button>
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
