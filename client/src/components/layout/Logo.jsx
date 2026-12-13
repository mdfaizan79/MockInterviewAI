import { cx } from '../ui/cx'

export default function Logo({ size = 'md', withWordmark = true, className = '', glow = true }) {
  const dims = { sm: 28, md: 34, lg: 44, xl: 56 }[size] || 34
  return (
    <span className={cx('inline-flex items-center gap-2.5', className)}>
      <span
        className={cx('relative inline-flex items-center justify-center rounded-xl border border-white/15 bg-[linear-gradient(140deg,#1a1440,#0d1630_55%,#0b2a35)]', glow && 'shadow-[0_0_28px_-6px_rgba(124,92,255,.8)]')}
        style={{ width: dims, height: dims }}
      >
        <svg width={dims * 0.66} height={dims * 0.66} viewBox="0 0 32 32" fill="none" aria-hidden>
          <defs>
            <linearGradient id="logo-a" x1="4" y1="6" x2="28" y2="26" gradientUnits="userSpaceOnUse">
              <stop stopColor="#c4b5fd" />
              <stop offset=".45" stopColor="#7c5cff" />
              <stop offset="1" stopColor="#22d3ee" />
            </linearGradient>
          </defs>
          <circle cx="16" cy="16" r="4.2" fill="url(#logo-a)" />
          <circle cx="16" cy="16" r="10.5" stroke="url(#logo-a)" strokeOpacity=".7" strokeWidth="1.1" />
          <circle cx="16" cy="16" r="14.2" stroke="url(#logo-a)" strokeOpacity=".28" strokeWidth="1" strokeDasharray="2.5 4" />
          <circle cx="16" cy="5.5" r="1.6" fill="#22d3ee" />
          <circle cx="25.4" cy="21.5" r="1.4" fill="#f472b6" />
          <circle cx="6.6" cy="21.5" r="1.4" fill="#a3e635" />
        </svg>
      </span>
      {withWordmark && (
        <span className="flex flex-col leading-none">
          <span className="font-display text-[1.05rem] font-bold tracking-tight text-ink">
            Mock<span className="text-gradient">AI</span>
          </span>
          <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.22em] text-ink-muted">Interview Studio</span>
        </span>
      )}
    </span>
  )
}
