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

function FallbackCard() {
  return (
    <div className="relative h-full w-full overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-slate-900 via-primary-950 to-violet-950 shadow-2xl">
      <div className="absolute inset-0 opacity-40 bg-[radial-gradient(circle_at_20%_20%,rgba(99,102,241,.7),transparent_28%),radial-gradient(circle_at_80%_30%,rgba(139,92,246,.7),transparent_26%),radial-gradient(circle_at_50%_80%,rgba(34,211,238,.35),transparent_30%)]" />
      <div className="absolute inset-0 [background-image:linear-gradient(rgba(255,255,255,.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.05)_1px,transparent_1px)] [background-size:32px_32px]" />
      <div className="relative flex h-full flex-col items-center justify-center gap-6 p-8 text-center">
        <motion.div
          animate={{ y: [0, -10, 0], rotate: [0, 4, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
          className="flex h-24 w-24 items-center justify-center rounded-[2rem] bg-gradient-to-br from-primary-500 to-violet-500 shadow-2xl shadow-primary-500/40"
        >
          <Brain className="h-12 w-12 text-white" />
        </motion.div>
        <div>
          <p className="text-sm font-black uppercase tracking-[0.25em] text-primary-200">AI Interview Engine</p>
          <p className="mt-2 text-2xl font-black text-white">Personalized. Practical. Real.</p>
        </div>
        <div className="grid grid-cols-3 gap-3 w-full max-w-xs">
          {[
            { icon: Code2, label: 'Skills' },
            { icon: Target, label: 'Focus' },
            { icon: Sparkles, label: 'Growth' },
          ].map(({ icon: Icon, label }) => (
            <div key={label} className="rounded-2xl border border-white/10 bg-white/5 px-3 py-4 backdrop-blur">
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
  const { ready, allowed } = useCanRender3D()
  const fallback = <FallbackCard />

  return (
    <div className="relative h-[340px] w-full sm:h-[420px] lg:h-[520px]">
      <div className="absolute -inset-4 rounded-[2.5rem] bg-gradient-to-r from-primary-500/20 via-violet-500/10 to-cyan-500/20 blur-2xl" />
      <div className="relative h-full w-full overflow-hidden rounded-[2rem] border border-slate-200/70 dark:border-slate-700/70 shadow-[0_30px_90px_-35px_rgba(79,70,229,.55)]">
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
        <div className="pointer-events-none absolute left-4 top-4 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-white backdrop-blur">
          Live 3D Preview
        </div>
      </div>
    </div>
  )
}
