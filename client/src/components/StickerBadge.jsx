import { useId } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

const PALETTES = {
  'interview-ready': ['#fb7185', '#f97316', '#7c2d12'],
  sharpshooter:      ['#818cf8', '#6d28d9', '#312e81'],
  'easy-perfect':    ['#fbbf24', '#f59e0b', '#78350f'],
  'speed-demon':     ['#22d3ee', '#3b82f6', '#1e3a8a'],
  'category-expert': ['#34d399', '#0d9488', '#064e3b'],
  default:           ['#f472b6', '#a855f7', '#581c87'],
}

const starPath = (points, outer, inner, cx = 60, cy = 60) => {
  const step = Math.PI / points
  let path = ''
  for (let i = 0; i < points * 2; i += 1) {
    const radius = i % 2 === 0 ? outer : inner
    const angle = i * step - Math.PI / 2
    const x = cx + Math.cos(angle) * radius
    const y = cy + Math.sin(angle) * radius
    path += `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)} `
  }
  return `${path}Z`
}

const SHAPES = {
  'interview-ready': starPath(12, 52, 42),
  sharpshooter: starPath(9, 53, 44),
  'easy-perfect': 'M60 7 L105 25 V58 C105 86 86 103 60 113 C34 103 15 86 15 58 V25 Z',
  'speed-demon': starPath(24, 53, 47),
  'category-expert': 'M60 7 L104 33 V87 L60 113 L16 87 V33 Z',
  default: starPath(10, 52, 43),
}

const ROTATIONS = [-8, 6, -4, 9, -6, 4]

export default function StickerBadge({ badge, size = 96, showLabel = true, index = 0 }) {
  const reduceMotion = useReducedMotion()
  const rawId = useId().replace(/[^a-zA-Z0-9]/g, '')
  const kind = badge?.kind || 'default'
  const [from, to, ink] = PALETTES[kind] || PALETTES.default
  const shape = SHAPES[kind] || SHAPES.default
  const rotation = ROTATIONS[index % ROTATIONS.length]
  const emoji = badge?.emoji || '🏅'

  return (
    <div className="flex flex-col items-center text-center gap-2 min-w-0">
      <motion.div
        className="relative"
        style={{ rotate: `${rotation}deg` }}
        whileHover={reduceMotion || !window.matchMedia?.('(hover: hover) and (pointer: fine)').matches ? undefined : { rotate: 0, scale: 1.07, y: -4 }}
        transition={{ type: 'spring', stiffness: 300, damping: 18 }}
      >
        <svg
          width={size}
          height={size}
          style={{ maxWidth: '100%', height: 'auto' }}
          viewBox="0 0 120 120"
          role="img"
          aria-label={badge?.title || 'Achievement badge'}
          className="drop-shadow-[0_10px_18px_rgba(15,23,42,0.28)]"
        >
          <defs>
            <linearGradient id={`g${rawId}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={from} />
              <stop offset="65%" stopColor={to} />
              <stop offset="100%" stopColor={ink} />
            </linearGradient>
            <linearGradient id={`s${rawId}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Thick white sticker border */}
          <path d={shape} fill="#ffffff" />
          <path d={shape} fill={`url(#g${rawId})`} transform="translate(60 60) scale(0.9) translate(-60 -60)" />

          {/* Glossy highlight */}
          <ellipse cx="43" cy="36" rx="22" ry="13" fill={`url(#s${rawId})`} transform="rotate(-24 43 36)" />

          {/* Sticker perforation ring */}
          <path
            d={shape}
            fill="none"
            stroke="#ffffff"
            strokeOpacity="0.5"
            strokeWidth="1.5"
            strokeDasharray="3 4"
            transform="translate(60 60) scale(0.96) translate(-60 -60)"
          />

          <text x="60" y="72" textAnchor="middle" fontSize="34" dominantBaseline="middle">
            {emoji}
          </text>
        </svg>

        {badge?.count > 1 && (
          <span className="absolute -top-1 -right-1 min-w-6 h-6 px-1.5 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[11px] font-black flex items-center justify-center border-2 border-white dark:border-slate-900 shadow-lg">
            ×{badge.count}
          </span>
        )}
      </motion.div>

      {showLabel && (
        <div className="min-w-0">
          <p className="break-words-safe text-xs font-black text-ink leading-tight">{badge?.title || 'Achievement'}</p>
          {badge?.desc && <p className="break-words-safe text-[11px] text-ink-muted leading-snug mt-0.5 max-w-[8.5rem] mx-auto">{badge.desc}</p>}
        </div>
      )}
    </div>
  )
}
