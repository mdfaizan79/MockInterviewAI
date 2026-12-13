import { Link } from 'react-router-dom'
import { ArrowLeft, RefreshCw, ServerCrash, Wifi } from 'lucide-react'
import AppHeader from '../components/AppHeader'
import Button from '../components/ui/Button'
import { NeuralFallback } from '../components/three'

export default function Maintenance() {
  return (
    <div className="min-h-screen">
      <AppHeader minimal />
      <main className="page-shell flex min-h-[72vh] flex-col items-center justify-center py-20 text-center">
        <div className="pointer-events-none h-40 w-40 opacity-60">
          <NeuralFallback />
        </div>
        <span className="eyebrow mt-4"><ServerCrash className="h-3.5 w-3.5" /> Service update</span>
        <h1 className="mt-3 font-display text-3xl font-bold">We are tuning the studio</h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
          The API is temporarily unavailable or under maintenance. Your saved answers are untouched — retry in a moment.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button onClick={() => window.location.reload()} leftIcon={<RefreshCw className="h-4 w-4" />}>Retry connection</Button>
          <Link to="/"><Button variant="secondary" leftIcon={<ArrowLeft className="h-4 w-4" />}>Home</Button></Link>
        </div>
        <p className="mt-6 inline-flex items-center gap-2 text-xs text-ink-muted">
          <Wifi className="h-3.5 w-3.5" /> Check status: <code className="font-mono text-violet-300">/api/health</code>
        </p>
      </main>
    </div>
  )
}
