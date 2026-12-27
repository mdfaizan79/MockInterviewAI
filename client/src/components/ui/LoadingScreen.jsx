import { cx } from './cx'

/**
 * Signal mark used by every app-level loading state. All motion is driven by
 * CSS so reduced-motion and low-power downgrades can disable it globally.
 */
export function LoaderGlyph({ size = 'md', className = '' }) {
  const sizes = {
    sm: 'h-16 w-16',
    md: 'h-24 w-24',
    lg: 'h-32 w-32',
  }

  return (
    <div className={cx('signal-loader', sizes[size] || sizes.md, className)} aria-hidden>
      <span className="signal-loader__halo" />
      <span className="signal-loader__orbit signal-loader__orbit--outer">
        <span className="signal-loader__satellite signal-loader__satellite--cyan" />
      </span>
      <span className="signal-loader__orbit signal-loader__orbit--inner">
        <span className="signal-loader__satellite signal-loader__satellite--pink" />
      </span>
      <span className="signal-loader__sweep" />
      <span className="signal-loader__core">
        <span className="signal-loader__dot" />
      </span>
    </div>
  )
}

export default function LoadingScreen({
  label = 'Preparing your workspace',
  hint = 'Loading your session, preferences and workspace.',
}) {
  return (
    <div
      className="relative flex min-h-dvh items-center justify-center overflow-hidden px-5 py-16"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="bg-grid absolute inset-0 opacity-45 [mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)]" />
        <div className="absolute left-1/2 top-1/2 h-[560px] w-[560px] max-w-[120vw] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(124,92,255,.2),rgba(34,211,238,.06)_48%,transparent_70%)] blur-2xl" />
        <div className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(124,92,255,.55),rgba(34,211,238,.4),transparent)]" />
      </div>

      <div className="relative flex w-full max-w-sm flex-col items-center text-center">
        <LoaderGlyph size="lg" />

        <p className="mt-7 font-mono text-[10px] font-semibold uppercase tracking-[0.28em] text-violet-300">
          MockAI / Interview Studio
        </p>
        <h1 className="mt-2 font-display text-xl font-semibold tracking-tight text-ink sm:text-2xl">
          {label}
        </h1>
        {hint && <p className="mt-2 text-sm leading-relaxed text-ink-muted">{hint}</p>}

        <div className="mt-6 h-1 w-40 overflow-hidden rounded-full bg-[rgba(148,163,184,.2)]" aria-hidden>
          <span className="signal-loader__bar block h-full w-1/2 rounded-full bg-[linear-gradient(90deg,#7c5cff,#22d3ee)]" />
        </div>
      </div>
    </div>
  )
}
