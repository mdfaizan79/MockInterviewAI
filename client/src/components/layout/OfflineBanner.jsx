import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { WifiOff, RefreshCw } from 'lucide-react'

export default function OfflineBanner({ guestMode = false }) {
  const [offline, setOffline] = useState(() => typeof navigator !== 'undefined' ? !navigator.onLine : false)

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
          initial={{ y: -60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -60, opacity: 0 }}
          className="fixed inset-x-0 top-0 z-[92] border-b border-amber-400/25 bg-[#1a1408]/95 px-4 py-2 text-center backdrop-blur"
        >
          <p className="flex items-center justify-center gap-2 text-xs font-semibold text-amber-200">
            <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden />
            {guestMode
              ? 'You are offline. The feature guide still works; signing in needs a connection.'
              : 'You are offline. Answers are saved locally and submission will retry when the connection returns.'}
            <button type="button" onClick={() => window.location.reload()} className="ml-1 inline-flex items-center gap-1 underline underline-offset-2 hover:text-amber-100">
              <RefreshCw className="h-3 w-3" /> Retry
            </button>
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
