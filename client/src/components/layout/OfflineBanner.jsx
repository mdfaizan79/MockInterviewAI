import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { WifiOff, RefreshCw } from 'lucide-react'

export default function OfflineBanner({ guestMode = false }) {
  const [offline, setOffline] = useState(() => typeof navigator !== 'undefined' ? !navigator.onLine : false)
  const reduce = useReducedMotion()

  useEffect(() => {
    const onOnline = () => setOffline(false)
    const onOffline = () => setOffline(true)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => { window.removeEventListener('online', onOnline); window.removeEventListener('offline', onOffline) }
  }, [])

  return (
    <AnimatePresence>
      {offline && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={reduce ? false : { y: -60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={reduce ? undefined : { y: -60, opacity: 0 }}
          className="fixed inset-x-0 top-0 z-[92] border-b border-amber-400/25 bg-[#1a1408]/95 px-3 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] backdrop-blur sm:px-4"
        >
          <p className="mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-xs font-semibold text-amber-200 sm:text-sm">
            <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="min-w-0 break-words-safe">
              {guestMode
                ? 'You are offline. The feature guide still works; signing in needs a connection.'
                : 'You are offline. Answers are saved locally and submission will retry when the connection returns.'}
            </span>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 font-semibold underline underline-offset-2 hover:text-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden /> Retry
            </button>
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
