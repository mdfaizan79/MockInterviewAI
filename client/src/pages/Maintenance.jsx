import { Link } from 'react-router-dom'
import { ArrowLeft, RefreshCw, ServerCrash, Wifi } from 'lucide-react'
import AppHeader from '../components/AppHeader'
import Button from '../components/ui/Button'
import { NeuralFallback } from '../components/three'

export default function Maintenance() {
  return (
    <div className="min-h-dvh">
      <AppHeader minimal />
      <main className="page-shell flex min-h-[72dvh] flex-col items-center justify-center py-20 text-center">
        <div className="pointer-events-none h-40 w-40 opacity-60">
          <NeuralFallback />
        </div>
        <span className="eyebrow mt-4"><ServerCrash className="h-3.5 w-3.5" /> Service update</span>
        <h1 className="mt-3 break-words-safe font-display text-2xl font-bold sm:text-3xl">We are tuning the studio</h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
          The API is temporarily unavailable or under maintenance. Your saved answers are untouched — retry in a moment.
        </p>
        <div className="mt-8 flex w-full max-w-sm flex-col items-stretch justify-center gap-3 xs:max-w-none xs:flex-row xs:flex-wrap xs:items-center">
          <Button onClick={() => window.location.reload()} leftIcon={<RefreshCw className="h-4 w-4 shrink-0" />}>Retry connection</Button>
          <Link to="/" className="btn-secondary min-h-11 gap-2 px-5 py-3 text-sm">
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden /> Home
          </Link>
        </div>
        <p className="mt-6 inline-flex max-w-full flex-wrap items-center justify-center gap-2 break-words-safe text-xs text-ink-muted">
          <Wifi className="h-3.5 w-3.5 shrink-0" aria-hidden /> Check status: <code className="font-mono text-violet-300">/api/health</code>
        </p>
      </main>
    </div>
  )
}
