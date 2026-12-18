import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight, CalendarCheck2, Flame, Sparkles, Target, TrendingUp, Zap,
} from 'lucide-react'
import Button from '../ui/Button'
import Badge from '../ui/Badge'
import { ProgressBar, ProgressRing } from '../ui/Progress'
import { cx } from '../ui/cx'
import { celebrateLevelUp } from '../../utils/confetti'

const GREETINGS = [
  'Ready for one focused round?',
  'Small steps compound. Start with one question.',
  'Let us turn a weak spot into a strong answer today.',
  'Consistency beats cramming. Keep the streak alive.',
  'Your next interview gets easier with every rep.',
]

const istHour = () => {
  const parts = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    hour12: false,
  }).formatToParts(new Date())
  return Number(parts.find(part => part.type === 'hour')?.value || 9) % 24
}

const greetingFor = (hour) => {
  if (hour < 5) return 'Still up'
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  if (hour < 21) return 'Good evening'
  return 'Good night'
}

const dayOfYear = () => {
  const now = new Date()
  const start = Date.UTC(now.getUTCFullYear(), 0, 0)
  return Math.floor((now.getTime() - start) / 86_400_000)
}

export default function WelcomeHero({ data, onStart, onEditGoal }) {
  const reduce = useReducedMotion()
  const user = data?.user || {}
  const streak = user.streak || { current: 0, activeToday: false }
  const week = user.weeklyGoal || { completed: 0, goal: 3, percent: 0 }
  const cta = data?.cta
  const [levelUp, setLevelUp] = useState(false)
  const storageKey = `mockai_level_${user.id || 'guest'}`
  const seenLevel = useRef(null)

  useEffect(() => {
    if (!user.level || !user.id) return
    try {
      const stored = Number(localStorage.getItem(storageKey)) || 0
      seenLevel.current = stored
      if (stored && user.level > stored) {
        setLevelUp(true)
        celebrateLevelUp()
      }
      localStorage.setItem(storageKey, String(user.level))
    } catch { /* storage may be blocked */ }
  }, [user.level, user.id, storageKey])

  const motivation = useMemo(() => GREETINGS[dayOfYear() % GREETINGS.length], [])
  const hour = useMemo(istHour, [])

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.55fr_1fr]">
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="card relative min-w-0 overflow-hidden p-4 xs:p-5 sm:p-7"
      >
        <span aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-violet-500/20 blur-3xl" />
        <span aria-hidden className="pointer-events-none absolute -bottom-24 left-10 h-44 w-44 rounded-full bg-cyan-400/10 blur-3xl" />

        <div className="relative">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="violet" icon={Sparkles}>Your studio</Badge>
            <Badge tone={streak.activeToday ? 'lime' : 'neutral'} icon={Flame} dot={streak.activeToday}>
              {streak.current > 0 ? `${streak.current}-day streak` : 'Start a streak today'}
            </Badge>
            {streak.longest > 0 && (
              <span className="text-[11px] font-medium text-ink-muted">Best {streak.longest} days</span>
            )}
          </div>

          <h1 className="mt-4 break-words-safe font-display text-[clamp(1.55rem,3.4vw,2.6rem)] font-bold leading-[1.06] tracking-[-0.03em] text-ink">
            {greetingFor(hour)}, <span className="text-gradient">{user.firstName || 'there'}</span>.
          </h1>
          <p className="mt-2 max-w-xl break-words-safe text-sm leading-relaxed text-ink-muted sm:text-base">
            {motivation}
            {user.targetRole ? ` You are targeting ${user.targetRole}.` : ''}
          </p>

          {levelUp && (
            <motion.div
              initial={reduce ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="mt-4 flex items-center gap-2 rounded-xl border border-lime-400/30 bg-lime-400/10 px-3 py-2 text-sm font-semibold text-lime-200"
              role="status"
            >
              <Zap className="h-4 w-4" aria-hidden />
              Level up — you are now Level {user.level}, {user.title}.
            </motion.div>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            {cta?.href ? (
              <Link to={cta.href} onClick={() => onStart?.()} className="inline-flex w-full justify-center xs:w-auto">
                <Button size="md" className="w-full xs:w-auto" rightIcon={<ArrowRight className="h-4 w-4 shrink-0" />}>
                  {cta.label}
                </Button>
              </Link>
            ) : (
              <Link to="/upload" className="inline-flex w-full justify-center xs:w-auto">
                <Button size="md" className="w-full xs:w-auto" rightIcon={<ArrowRight className="h-4 w-4 shrink-0" />}>Start an interview</Button>
              </Link>
            )}
            <Link to="/history" className="inline-flex w-full justify-center xs:w-auto">
              <Button size="md" variant="secondary" className="w-full xs:w-auto" leftIcon={<CalendarCheck2 className="h-4 w-4 shrink-0" />}>
                View history
              </Button>
            </Link>
          </div>
          {cta?.reason && <p className="mt-2.5 break-words-safe text-xs text-ink-muted">{cta.reason}</p>}
        </div>
      </motion.div>

      <motion.div
        initial={reduce ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
        className="card relative overflow-hidden p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="eyebrow"><Target className="h-3.5 w-3.5" aria-hidden /> Weekly goal</p>
            <p className="mt-1 break-words-safe font-display text-xl font-semibold text-ink">
              {week.completed} of {week.goal} sessions
            </p>
            {onEditGoal && (
              <button
                type="button"
                onClick={onEditGoal}
                className="mt-1 inline-flex min-h-11 items-center rounded-lg text-[11px] font-semibold text-violet-200 transition hover:text-violet-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
              >
                Edit goal
              </button>
            )}
          </div>
          <ProgressRing value={week.percent} size={78} strokeWidth={7} />
        </div>

        <div className="mt-4">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="min-w-0 inline-flex items-center gap-1.5 break-words-safe font-semibold text-ink">
              <Zap className="h-3.5 w-3.5 text-violet-300" aria-hidden />
              Level {user.level || 1} · {user.title || 'Explorer'}
            </span>
            <span className="shrink-0 font-mono text-ink-muted">{user.xp || 0} XP</span>
          </div>
          <ProgressBar value={user.progress || 0} tone="violet" size="sm" />
          <p className="mt-1.5 text-[11px] text-ink-muted">
            {user.nextAt ? `${user.xpToNext} XP to Level ${user.level + 1}` : 'Top level reached'}
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2 xs:grid-cols-2">
          <div className="rounded-xl border border-[var(--glass-border)] bg-white/[0.03] px-3 py-2.5">
            <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">
              <TrendingUp className="h-3 w-3" aria-hidden /> Level progress
            </p>
            <p className="mt-1 font-mono text-lg font-bold text-ink">{user.progress || 0}%</p>
          </div>
          <div className={cx('rounded-xl border px-3 py-2.5', streak.activeToday ? 'border-lime-400/25 bg-lime-400/[0.07]' : 'border-[var(--glass-border)] bg-white/[0.03]')}>
            <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">
              <Flame className="h-3 w-3" aria-hidden /> Today
            </p>
            <p className={cx('mt-1 text-sm font-semibold', streak.activeToday ? 'text-lime-200' : 'text-ink')}>
              {streak.activeToday ? 'Marked active' : 'Not started yet'}
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
