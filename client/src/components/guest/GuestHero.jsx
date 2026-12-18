import { lazy, Suspense } from 'react'
import { ArrowRight, FileText, Lock, Mic, Sparkles } from 'lucide-react'
import Button from '../ui/Button'
import NeuralFallback from '../three/NeuralFallback'
import AuroraBackdrop from '../layout/AuroraBackdrop'
import { useInView } from '../../hooks/useInView'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useGPUTier } from '../../hooks/useGPUTier'

const HeroScene = lazy(() => import('../three/HeroScene'))

const TRUST_BADGES = [
  { label: 'Resume-based questions', icon: FileText, tone: 'text-violet-300' },
  { label: 'AI feedback', icon: Sparkles, tone: 'text-cyan-300' },
  { label: 'Your data stays yours', icon: Lock, tone: 'text-lime-300' },
  { label: 'No audio stored', icon: Mic, tone: 'text-amber-300' },
]

/** Public hero for logged-out /dashboard visitors. Static copy only. */
export default function GuestHero({ onLogin }) {
  const reduce = useReducedMotion()
  const { canRender3D } = useGPUTier()
  const [artRef, inView] = useInView({ threshold: 0.05 })
  const showScene = !reduce && inView && canRender3D

  const scrollToFeatures = (event) => {
    event.preventDefault()
    const target = document.getElementById('feature-guide')
    target?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
    window.history.replaceState(null, '', '#feature-guide')
  }

  return (
    <section className="relative overflow-hidden pb-14 pt-10 sm:pb-20 sm:pt-14" aria-labelledby="guest-hero-title">
      <AuroraBackdrop />
      <div className="page-shell relative grid items-center gap-10 lg:grid-cols-[1.05fr_.95fr] lg:gap-8">
        <div className="relative z-10">
          <span className="inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-full border border-violet-400/25 bg-violet-400/[0.08] px-3 py-1.5 text-center text-[11px] font-semibold text-violet-200">
            <span className="relative flex h-1.5 w-1.5" aria-hidden>
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lime-400 opacity-70 motion-reduce:animate-none" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-lime-400" />
            </span>
            Free feature guide · no account needed to read
          </span>

          <h1
            id="guest-hero-title"
            className="mt-5 text-balance font-display text-[clamp(2.1rem,5vw,3.9rem)] font-bold leading-[1.04] tracking-[-0.035em] text-ink"
          >
            Practice every kind of interview, <span className="text-gradient-aurora">powered by your resume.</span>
          </h1>

          <p className="mt-5 max-w-xl text-pretty text-sm leading-relaxed text-ink-muted sm:text-base">
            Pick a round, practise realistic questions built from your own resume, and get clear feedback on what to fix next.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button
              size="lg"
              onClick={onLogin}
              leftIcon={<Sparkles className="h-4 w-4 shrink-0" aria-hidden />}
              rightIcon={<ArrowRight className="h-4 w-4 shrink-0" aria-hidden />}
              className="w-full sm:w-auto"
            >
              Get started free
            </Button>
            <a href="#feature-guide" onClick={scrollToFeatures} className="inline-flex w-full sm:w-auto">
              <Button size="lg" variant="secondary" className="w-full sm:w-auto">
                Explore features
              </Button>
            </a>
          </div>

          <ul className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2.5" aria-label="Trust badges">
            {TRUST_BADGES.map(item => {
              const Icon = item.icon
              return (
                <li key={item.label} className="inline-flex min-w-0 items-center gap-1.5 text-xs font-medium text-ink-muted">
                  <Icon className={`h-3.5 w-3.5 shrink-0 ${item.tone}`} aria-hidden />
                  {item.label}
                </li>
              )
            })}
          </ul>
          <p className="mt-4 text-[11px] leading-relaxed text-ink-muted">
            Reading the guide is free and loads no personal data. Starting a test or interview requires signing in with a one-time code.
          </p>
        </div>

        <div className="relative mx-auto h-[280px] w-full max-w-xl xs:h-[300px] sm:h-[400px] lg:h-[480px]">
          <div ref={artRef} className="h-full w-full">
            {showScene ? (
              <Suspense fallback={<NeuralFallback />}>
                <HeroScene className="h-full w-full" />
              </Suspense>
            ) : (
              <NeuralFallback />
            )}
          </div>
          <div className="pointer-events-none absolute inset-x-3 bottom-2 mx-auto max-w-xs sm:bottom-4" aria-hidden>
            <div className="glass rounded-2xl px-4 py-3 shadow-2xl">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-lime-400/25 bg-lime-400/10 text-lime-300">
                    <Lock className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold text-ink">Public guide preview</p>
                    <p className="break-words-safe text-[10px] text-ink-muted">Sample data, nothing fetched</p>
                  </div>
                </div>
                <span className="font-mono text-[11px] font-bold text-lime-300">Static</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="sr-only" aria-live="polite">
        Feature guide loaded.
      </div>
    </section>
  )
}
