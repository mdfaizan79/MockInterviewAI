import { lazy, Suspense, Component } from 'react'
import { motion } from 'framer-motion'
import { Brain, Code2, Sparkles, Target } from 'lucide-react'
import { useCanRender3D } from './useCanRender3D'

const HeroCanvas = lazy(() => import('./HeroCanvas'))

class CanvasErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { failed: false }
  }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {}
  render() {
    if (this.state.failed) return this.props.fallback
    return this.props.children
  }
}

function FallbackCard({ animate = true }) {
  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-slate-900 via-primary-950 to-violet-950 shadow-2xl sm:rounded-[2rem]">
      <div className="absolute inset-0 opacity-40 bg-[radial-gradient(circle_at_20%_20%,rgba(99,102,241,.7),transparent_28%),radial-gradient(circle_at_80%_30%,rgba(139,92,246,.7),transparent_26%),radial-gradient(circle_at_50%_80%,rgba(34,211,238,.35),transparent_30%)]" />
      <div className="absolute inset-0 [background-image:linear-gradient(rgba(255,255,255,.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.05)_1px,transparent_1px)] [background-size:32px_32px]" />
      <div className="relative flex h-full flex-col items-center justify-center gap-4 p-4 text-center sm:gap-6 sm:p-8">
        <motion.div
          animate={animate ? { y: [0, -10, 0], rotate: [0, 4, 0] } : undefined}
          transition={animate ? { duration: 5, repeat: Infinity, ease: 'easeInOut' } : undefined}
          className="flex h-20 w-20 items-center justify-center rounded-[1.5rem] bg-gradient-to-br from-primary-500 to-violet-500 shadow-2xl shadow-primary-500/40 sm:h-24 sm:w-24 sm:rounded-[2rem]"
        >
          <Brain className="h-10 w-10 text-white sm:h-12 sm:w-12" />
        </motion.div>
        <div>
          <p className="text-[11px] font-black uppercase tracking-[0.25em] text-primary-200 sm:text-sm">AI Interview Engine</p>
          <p className="mt-2 text-xl font-black text-white sm:text-2xl">Personalized. Practical. Real.</p>
        </div>
        <div className="grid w-full max-w-xs grid-cols-3 gap-2 sm:gap-3">
          {[
            { icon: Code2, label: 'Skills' },
            { icon: Target, label: 'Focus' },
            { icon: Sparkles, label: 'Growth' },
          ].map(({ icon: Icon, label }) => (
            <div key={label} className="rounded-2xl border border-white/10 bg-white/5 px-2 py-3 backdrop-blur sm:px-3 sm:py-4">
              <Icon className="mx-auto mb-2 h-5 w-5 text-primary-200" />
              <p className="text-[11px] font-bold text-slate-200">{label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default function HeroVisual() {
  const { ready, allowed, reducedMotion, lowPower } = useCanRender3D()
  const fallback = <FallbackCard animate={!reducedMotion && !lowPower} />

  return (
    <div className="relative h-[300px] w-full xs:h-[340px] sm:h-[420px] lg:h-[520px]">
      <div className="ambient-heavy absolute -inset-4 rounded-[2.5rem] bg-gradient-to-r from-primary-500/20 via-violet-500/10 to-cyan-500/20 blur-2xl" />
      <div className="relative h-full w-full overflow-hidden rounded-2xl border border-slate-200/70 shadow-[0_30px_90px_-35px_rgba(79,70,229,.55)] dark:border-slate-700/70 sm:rounded-[2rem]">
        {!ready && <div className="h-full w-full animate-pulse bg-slate-900/80" />}
        {ready && !allowed && fallback}
        {ready && allowed && (
          <CanvasErrorBoundary fallback={fallback}>
            <Suspense fallback={fallback}>
              <HeroCanvas />
            </Suspense>
          </CanvasErrorBoundary>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-950/50 to-transparent" />
        <div className="pointer-events-none absolute left-3 top-3 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-white backdrop-blur sm:left-4 sm:top-4">
          {allowed ? 'Live 3D Preview' : 'Interactive Preview'}
        </div>
      </div>
    </div>
  )
}
