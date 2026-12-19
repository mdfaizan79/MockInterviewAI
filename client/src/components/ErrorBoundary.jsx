import { Component } from 'react'
import { AlertTriangle, RefreshCw, Home } from 'lucide-react'

/**
 * Catches render-time errors so a single broken page does not blank the
 * whole application. The captured error is logged to the console and shown
 * to the user with recovery actions.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null, info: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    this.setState({ info })
    if (import.meta.env.DEV) console.error('Unhandled UI error:', error, info)
  }

  handleReset = () => {
    this.setState({ error: null, info: null })
    window.location.assign('/')
  }

  render() {
    const { error, info } = this.state
    if (!error) return this.props.children

    return (
      <div className="min-h-dvh bg-canvas flex items-center justify-center p-4 sm:p-6 pt-safe pb-safe">
        <div className="max-w-lg w-full min-w-0 bg-[color:var(--glass-bg-strong)] border border-rose-400/20 rounded-3xl p-5 sm:p-8 shadow-xl">
          <div className="w-14 h-14 rounded-2xl bg-rose-400/10 flex items-center justify-center mb-5">
            <AlertTriangle className="w-7 h-7 text-rose-400" aria-hidden />
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-ink mb-2 break-words-safe">Something went wrong</h1>
          <p className="text-sm text-ink-muted mb-5">
            This page hit an unexpected error. You can go back to the home page and try again.
          </p>
          {import.meta.env.DEV && (
            <pre className="text-xs bg-canvas-soft border border-[var(--glass-border)] rounded-xl p-3 mb-6 overflow-y-auto overflow-x-hidden max-h-40 text-rose-300 break-words-safe whitespace-pre-wrap">
              {error?.message || String(error)}
              {info?.componentStack ? `\n${info.componentStack.split('\n').slice(0, 6).join('\n')}` : ''}
            </pre>
          )}
          <div className="flex flex-col xs:flex-row flex-wrap gap-3">
            <button onClick={this.handleReset} className="btn-primary min-h-11 flex items-center justify-center gap-2">
              <Home className="w-4 h-4 shrink-0" aria-hidden /> Go Home
            </button>
            <button onClick={() => window.location.reload()} className="btn-secondary min-h-11 flex items-center justify-center gap-2">
              <RefreshCw className="w-4 h-4 shrink-0" aria-hidden /> Reload
            </button>
          </div>
        </div>
      </div>
    )
  }
}
