import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { Compass, Home, Search } from 'lucide-react'
import AppHeader from '../components/AppHeader'
import Footer from '../components/layout/Footer'
import { NeuralFallback } from '../components/three'
import AuroraBackdrop from '../components/layout/AuroraBackdrop'

export default function NotFound() {
  const reduce = useReducedMotion()
  return (
    <div className="min-h-dvh">
      <AppHeader minimal />
      <main className="relative overflow-hidden">
        <AuroraBackdrop />
        <div className="page-shell relative flex min-h-[72dvh] flex-col items-center justify-center py-20 text-center">
          <motion.p
            initial={reduce ? false : { opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            className="font-display text-[clamp(4rem,16vw,10rem)] font-black leading-none tracking-tighter text-gradient-aurora"
          >
            404
          </motion.p>
          <div className="pointer-events-none absolute inset-x-0 top-1/2 mx-auto h-52 w-52 max-w-[80vw] -translate-y-1/2 opacity-40">
            <NeuralFallback />
          </div>
          <h1 className="mt-2 break-words-safe font-display text-2xl font-bold sm:text-3xl">This page slipped the interview</h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
            The link may be outdated, or the page moved. Pick a destination below — your progress is safe.
          </p>
          <div className="mt-8 flex w-full max-w-sm flex-col items-stretch justify-center gap-3 xs:max-w-none xs:flex-row xs:flex-wrap xs:items-center">
            <Link to="/" className="btn-primary min-h-11 gap-2 px-5 py-3 text-sm">
              <Home className="h-4 w-4 shrink-0" aria-hidden /> Back to home
            </Link>
            <Link to="/upload" className="btn-secondary min-h-11 gap-2 px-5 py-3 text-sm">
              <Compass className="h-4 w-4 shrink-0" aria-hidden /> Start an interview
            </Link>
          </div>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('mockai:palette'))}
            className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-xs font-semibold text-ink-muted transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
          >
            <Search className="h-3.5 w-3.5 shrink-0" aria-hidden /> Search everything
          </button>
        </div>
      </main>
      <Footer />
    </div>
  )
}
