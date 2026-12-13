import { motion, useReducedMotion } from 'framer-motion'
import { BarChart3, History, Lock, Sparkles, Trophy } from 'lucide-react'
import NeuralFallback from '../three/NeuralFallback'

const PERKS = [
  { icon: History, title: 'Saved history', desc: 'Every interview, score and plan in one place.', tone: 'text-cyan-300' },
  { icon: Trophy, title: 'Badges & XP', desc: 'Unlock milestones as your scores climb.', tone: 'text-amber-300' },
  { icon: BarChart3, title: 'Progress tracking', desc: 'See trends and target weak areas.', tone: 'text-violet-300' },
  { icon: Lock, title: 'Private by default', desc: 'Sessions and results are visible only to you.', tone: 'text-lime-300' },
]

export default function AuthAside() {
  const reduce = useReducedMotion()
  return (
    <div className="relative hidden lg:flex lg:flex-col lg:justify-center">
      <div className="pointer-events-none absolute -left-24 top-1/2 h-72 w-72 -translate-y-1/2 opacity-40">
        <NeuralFallback />
      </div>
      <div className="relative max-w-md">
        <span className="inline-flex items-center gap-2 rounded-full border border-violet-400/25 bg-violet-400/[0.08] px-3.5 py-1.5 text-[11px] font-semibold text-violet-200">
          <Sparkles className="h-3.5 w-3.5" /> Your interview journey, remembered
        </span>
        <h1 className="mt-6 font-display text-[clamp(2rem,3.4vw,3.25rem)] font-bold leading-[1.05] tracking-tight">
          Track every score.<br />
          <span className="text-gradient-aurora">Build every skill.</span>
        </h1>
        <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink-muted">
          Sign in with a one-time code — no password to remember, no social account required.
        </p>

        <div className="mt-9 grid gap-2.5 sm:grid-cols-2">
          {PERKS.map((perk, index) => {
            const Icon = perk.icon
            return (
              <motion.div
                key={perk.title}
                initial={reduce ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 + index * 0.06 }}
                className="rounded-2xl border border-[var(--glass-border)] bg-white/[0.025] p-3.5"
              >
                <Icon className={`h-4 w-4 ${perk.tone}`} aria-hidden />
                <p className="mt-2 text-sm font-semibold text-ink">{perk.title}</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-ink-muted">{perk.desc}</p>
              </motion.div>
            )
          })}
        </div>

        <div className="mt-8 flex items-center gap-3 rounded-2xl border border-[var(--glass-border)] bg-white/[0.02] p-3.5">
          <span className="flex -space-x-2">
            {['🧑‍💻', '👩‍💻', '🦊', '🚀'].map(avatar => (
              <span key={avatar} className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#070A12] bg-violet-500/20 text-sm">{avatar}</span>
            ))}
          </span>
          <p className="text-[11px] leading-snug text-ink-muted">Join 12,000+ candidates practising with the skills on their actual resume.</p>
        </div>
      </div>
    </div>
  )
}
