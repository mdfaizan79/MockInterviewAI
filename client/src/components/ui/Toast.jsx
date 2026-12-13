import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react'
import { cx } from './cx'

const ToastContext = createContext(null)

const TONES = {
  info: { icon: Info, ring: 'border-cyan-400/30', iconColor: 'text-cyan-300', bar: 'bg-cyan-400' },
  success: { icon: CheckCircle2, ring: 'border-lime-400/30', iconColor: 'text-lime-300', bar: 'bg-lime-400' },
  warning: { icon: AlertTriangle, ring: 'border-amber-400/30', iconColor: 'text-amber-300', bar: 'bg-amber-400' },
  error: { icon: XCircle, ring: 'border-rose-400/30', iconColor: 'text-rose-300', bar: 'bg-rose-400' },
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const reduce = useReducedMotion()

  const dismiss = useCallback((id) => {
    setToasts(current => current.filter(toast => toast.id !== id))
  }, [])

  const push = useCallback((message, options = {}) => {
    const id = options.id || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    const toast = {
      id,
      message,
      title: options.title,
      tone: options.tone || 'info',
      action: options.action,
    }
    setToasts(current => [...current.filter(item => item.id !== id).slice(-3), toast])
    if (options.duration !== 0) window.setTimeout(() => dismiss(id), options.duration || 4200)
    return id
  }, [dismiss])

  const value = useMemo(() => ({
    push,
    dismiss,
    success: (message, options) => push(message, { ...options, tone: 'success' }),
    error: (message, options) => push(message, { ...options, tone: 'error' }),
    info: (message, options) => push(message, { ...options, tone: 'info' }),
    warning: (message, options) => push(message, { ...options, tone: 'warning' }),
  }), [push, dismiss])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[90] flex flex-col-reverse items-center gap-2 p-4 sm:items-end sm:p-6"
        aria-live="polite"
        aria-atomic="false"
      >
        <AnimatePresence initial={false}>
          {toasts.map(toast => {
            const tone = TONES[toast.tone] || TONES.info
            const Icon = tone.icon
            return (
              <motion.div
                key={toast.id}
                role={toast.tone === 'error' ? 'alert' : 'status'}
                layout={!reduce}
                initial={reduce ? false : { opacity: 0, y: 18, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduce ? undefined : { opacity: 0, y: 10, scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                className={cx(
                  'glass-strong pointer-events-auto relative flex w-full max-w-sm items-start gap-3 overflow-hidden rounded-2xl px-4 py-3.5 shadow-2xl',
                  tone.ring,
                )}
              >
                <Icon className={cx('mt-0.5 h-[1.125rem] w-[1.125rem] shrink-0', tone.iconColor)} aria-hidden />
                <div className="min-w-0 flex-1">
                  {toast.title && <p className="text-sm font-semibold text-ink">{toast.title}</p>}
                  <p className={cx('text-sm text-ink-muted', toast.title && 'mt-0.5')}>{toast.message}</p>
                  {toast.action && (
                    <button
                      type="button"
                      onClick={() => { toast.action.onClick?.(); dismiss(toast.id) }}
                      className="mt-2 text-xs font-bold text-violet-300 underline-offset-2 hover:underline"
                    >
                      {toast.action.label}
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(toast.id)}
                  className="rounded-lg p-1 text-ink-muted transition hover:bg-white/10 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
                  aria-label="Dismiss notification"
                >
                  <X className="h-4 w-4" />
                </button>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used within ToastProvider')
  return context
}
