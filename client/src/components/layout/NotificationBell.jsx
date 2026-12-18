import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  Bell, Brain, CheckCircle2, FileText, Sparkles, Trophy, Upload, X,
} from 'lucide-react'
import { useDashboardData } from '../../context/DashboardContext'
import { cx } from '../ui/cx'

export default function NotificationBell({ className = '' }) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)
  const reduce = useReducedMotion()
  const dashboard = useDashboardData()
  const data = dashboard?.data

  const notifications = useMemo(() => {
    if (!data) return []
    const items = []
    const practice = data.practice
    const due = (practice?.dueToday || 0) + (practice?.overdue || 0)
    if (due > 0) {
      items.push({
        id: 'due-reviews',
        title: `${due} review${due === 1 ? '' : 's'} due today`,
        description: 'Keep your mistake schedule on track.',
        href: '/practice',
        icon: Brain,
        tone: 'amber',
      })
    }
    for (const item of (data.activeItems || []).slice(0, 2)) {
      items.push({
        id: `active-${item.id}`,
        title: `Unfinished ${item.subtitle}`,
        description: item.progressLabel,
        href: item.resumeUrl,
        icon: FileText,
        tone: 'cyan',
      })
    }
    for (const badge of (data.badges?.unlocked || []).slice(-2)) {
      items.push({
        id: `badge-${badge.id}`,
        title: `Badge earned: ${badge.title}`,
        description: badge.description,
        href: '/profile',
        icon: Trophy,
        tone: 'violet',
      })
    }
    if (data.aiUsage?.remaining === 0) {
      items.push({
        id: 'ai-limit',
        title: 'Daily AI limit reached',
        description: 'Saved reports and objective practice still work.',
        href: '/dashboard',
        icon: Sparkles,
        tone: 'rose',
      })
    }
    if (!data.resume?.exists) {
      items.push({
        id: 'resume-missing',
        title: 'Add your resume',
        description: 'Unlock resume-based interviews.',
        href: '/upload',
        icon: Upload,
        tone: 'lime',
      })
    }
    return items
  }, [data])

  useEffect(() => {
    if (!open) return undefined
    const onPointer = (event) => { if (!wrapRef.current?.contains(event.target)) setOpen(false) }
    const onKey = (event) => { if (event.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const toneClass = {
    amber: 'border-amber-400/25 bg-amber-400/10 text-amber-300',
    cyan: 'border-cyan-400/25 bg-cyan-400/10 text-cyan-300',
    violet: 'border-violet-400/25 bg-violet-400/10 text-violet-300',
    rose: 'border-rose-400/25 bg-rose-400/10 text-rose-300',
    lime: 'border-lime-400/25 bg-lime-400/10 text-lime-300',
  }

  return (
    <div className={cx('relative shrink-0', className)} ref={wrapRef}>
      <button
        type="button"
        onClick={() => setOpen(value => !value)}
        aria-label={notifications.length ? `Notifications, ${notifications.length} unread` : 'Notifications'}
        aria-haspopup="menu"
        aria-expanded={open}
        className={cx(
          'relative inline-flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-xl border text-ink-muted transition hover:border-violet-400/40 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
          open ? 'border-violet-400/40 bg-violet-400/10 text-ink' : 'border-[var(--glass-border)] bg-white/[0.04]',
        )}
      >
        <Bell className="h-[1.1rem] w-[1.1rem]" aria-hidden />
        {notifications.length > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full border border-canvas bg-rose-500 px-1 text-[9px] font-bold text-white" aria-hidden>
            {notifications.length > 9 ? '9+' : notifications.length}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={reduce ? false : { opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: reduce ? 0 : 0.16 }}
            role="menu"
            className="glass-strong absolute right-0 top-full z-[60] mt-2 max-h-[min(80dvh,30rem)] w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[var(--glass-border)] px-4 py-2.5">
              <p className="font-display text-sm font-semibold text-ink">Notifications</p>
              <button type="button" onClick={() => setOpen(false)} className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-ink-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]" aria-label="Close notifications">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[min(60dvh,24rem)] overflow-y-auto overscroll-contain p-2">
              {notifications.length === 0 && (
                <div className="px-3 py-10 text-center">
                  <CheckCircle2 className="mx-auto h-8 w-8 text-lime-400/70" aria-hidden />
                  <p className="mt-3 text-sm font-semibold text-ink">You are all caught up</p>
                  <p className="mt-1 text-xs text-ink-muted">Due reviews and unfinished interviews appear here.</p>
                </div>
              )}
              {notifications.map(item => {
                const Icon = item.icon
                return (
                  <Link
                    key={item.id}
                    to={item.href}
                    onClick={() => setOpen(false)}
                    role="menuitem"
                    className="flex min-h-11 items-start gap-3 rounded-xl px-3 py-2.5 transition hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
                  >
                    <span className={cx('mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border', toneClass[item.tone] || toneClass.violet)}>
                      <Icon className="h-4 w-4" aria-hidden />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-ink">{item.title}</span>
                      <span className="block text-xs text-ink-muted">{item.description}</span>
                    </span>
                  </Link>
                )
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
