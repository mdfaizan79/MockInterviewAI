import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowLeft, Compass, Home, Search } from 'lucide-react'
import AppHeader from '../components/AppHeader'
import Footer from '../components/layout/Footer'
import Button from '../components/ui/Button'
import { NeuralFallback } from '../components/three'
import AuroraBackdrop from '../components/layout/AuroraBackdrop'

export default function NotFound() {
  const reduce = useReducedMotion()
  return (
    <div className="min-h-screen">
      <AppHeader minimal />
      <main className="relative overflow-hidden">
        <AuroraBackdrop />
        <div className="page-shell relative flex min-h-[72vh] flex-col items-center justify-center py-20 text-center">
          <motion.p
            initial={reduce ? false : { opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            className="font-display text-[clamp(4rem,16vw,10rem)] font-black leading-none tracking-tighter text-gradient-aurora"
          >
            404
          </motion.p>
          <div className="pointer-events-none absolute inset-x-0 top-1/2 mx-auto h-52 w-52 -translate-y-1/2 opacity-40">
            <NeuralFallback />
          </div>
          <h1 className="mt-2 font-display text-2xl font-bold sm:text-3xl">This page slipped the interview</h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
            The link may be outdated, or the page moved. Pick a destination below — your progress is safe.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to="/"><Button leftIcon={<Home className="h-4 w-4" />}>Back to home</Button></Link>
            <Link to="/upload"><Button variant="secondary" leftIcon={<Compass className="h-4 w-4" />}>Start an interview</Button></Link>
          </div>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('mockai:palette'))}
            className="mt-6 inline-flex items-center gap-2 text-xs font-semibold text-ink-muted transition hover:text-ink"
          >
            <Search className="h-3.5 w-3.5" /> Or press ⌘K to search everything
          </button>
        </div>
      </main>
      <Footer />
    </div>
  )
}
